package com.tukyo.arcade

import org.json.JSONObject

/**
 * Kotlin's view of arcade.config.json, the one file every Tukyo Arcade value lives in (Gradle embeds it as
 * BuildConfig.CONFIG_JSON). No values here, only names, types and what each one means. The web reads the same file
 * through web/src/config.ts.
 */
object ArcadeConfig {
    private val json = JSONObject(BuildConfig.CONFIG_JSON)

    /** Everything about the dev PC: its dev server and the DevTools access. */
    private val dev: JSONObject = json.getJSONObject("dev")

    object DevServer {
        private val section: JSONObject = dev.getJSONObject("server")

        /** The dev PC's IP. The debug build loads the dev server from it, and only it may connect to the DevTools port. */
        val HOST: String = section.getString("host")

        /** Where the debug build looks for the PC's dev server, e.g. "http://192.168.0.18:5174". */
        val URL: String = "http://$HOST:${section.getInt("port")}"

        /** How long to wait for the dev server before falling back to the bundled web app (connect and read, each). */
        val TIMEOUT_MS: Int = section.getInt("timeoutMs")
    }

    object DevTools {
        /** Network port the app opens for chrome://inspect (instead of ADB). Only DevServer.HOST may connect. */
        val PORT: Int = dev.getJSONObject("tools").getInt("port")
    }

    object BundledUi {
        /** Made-up host the WebView loads the APK's built-in web app from. ArcadeWebViewClient answers it; it never reaches the network. */
        val HOST: String = json.getJSONObject("bundledUi").getString("host")

        /** The built-in web app's start page. */
        val URL: String = "https://$HOST/index.html"
    }

    object Storage {
        /** Name of the SharedPreferences file the web app's saved data lives in (AndroidBridge.load / save). */
        val FILE: String = json.getJSONObject("storage").getString("file")
    }
}
