package com.fluxgallery.app

import org.junit.Assert.assertEquals
import org.junit.Test

/** AC7, AC8: the access state from what Android reports. Arguments: images, video, askedBefore, rationale. */
class MediaAccessTest {
    @Test
    fun granted() {
        assertEquals("all", MediaAccess.state(true, true, true, false))
    }

    @Test
    fun refusals() {
        assertEquals("not-asked", MediaAccess.state(false, false, false, false))
        assertEquals("denied", MediaAccess.state(false, false, true, true))
        assertEquals("blocked", MediaAccess.state(false, false, true, false))
    }
}
