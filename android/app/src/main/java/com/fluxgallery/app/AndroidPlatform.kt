package com.fluxgallery.app

import android.Manifest
import android.app.Activity
import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import android.provider.MediaStore.Files.FileColumns
import android.provider.Settings
import android.util.Log
import androidx.activity.ComponentActivity
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts
import java.time.Instant
import org.json.JSONArray
import org.json.JSONObject

/**
 * [Platform] over MediaStore and the Activity Result APIs. Construct during onCreate. Calls arrive
 * on the bridge thread; anything that shows UI is posted to the main thread.
 */
class AndroidPlatform(private val activity: ComponentActivity) : Platform {
    private val permissions = if (Build.VERSION.SDK_INT >= 33) {
        arrayOf(Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VIDEO)
    } else {
        arrayOf(Manifest.permission.READ_EXTERNAL_STORAGE)
    }
    private val prefs = activity.getSharedPreferences("shell", Context.MODE_PRIVATE)

    // Both are touched on the main thread only.
    private val accessWaiting = ArrayList<(String) -> Unit>()
    private var trashWaiting: ((String) -> Unit)? = null

    private val permissionLauncher = activity.registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions(),
    ) {
        val state = access()
        accessWaiting.forEach { it(state) }
        accessWaiting.clear()
    }

    private val trashLauncher = activity.registerForActivityResult(
        ActivityResultContracts.StartIntentSenderForResult(),
    ) { result ->
        trashWaiting?.invoke(if (result.resultCode == Activity.RESULT_OK) "trashed" else "cancelled")
        trashWaiting = null
    }

    override fun access(): String {
        fun granted(permission: String) = activity.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED
        return MediaAccess.state(
            images = granted(permissions.first()),
            video = granted(permissions.last()),
            askedBefore = prefs.getBoolean(ASKED, false),
            rationale = permissions.any { activity.shouldShowRequestPermissionRationale(it) },
        )
    }

    override fun requestAccess(state: (String) -> Unit) {
        activity.runOnUiThread {
            accessWaiting.add(state)
            if (accessWaiting.size == 1) {
                prefs.edit().putBoolean(ASKED, true).apply()
                permissionLauncher.launch(permissions)
            }
        }
    }

    override fun openSettings() {
        activity.runOnUiThread {
            activity.startActivity(
                Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", activity.packageName, null)),
            )
        }
    }

    // ---- listing ----------------------------------------------------------------------------

    private class Row(
        val id: Long,
        val video: Boolean,
        val name: String,
        val takenMs: Long,
        val width: Int,
        val height: Int,
        val durationMs: Long,
    )

    /** The library as read for the first page; later pages slice it, so none skips or repeats. */
    private var snapshot: List<Row> = emptyList()

    override fun listMedia(cursor: String?, limit: Int): JSONObject {
        if (cursor == null) snapshot = queryLibrary()
        val rows = snapshot
        val from = (cursor?.toIntOrNull() ?: 0).coerceIn(0, rows.size)
        val to = minOf(from + limit, rows.size)
        val items = JSONArray()
        for (row in rows.subList(from, to)) {
            val item = JSONObject()
                .put("id", (if (row.video) "v" else "i") + row.id)
                .put("kind", if (row.video) "video" else "image")
                .put("name", row.name)
                .put("dateTaken", Instant.ofEpochMilli(row.takenMs).toString())
                .put("width", row.width)
                .put("height", row.height)
            if (row.video) item.put("durationSeconds", (row.durationMs + 500) / 1000)
            items.put(item)
        }
        val page = JSONObject().put("items", items).put("total", rows.size)
        if (to < rows.size) page.put("nextCursor", to.toString()) else snapshot = emptyList()
        return page
    }

    private fun queryLibrary(): List<Row> {
        // Without the permission MediaStore answers with the app's own files only: say so instead.
        if (access() != "all") throw SecurityException("no media access")
        val columns = arrayOf(
            FileColumns._ID,
            FileColumns.MEDIA_TYPE,
            FileColumns.DISPLAY_NAME,
            FileColumns.DATE_TAKEN,
            FileColumns.DATE_MODIFIED,
            FileColumns.WIDTH,
            FileColumns.HEIGHT,
            FileColumns.ORIENTATION,
            FileColumns.DURATION,
        )
        val rows = ArrayList<Row>()
        val cursor = activity.contentResolver.query(
            MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL),
            columns,
            "${FileColumns.MEDIA_TYPE} IN (?, ?)",
            arrayOf(FileColumns.MEDIA_TYPE_IMAGE.toString(), FileColumns.MEDIA_TYPE_VIDEO.toString()),
            null,
        )
        // No cursor is a failed read, not an empty library: the page would drop every favourite.
        checkNotNull(cursor) { "MediaStore returned no cursor" }.use { c ->
            rows.ensureCapacity(c.count)
            while (c.moveToNext()) {
                val rotated = c.getInt(7) % 180 != 0
                val width = c.getInt(5)
                val height = c.getInt(6)
                rows.add(
                    Row(
                        id = c.getLong(0),
                        video = c.getInt(1) == FileColumns.MEDIA_TYPE_VIDEO,
                        name = c.getString(2) ?: "",
                        // Files without a capture date (screenshots, downloads) sort by file time.
                        takenMs = if (c.isNull(3) || c.getLong(3) <= 0) c.getLong(4) * 1000 else c.getLong(3),
                        width = if (rotated) height else width,
                        height = if (rotated) width else height,
                        durationMs = c.getLong(8),
                    ),
                )
            }
        }
        rows.sortByDescending { it.takenMs }
        return rows
    }

    // ---- trash ------------------------------------------------------------------------------

    override fun trash(id: String, outcome: (String) -> Unit) {
        activity.runOnUiThread {
            if (trashWaiting != null) {
                outcome("failed")
                return@runOnUiThread
            }
            try {
                val request = MediaStore.createTrashRequest(activity.contentResolver, listOf(mediaUri(id)), true)
                trashWaiting = outcome
                trashLauncher.launch(IntentSenderRequest.Builder(request.intentSender).build())
            } catch (e: Exception) {
                Log.w(TAG, "trash request failed", e)
                trashWaiting = null
                outcome("failed")
            }
        }
    }

    companion object {
        const val TAG = "FluxShell"
        private const val ASKED = "askedForMedia"

        /** The typed collection URI of a contract id (`i…` image, `v…` video). */
        fun mediaUri(id: String): Uri {
            val collection = if (id.startsWith("v")) {
                MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
            } else {
                MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
            }
            return ContentUris.withAppendedId(collection, id.substring(1).toLong())
        }
    }
}
