package com.fluxgallery.app

/** AC6: the bridge answers only the top frame of exactly this origin. */
class OriginRule(private val allowedOrigin: String) {
    fun allows(origin: String, isMainFrame: Boolean): Boolean = isMainFrame && origin == allowedOrigin
}
