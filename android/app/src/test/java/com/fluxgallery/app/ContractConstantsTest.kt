package com.fluxgallery.app

import org.junit.Assert.assertEquals
import org.junit.Test

/** AC5: the values the shell hard-codes (the contract file is not packaged into the APK) match the contract file. */
class ContractConstantsTest {
    @Test
    fun bridgeObjectNameAndVersionMatchTheContract() {
        val contract = ContractFile.load()
        assertEquals(contract.getString("bridgeObject"), BridgeDispatcher.OBJECT_NAME)
        assertEquals(contract.getInt("contractVersion"), BridgeDispatcher.CONTRACT_VERSION)
    }
}
