package com.tukyo.arcade

import android.content.res.AssetManager
import android.webkit.MimeTypeMap
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import java.io.IOException

/** Serves the web app bundled in the APK (at ArcadeConfig.BundledUi.HOST), and falls back to it when the dev server can't be reached. */
class ArcadeWebViewClient(private val assets: AssetManager) : WebViewClient() {

    override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
        if (request.url.host != ArcadeConfig.BundledUi.HOST) return null

        val path: String = request.url.path.orEmpty().trimStart('/').ifEmpty { "index.html" }
        val mime: String? = MimeTypeMap.getSingleton().getMimeTypeFromExtension(path.substringAfterLast('.'))
        return try {
            WebResourceResponse(mime, "utf-8", assets.open(path))
        } catch (e: IOException) {
            null
        }
    }

    override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
        if (request.isForMainFrame && request.url.host != ArcadeConfig.BundledUi.HOST) {
            view.loadUrl(ArcadeConfig.BundledUi.URL)
        }
    }
}
