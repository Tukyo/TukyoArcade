package com.tukyo.arcade

import android.app.Activity
import android.os.Bundle
import android.webkit.WebView
import android.window.OnBackInvokedDispatcher
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URI

/**
 * The whole app: one full-screen WebView running the web app (hub + games). The debug build loads the PC's dev server
 * if it answers (hot reload), else the copy bundled in the APK; the release build always loads the bundled copy.
 */
class MainActivity : Activity() {
    private lateinit var webView: WebView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        webView = WebView(this)
        webView.settings.javaScriptEnabled = true
        webView.addJavascriptInterface(AndroidBridge(this), "Android")
        webView.webViewClient = ArcadeWebViewClient(assets)
        setContentView(webView)
        webView.requestFocus()

        // Back never reaches the page as a key, so Android hands it over here and it goes to the web app's hook.
        onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT) { onBack() }

        if (!BuildConfig.DEBUG) {
            webView.loadUrl(ArcadeConfig.BundledUi.URL)
            return
        }

        ArcadeDevTools.start()

        val devUrl: String = ArcadeConfig.DevServer.URL
        Thread {
            val devServerUp: Boolean = try {
                val connection: HttpURLConnection = URI(devUrl).toURL().openConnection() as HttpURLConnection
                connection.connectTimeout = ArcadeConfig.DevServer.TIMEOUT_MS
                connection.readTimeout = ArcadeConfig.DevServer.TIMEOUT_MS
                connection.responseCode == 200
            } catch (e: IOException) {
                false
            }
            runOnUiThread { webView.loadUrl(if (devServerUp) devUrl else ArcadeConfig.BundledUi.URL) }
        }.start()
    }

    /**
     * Back goes to the web app (window.arcadeBack: a game returns to the hub, the hub closes the app). If the page has no
     * hook (still loading, or broken), the app closes, so Back always gets you out.
     */
    private fun onBack() {
        val script = "typeof window.arcadeBack === 'function' ? (window.arcadeBack(), 'ok') : 'none'"
        webView.evaluateJavascript(script) { result: String? ->
            if (result != "\"ok\"") finish()
        }
    }

    override fun onDestroy() {
        if (::webView.isInitialized) webView.destroy()
        super.onDestroy()
    }
}
