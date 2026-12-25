package com.fluxgallery.app

import java.util.Locale
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/** AC2, AC6, AC10: navigation, origin, media route and Range rules, all pure JVM. */
class PolicyTest {
    @Test
    fun navigationFollowsContractVectors() {
        val policy = ContractFile.load().getJSONObject("policy")
        val rule = UrlPolicy(policy.getString("startUrl"))
        val vectors = policy.getJSONArray("navigationVectors")
        for (i in 0 until vectors.length()) {
            val v = vectors.getJSONObject(i)
            assertEquals(v.getString("url"), v.getString("decision"), rule.decide(v.getString("url")).name.lowercase(Locale.ROOT))
        }
    }

    @Test
    fun originFollowsContractVectors() {
        val policy = ContractFile.load().getJSONObject("policy")
        val rule = OriginRule(policy.getString("allowedOrigin"))
        val vectors = policy.getJSONArray("originVectors")
        for (i in 0 until vectors.length()) {
            val v = vectors.getJSONObject(i)
            assertEquals(v.toString(), v.getBoolean("allowed"), rule.allows(v.getString("origin"), v.getBoolean("isMainFrame")))
        }
    }

    @Test
    fun mediaRouteAcceptsOnlyWellFormedPathsUnderTheApp() {
        assertEquals("i42", MediaRoute.parse("/gallery/_media/file/i42")!!.id)
        assertEquals(true, MediaRoute.parse("/gallery/_media/thumb/v7")!!.thumbnail)
        assertNull(MediaRoute.parse("/gallery/_media/file/../i42"))
        assertNull(MediaRoute.parse("/gallery/_media/file/42"))
        assertNull(MediaRoute.parse("/other/_media/file/i42"))
    }

    @Test
    fun rangeRequests() {
        val r = ByteRange.parse("bytes=10-", 100)!!
        assertEquals(10L, r.start)
        assertEquals(99L, r.end)
        assertEquals(90L, ByteRange.parse("bytes=-10", 100)!!.start)
        assertEquals(19L, ByteRange.parse("bytes=10-19", 100)!!.end)
        assertNull(ByteRange.parse("bytes=100-", 100))
        assertNull(ByteRange.parse(null, 100))
    }

    @Test
    fun rangeStreamStartsAtByteZeroAndStopsAfterEnd() {
        // WebView skips `start` itself, then reads to the end of what it was given.
        val stream = CutStream(ByteArray(100) { it.toByte() }.inputStream(), 20)
        assertEquals(10L, stream.skip(10))
        assertArrayEquals(ByteArray(10) { (it + 10).toByte() }, stream.readBytes())
    }
}
