package com.fluxgallery.app

import java.io.File
import org.json.JSONObject

/** android/bridge.contract.json, the same file the page tests read (AC5). app/build.gradle sets "flux.contract". */
internal object ContractFile {
    fun load(): JSONObject = JSONObject(File(System.getProperty("flux.contract") ?: "../bridge.contract.json").readText())
}
