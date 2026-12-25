package com.fluxgallery.app

import java.net.URI
import java.net.URISyntaxException

/** AC2: what the main frame may do with a URL. In-app URLs are those under the start URL. */
class UrlPolicy(startUrl: String) {
    enum class Decision { STAY, EXTERNAL, BLOCK }

    private val start = URI(startUrl)

    fun decide(url: String): Decision {
        val uri = try {
            // Query and fragment do not affect the decision and may hold characters URI rejects.
            URI(url.substringBefore('#').substringBefore('?')).normalize()
        } catch (e: URISyntaxException) {
            return Decision.BLOCK
        }
        val scheme = uri.scheme?.lowercase() ?: return Decision.BLOCK
        if (scheme != "https" && scheme != "http") return Decision.BLOCK
        val path = uri.rawPath ?: return Decision.BLOCK
        val inApp = scheme == "https" &&
            uri.rawAuthority?.lowercase() == start.rawAuthority &&
            path.startsWith(start.rawPath) &&
            // An encoded dot segment would survive normalize() and be resolved by the server.
            !path.contains("%2e", ignoreCase = true)
        return if (inApp) Decision.STAY else Decision.EXTERNAL
    }
}
