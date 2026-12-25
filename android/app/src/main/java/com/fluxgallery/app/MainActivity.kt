package com.fluxgallery.app

import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Bitmap
import android.net.http.SslError
import android.os.Bundle
import android.util.Log
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.webkit.ServiceWorkerClient
import android.webkit.ServiceWorkerController
import android.webkit.SslErrorHandler
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import java.util.concurrent.Executors

/**
 * One activity, one WebView over the published web build (AC2): the APK ships no page assets. The
 * shell adds the bridge, the media URLs, the navigation rule, Back and a native offline screen.
 */
class MainActivity : ComponentActivity() {
    private lateinit var webView: WebView
    private lateinit var offline: View
    private val bridgeThread = Executors.newSingleThreadExecutor()
    private var loadFailed = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val platform = AndroidPlatform(this)
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)

        webView = WebView(this)
        webView.setBackgroundColor(getColor(R.color.canvas))
        val container = FrameLayout(this)
        container.addView(webView, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
        offline = layoutInflater.inflate(R.layout.offline, container, false)
        offline.visibility = View.GONE
        offline.findViewById<View>(R.id.retry).setOnClickListener {
            offline.visibility = View.GONE
            webView.loadUrl(START_URL)
        }
        container.addView(offline)
        setContentView(container)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
        }
        val media = MediaServer(contentResolver, START_URL)
        webView.webViewClient = Client(UrlPolicy(START_URL), media)
        // Requests the service worker re-fetches arrive here instead of at the WebViewClient.
        ServiceWorkerController.getInstance().apply {
            serviceWorkerWebSettings.allowFileAccess = false
            serviceWorkerWebSettings.allowContentAccess = false
            setServiceWorkerClient(object : ServiceWorkerClient() {
                override fun shouldInterceptRequest(request: WebResourceRequest) = media.intercept(request)
            })
        }
        installBridge(platform)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            // The page holds one history entry per open layer (AC17).
            override fun handleOnBackPressed() {
                if (offline.visibility != View.VISIBLE && webView.canGoBack()) webView.goBack() else finish()
            }
        })

        webView.loadUrl(START_URL)
    }

    /** Without a WebView that supports it the page runs as the plain web app (AC6). */
    private fun installBridge(platform: Platform) {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            Log.w(AndroidPlatform.TAG, "no WEB_MESSAGE_LISTENER: the page runs without the bridge")
            return
        }
        val dispatcher = BridgeDispatcher(platform, OriginRule(ORIGIN), BuildConfig.VERSION_NAME)
        WebViewCompat.addWebMessageListener(webView, BridgeDispatcher.OBJECT_NAME, setOf(ORIGIN)) {
                _, message, sourceOrigin, isMainFrame, replyProxy ->
            val data = message.data ?: return@addWebMessageListener
            // Listing runs off the UI thread; replies go back on it.
            bridgeThread.execute {
                dispatcher.handle(sourceOrigin.toString(), isMainFrame, data) { reply ->
                    runOnUiThread { if (!isDestroyed) replyProxy.postMessage(reply) }
                }
            }
        }
    }

    private inner class Client(private val policy: UrlPolicy, private val media: MediaServer) : WebViewClient() {
        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
            media.intercept(request)

        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean =
            when (policy.decide(request.url.toString())) {
                UrlPolicy.Decision.STAY -> false
                UrlPolicy.Decision.EXTERNAL -> {
                    if (request.isForMainFrame) openExternal(request)
                    true
                }
                UrlPolicy.Decision.BLOCK -> true
            }

        override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) {
            loadFailed = false
        }

        override fun onPageFinished(view: WebView, url: String) {
            if (!loadFailed) offline.visibility = View.GONE
        }

        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (request.isForMainFrame) showOffline()
        }

        override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, response: WebResourceResponse) {
            if (request.isForMainFrame) showOffline()
        }

        override fun onReceivedSslError(view: WebView, handler: SslErrorHandler, error: SslError) {
            handler.cancel() // a certificate problem is never clicked through
        }
    }

    private fun showOffline() {
        loadFailed = true
        offline.visibility = View.VISIBLE
        offline.findViewById<View>(R.id.retry).requestFocus()
    }

    private fun openExternal(request: WebResourceRequest) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, request.url).addCategory(Intent.CATEGORY_BROWSABLE))
        } catch (e: ActivityNotFoundException) {
            Log.w(AndroidPlatform.TAG, "no browser", e)
        }
    }

    override fun onDestroy() {
        bridgeThread.shutdown()
        (webView.parent as FrameLayout).removeView(webView)
        webView.destroy()
        super.onDestroy()
    }

    private companion object {
        const val ORIGIN = "https://fluxthos.github.io"
        const val START_URL = "$ORIGIN/gallery/"
    }
}
