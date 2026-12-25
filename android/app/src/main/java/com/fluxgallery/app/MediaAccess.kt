package com.fluxgallery.app

/** AC7, AC8: the contract's access state from what Android reports. */
object MediaAccess {
    fun state(images: Boolean, video: Boolean, askedBefore: Boolean, rationale: Boolean): String = when {
        images && video -> "all"
        !askedBefore -> "not-asked"
        rationale -> "denied"
        else -> "blocked"
    }
}
