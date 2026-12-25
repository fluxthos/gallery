package com.fluxgallery.app

import org.json.JSONException
import org.json.JSONObject

/**
 * The bridge of android/bridge.contract.json. Replies go to a callback: permission and trash
 * answers come later. Only ids listed by this instance can be trashed (AC15). Not thread safe:
 * call [handle] from one thread.
 */
class BridgeDispatcher(
    private val platform: Platform,
    private val origins: OriginRule,
    private val versionName: String,
) {
    private val listed = HashSet<String>()

    fun handle(origin: String, isMainFrame: Boolean, message: String, reply: (String) -> Unit) {
        if (!origins.allows(origin, isMainFrame)) return
        val request = try {
            JSONObject(message)
        } catch (e: JSONException) {
            return
        }
        val id = request.optString("id")
        val args = request.optJSONObject("args") ?: JSONObject()

        fun ok(result: JSONObject) = reply(envelope(id, true).put("result", result).toString())
        fun fail(error: String) = reply(envelope(id, false).put("error", error).toString())
        fun state(state: String) = ok(JSONObject().put("state", state))

        try {
            when (request.optString("cap")) {
                "info" -> ok(JSONObject().put("shellVersionName", versionName).put("contractVersion", CONTRACT_VERSION))
                "access" -> state(platform.access())
                "requestAccess" -> platform.requestAccess(::state)
                "openSettings" -> {
                    platform.openSettings()
                    ok(JSONObject())
                }
                "listMedia" -> {
                    val limit = args.opt("limit") as? Int
                    val cursor = args.opt("cursor")
                    if (limit == null || limit !in 1..MAX_LIMIT || (cursor != null && cursor !is String)) {
                        fail("bad-args")
                    } else {
                        val page = platform.listMedia(cursor as String?, limit)
                        val items = page.getJSONArray("items")
                        for (i in 0 until items.length()) listed.add(items.getJSONObject(i).getString("id"))
                        ok(page)
                    }
                }
                "trash" -> {
                    val target = args.opt("id") as? String
                    when {
                        target == null -> fail("bad-args")
                        target !in listed -> fail("denied")
                        else -> platform.trash(target) { outcome ->
                            if (outcome == "failed") fail("failed") else ok(JSONObject().put("outcome", outcome))
                        }
                    }
                }
                else -> fail("unknown-capability")
            }
        } catch (e: SecurityException) {
            fail("denied")
        } catch (e: Exception) {
            fail("failed")
        }
    }

    private fun envelope(id: String, ok: Boolean) = JSONObject().put("v", CONTRACT_VERSION).put("id", id).put("ok", ok)

    companion object {
        const val OBJECT_NAME = "FluxShell"
        const val CONTRACT_VERSION = 1
        private const val MAX_LIMIT = 500
    }
}
