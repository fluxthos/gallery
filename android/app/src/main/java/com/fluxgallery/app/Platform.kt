package com.fluxgallery.app

import org.json.JSONObject

/** What the bridge needs from Android. */
interface Platform {
    /** One of the contract's accessStates. */
    fun access(): String

    fun requestAccess(state: (String) -> Unit)

    fun openSettings()

    /** `{items, total, nextCursor?}`, newest first. */
    fun listMedia(cursor: String?, limit: Int): JSONObject

    /** Outcome: "trashed", "cancelled" or "failed". */
    fun trash(id: String, outcome: (String) -> Unit)
}
