package com.fluxgallery.app

import android.content.ContentResolver
import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.net.Uri
import android.util.Log
import android.util.Size
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.InputStream

/**
 * AC10: answers the `_media/` URLs on the page's own origin, for the page and for its service
 * worker. Runs on WebView's background threads.
 */
class MediaServer(private val resolver: ContentResolver, startUrl: String) {
    private val start = Uri.parse(startUrl)

    /** Null: not a media URL, let WebView load it. */
    fun intercept(request: WebResourceRequest): WebResourceResponse? {
        val url = request.url
        if (url.scheme != start.scheme || url.encodedAuthority != start.encodedAuthority) return null
        val route = MediaRoute.parse(url.encodedPath ?: return null) ?: return null
        return try {
            val uri = AndroidPlatform.mediaUri(route.id)
            if (route.thumbnail) {
                thumbnail(uri, route.id.startsWith("v"), url.getQueryParameter("s")?.toIntOrNull() ?: DEFAULT_PX)
            } else {
                val range = request.requestHeaders.entries.firstOrNull { it.key.equals("Range", ignoreCase = true) }?.value
                file(uri, range)
            }
        } catch (e: Exception) {
            Log.w(AndroidPlatform.TAG, "media ${route.id}", e)
            empty(404, "Not Found")
        }
    }

    private fun thumbnail(uri: Uri, video: Boolean, requested: Int): WebResourceResponse {
        val px = requested.coerceIn(1, MAX_PX)
        val bitmap = if (video || px <= SYSTEM_THUMBNAIL_PX) {
            resolver.loadThumbnail(uri, Size(px, px), null)
        } else {
            // The system thumbnail is too small for a full view (HEIC, RAW): decode the original.
            ImageDecoder.decodeBitmap(ImageDecoder.createSource(resolver, uri)) { decoder, info, _ ->
                val scale = px.toFloat() / maxOf(info.size.width, info.size.height)
                if (scale < 1) {
                    decoder.setTargetSize(
                        maxOf(1, (info.size.width * scale).toInt()),
                        maxOf(1, (info.size.height * scale).toInt()),
                    )
                }
            }
        }
        val bytes = ByteArrayOutputStream()
        bitmap.compress(Bitmap.CompressFormat.JPEG, 85, bytes)
        bitmap.recycle()
        return response("image/jpeg", 200, "OK", bytes.size().toLong(), ByteArrayInputStream(bytes.toByteArray()))
    }

    private fun file(uri: Uri, rangeHeader: String?): WebResourceResponse {
        val mime = resolver.getType(uri) ?: "application/octet-stream"
        val size = resolver.openAssetFileDescriptor(uri, "r")?.use { it.length } ?: -1L
        val stream = resolver.openInputStream(uri) ?: return empty(404, "Not Found")
        if (rangeHeader == null || size < 0) return response(mime, 200, "OK", size, stream)
        val range = ByteRange.parse(rangeHeader, size)
        if (range == null) {
            stream.close()
            return empty(416, "Range Not Satisfiable", mapOf("Content-Range" to "bytes */$size"))
        }
        // Not pre-seeked: WebView skips `start` itself.
        return response(
            mime,
            206,
            "Partial Content",
            range.end - range.start + 1,
            CutStream(stream, range.end + 1),
            mapOf("Content-Range" to "bytes ${range.start}-${range.end}/$size"),
        )
    }

    private fun response(
        mime: String,
        status: Int,
        reason: String,
        length: Long,
        body: InputStream,
        extra: Map<String, String> = emptyMap(),
    ): WebResourceResponse {
        val headers = HashMap(extra)
        headers["Accept-Ranges"] = "bytes"
        headers["Cache-Control"] = "no-store"
        if (length >= 0) headers["Content-Length"] = length.toString()
        return WebResourceResponse(mime, null, status, reason, headers, body)
    }

    private fun empty(status: Int, reason: String, extra: Map<String, String> = emptyMap()) =
        response("text/plain", status, reason, 0, ByteArrayInputStream(ByteArray(0)), extra)

    private companion object {
        const val DEFAULT_PX = 320
        const val SYSTEM_THUMBNAIL_PX = 512
        const val MAX_PX = 4096
    }
}
