package com.tukyo.arcade

import android.content.Context
import android.content.SharedPreferences
import android.webkit.JavascriptInterface

/**
 * What the web app sees as `window.Android`. Android's JS bridge can only pass strings, numbers and booleans.
 * Every @JavascriptInterface function runs on a background thread (the WebView's JS thread), not the UI thread.
 */
class AndroidBridge(private val activity: MainActivity) {
    /**
     * Saved data, kept on the Streamer in one SharedPreferences file (ArcadeConfig.Storage.FILE): survives restarts and
     * updates, wiped only by uninstalling or "Clear data". One store no matter where the page came from (dev server or
     * bundled copy), unlike the browser's localStorage, which is kept per address.
     */
    private val prefs: SharedPreferences =
        activity.getSharedPreferences(ArcadeConfig.Storage.FILE, Context.MODE_PRIVATE)

    /** The value saved under `key`, or null if nothing is. */
    @JavascriptInterface
    fun load(key: String): String? = prefs.getString(key, null)

    /** Saves `value` under `key` (written to disk in the background). */
    @JavascriptInterface
    fun save(key: String, value: String) {
        prefs.edit().putString(key, value).apply()
    }

    /** Closes the app (Back on the hub), which brings back whatever was on screen before: TTOS. */
    @JavascriptInterface
    fun exit() {
        activity.runOnUiThread { activity.finish() }
    }
}
