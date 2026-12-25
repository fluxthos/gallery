package com.fluxgallery.app

import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

private const val ORIGIN = "https://fluxthos.github.io"

/** AC5, AC6, AC15: dispatch, origin gate and the listed-ids allow list. Android sits behind Platform. */
class BridgeDispatcherTest {
    private class FakePlatform : Platform {
        val calls = ArrayList<String>()
        var listFails = false

        override fun access(): String {
            calls.add("access")
            return "all"
        }

        override fun requestAccess(state: (String) -> Unit) {
            calls.add("requestAccess")
            state("denied")
        }

        override fun openSettings() {
            calls.add("openSettings")
        }

        override fun listMedia(cursor: String?, limit: Int): JSONObject {
            calls.add("listMedia")
            check(!listFails) { "MediaStore returned no cursor" }
            return JSONObject().put("items", JSONArray().put(JSONObject().put("id", "i42"))).put("total", 1)
        }

        override fun trash(id: String, outcome: (String) -> Unit) {
            calls.add("trash:$id")
            outcome("trashed")
        }
    }

    private val platform = FakePlatform()
    private val dispatcher = BridgeDispatcher(platform, OriginRule(ORIGIN), "1.0.0")

    private fun parse(text: String): JSONObject =
        try {
            JSONObject(text)
        } catch (e: JSONException) {
            throw AssertionError(e)
        }

    private fun send(origin: String, mainFrame: Boolean, cap: String, args: JSONObject): List<JSONObject> {
        val replies = ArrayList<JSONObject>()
        val message = JSONObject().put("v", 1).put("id", "r").put("cap", cap).put("args", args).toString()
        dispatcher.handle(origin, mainFrame, message) { replies.add(parse(it)) }
        return replies
    }

    private fun call(cap: String, args: JSONObject): JSONObject = send(ORIGIN, true, cap, args)[0]

    @Test
    fun foreignOriginsAndFramesGetNothing() {
        assertTrue(send("https://evil.example", true, "listMedia", JSONObject().put("limit", 10)).isEmpty())
        assertTrue(send(ORIGIN, false, "access", JSONObject()).isEmpty())
        assertTrue(platform.calls.isEmpty())
    }

    @Test
    fun everyContractCapabilityIsKnown() {
        for (cap in ContractFile.load().getJSONObject("capabilities").keys()) {
            val reply = call(cap, JSONObject())
            assertTrue(cap, reply.getBoolean("ok") || reply.getString("error") != "unknown-capability")
        }
        assertEquals("unknown-capability", call("delete", JSONObject()).getString("error"))
    }

    @Test
    fun limitOutOfRangeIsBadArgs() {
        assertEquals("bad-args", call("listMedia", JSONObject().put("limit", 501)).getString("error"))
        assertEquals("bad-args", call("listMedia", JSONObject()).getString("error"))
    }

    @Test
    fun aFailedListingIsAnErrorNotAnEmptyLibrary() {
        platform.listFails = true
        val reply = call("listMedia", JSONObject().put("limit", 500))
        assertEquals(false, reply.getBoolean("ok"))
        assertEquals("failed", reply.getString("error"))
    }

    @Test
    fun onlyListedIdsCanBeTrashed() {
        assertEquals("denied", call("trash", JSONObject().put("id", "i42")).getString("error"))
        assertTrue(platform.calls.isEmpty())
        call("listMedia", JSONObject().put("limit", 500))
        assertEquals("trashed", call("trash", JSONObject().put("id", "i42")).getJSONObject("result").getString("outcome"))
        assertEquals("denied", call("trash", JSONObject().put("id", "i43")).getString("error"))
    }

    @Test
    fun repliesHaveTheShapeOfTheContractExamples() {
        val capabilities = ContractFile.load().getJSONObject("capabilities")
        call("listMedia", JSONObject().put("limit", 500))
        for (cap in arrayOf("info", "access", "requestAccess", "openSettings", "trash")) {
            val args = if (cap == "trash") JSONObject().put("id", "i42") else JSONObject()
            val result = call(cap, args).getJSONObject("result")
            val example = capabilities.getJSONObject(cap).getJSONObject("example")
            assertEquals(cap, example.length(), result.length())
            for (key in example.keys()) {
                assertTrue("$cap.$key", result.has(key))
            }
        }
        assertEquals(BridgeDispatcher.CONTRACT_VERSION, call("info", JSONObject()).getJSONObject("result").getInt("contractVersion"))
    }
}
