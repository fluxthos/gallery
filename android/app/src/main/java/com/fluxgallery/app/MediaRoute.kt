package com.fluxgallery.app

/** AC10: `_media/thumb/{id}` and `_media/file/{id}` under the app's path. */
class MediaRoute private constructor(val id: String, val thumbnail: Boolean) {
    companion object {
        private val PATH = Regex("/gallery/_media/(file|thumb)/([iv][0-9]{1,19})")

        fun parse(path: String): MediaRoute? {
            val (kind, id) = PATH.matchEntire(path)?.destructured ?: return null
            return MediaRoute(id, kind == "thumb")
        }
    }
}
