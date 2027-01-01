package io.github.sun685.folio

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Message
import android.provider.OpenableColumns
import android.util.Base64
import android.util.Log
import android.view.ViewGroup
import android.webkit.ConsoleMessage
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

/**
 * Folio as an Android app: a full-screen WebView around the same files the website serves,
 * loaded from LocalAssetServer (127.0.0.1) so ES module workers and pdf.js work natively.
 * Nothing in ../js knows about Android; file opening, exports, back navigation, and system-bar
 * tinting are wired from here through window.folio.
 */
class MainActivity : AppCompatActivity() {

    private var appPort: Int = 0
    private var appOrigin: String = ""

    private lateinit var rootContainer: FrameLayout
    private lateinit var webView: WebView

    private var appReady = false
    private val pendingUris = mutableListOf<Uri>()

    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingAudioPermissionRequest: PermissionRequest? = null

    private var pendingExportFile: File? = null
    private val exportStreams = ConcurrentHashMap<String, ExportSession>()

    private data class ExportSession(
        val file: File,
        val stream: FileOutputStream,
        val fileName: String,
        val mimeType: String,
    )

    private val fileChooserLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            val callback = filePathCallback
            filePathCallback = null
            if (callback == null) return@registerForActivityResult

            val uris = mutableListOf<Uri>()
            if (result.resultCode == Activity.RESULT_OK && result.data != null) {
                val data = result.data!!
                val clip = data.clipData
                if (clip != null) {
                    for (i in 0 until clip.itemCount) {
                        clip.getItemAt(i)?.uri?.let { uris.add(it) }
                    }
                } else {
                    data.data?.let { uris.add(it) }
                }
            }
            callback.onReceiveValue(if (uris.isEmpty()) null else uris.toTypedArray())
        }

    private val createDocumentLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            val source = pendingExportFile
            pendingExportFile = null
            if (source == null) return@registerForActivityResult
            try {
                if (result.resultCode == Activity.RESULT_OK) {
                    val destUri = result.data?.data
                    if (destUri != null) {
                        contentResolver.openOutputStream(destUri)?.use { out ->
                            source.inputStream().use { input -> input.copyTo(out) }
                        }
                    }
                }
            } catch (_: Exception) {
                // User cancelled or target storage was unavailable.
            } finally {
                source.delete()
            }
        }

    private val audioPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            val req = pendingAudioPermissionRequest
            pendingAudioPermissionRequest = null
            if (req == null) return@registerForActivityResult
            if (granted) {
                req.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
            } else {
                req.deny()
            }
        }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        appPort = LocalAssetServer.start(this)
        appOrigin = LocalAssetServer.origin()

        if ((applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true)
        }

        WindowCompat.setDecorFitsSystemWindows(window, false)
        applySystemBars(Color.parseColor("#e6e3db"), isDark = false)

        rootContainer = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#e6e3db"))
        }

        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { view, windowInsets ->
            val insets = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout(),
            )
            view.setPadding(insets.left, insets.top, insets.right, insets.bottom)
            WindowInsetsCompat.CONSUMED
        }

        webView = WebView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT,
            )
            setBackgroundColor(Color.parseColor("#e6e3db"))
            overScrollMode = WebView.OVER_SCROLL_NEVER

            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                mediaPlaybackRequiresUserGesture = false
                setSupportMultipleWindows(true)
                javaScriptCanOpenWindowsAutomatically = false
                allowFileAccess = false
                allowContentAccess = true
                cacheMode = WebSettings.LOAD_DEFAULT
                textZoom = 100
            }

            addJavascriptInterface(FolioBridge(), "FolioAndroid")
            webViewClient = createWebViewClient()
            webChromeClient = createWebChromeClient()

            setDownloadListener { url, _, contentDisposition, mimeType, _ ->
                if (url.startsWith("blob:")) {
                    val guessedName = URLUtil.guessFileName(url, contentDisposition, mimeType)
                    triggerBlobExport(url, guessedName, mimeType ?: "application/octet-stream")
                } else if (url.startsWith("https://") || url.startsWith("http://")) {
                    openExternally(Uri.parse(url))
                }
            }
        }

        rootContainer.addView(webView)
        setContentView(rootContainer)

        setupBackNavigation()
        collectIncomingUris(intent)
        webView.loadUrl("$appOrigin/")
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        collectIncomingUris(intent)
        if (appReady) handOverPendingUris()
    }

    override fun onPause() {
        flushFolioState()
        super.onPause()
    }

    override fun onStop() {
        flushFolioState()
        super.onStop()
    }

    override fun onDestroy() {
        exportStreams.values.forEach {
            runCatching { it.stream.close() }
            it.file.delete()
        }
        exportStreams.clear()
        pendingExportFile?.delete()
        webView.destroy()
        super.onDestroy()
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    val script = """
                        (() => {
                          const f = window.folio;
                          if (!f) return 'exit';
                          if (f.ui && typeof f.ui.escape === 'function' && f.ui.escape()) return 'handled';
                          if (f.peek && typeof f.clearPeek === 'function') { f.clearPeek(); return 'handled'; }
                          if (f.magnifier && f.magnifier.enabled && f.reader && f.reader.isOpen) { f.toggleMagnifier(); return 'handled'; }
                          if (f.reader && f.reader.isOpen) { f.reader.close(); return 'handled'; }
                          if (typeof f.saveNow === 'function') f.saveNow();
                          return 'exit';
                        })();
                    """.trimIndent()
                    webView.evaluateJavascript(script) { result ->
                        if (result == "\"exit\"" || result == "null") {
                            moveTaskToBack(true)
                        }
                    }
                }
            },
        )
    }

    private fun createWebViewClient(): WebViewClient = object : WebViewClient() {

        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            val uri = request.url
            if (uri.scheme == "http" && uri.host == "127.0.0.1" && uri.port == appPort) return false
            if (uri.scheme == "https" || uri.scheme == "http") {
                openExternally(uri)
            }
            return true
        }

        override fun onPageStarted(view: WebView?, url: String?, favicon: android.graphics.Bitmap?) {
            appReady = false
            super.onPageStarted(view, url, favicon)
        }

        override fun onPageFinished(view: WebView, url: String?) {
            super.onPageFinished(view, url)
            if (url != null && url.startsWith(appOrigin)) {
                injectAndroidGlue()
            }
        }
    }

    private fun createWebChromeClient(): WebChromeClient = object : WebChromeClient() {

        override fun onConsoleMessage(consoleMessage: ConsoleMessage): Boolean {
            val level = consoleMessage.messageLevel()
            if (level == ConsoleMessage.MessageLevel.ERROR || level == ConsoleMessage.MessageLevel.WARNING) {
                Log.w(
                    "FolioWeb",
                    "${level.name}: ${consoleMessage.message()} (${consoleMessage.sourceId()}:${consoleMessage.lineNumber()})",
                )
            }
            return false
        }

        override fun onShowFileChooser(
            webView: WebView,
            callback: ValueCallback<Array<Uri>>,
            params: FileChooserParams,
        ): Boolean {
            filePathCallback?.onReceiveValue(null)
            filePathCallback = callback

            val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = "*/*"
                if (params.mode == FileChooserParams.MODE_OPEN_MULTIPLE) {
                    putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                }
            }

            return try {
                fileChooserLauncher.launch(intent)
                true
            } catch (_: Exception) {
                filePathCallback = null
                false
            }
        }

        override fun onPermissionRequest(request: PermissionRequest) {
            val wantsAudio = request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)
            if (!wantsAudio) {
                request.deny()
                return
            }
            runOnUiThread {
                val granted = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.RECORD_AUDIO,
                ) == PackageManager.PERMISSION_GRANTED
                if (granted) {
                    request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
                } else {
                    pendingAudioPermissionRequest?.deny()
                    pendingAudioPermissionRequest = request
                    audioPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
                }
            }
        }

        override fun onCreateWindow(
            view: WebView,
            isDialog: Boolean,
            isUserGesture: Boolean,
            resultMsg: Message?,
        ): Boolean {
            val transport = resultMsg?.obj as? WebView.WebViewTransport ?: return false
            val tempWebView = WebView(this@MainActivity).apply {
                webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(
                        v: WebView,
                        req: WebResourceRequest,
                    ): Boolean {
                        val uri = req.url
                        if (uri.scheme == "https" || uri.scheme == "http") {
                            openExternally(uri)
                        }
                        v.destroy()
                        return true
                    }
                }
            }
            transport.webView = tempWebView
            resultMsg.sendToTarget()
            return true
        }
    }

    private fun injectAndroidGlue() {
        val glue = """
            (() => {
              if (window.__folioAndroidReady) return;
              window.__folioAndroidReady = true;

              // Wait for Folio's first rendered frame before handing over queued books.
              (async () => {
                while (!(window.folio && window.folio.lastRenderT)) {
                  await new Promise((r) => setTimeout(r, 50));
                }
                window.FolioAndroid.onAppReady();
              })();

              // Intercept blob: anchor downloads so backups, notes PDFs, and snips preserve their exact filename.
              const origClick = HTMLAnchorElement.prototype.click;
              HTMLAnchorElement.prototype.click = function () {
                if (this.download && typeof this.href === 'string' && this.href.startsWith('blob:')) {
                  window.__folioExportBlob(this.href, this.download);
                  return;
                }
                return origClick.apply(this, arguments);
              };

              window.__folioExportBlob = async (blobUrl, fileName, fallbackMime) => {
                try {
                  const res = await fetch(blobUrl);
                  const buf = new Uint8Array(await res.arrayBuffer());
                  const mime = (res.headers.get('content-type') || fallbackMime || 'application/octet-stream').split(';')[0];
                  const id = window.FolioAndroid.beginExport(fileName || 'folio-export', mime);
                  const chunkSize = 262144; // 256 KB per bridge call
                  for (let i = 0; i < buf.length; i += chunkSize) {
                    const slice = buf.subarray(i, Math.min(i + chunkSize, buf.length));
                    let bin = '';
                    for (let j = 0; j < slice.length; j++) bin += String.fromCharCode(slice[j]);
                    window.FolioAndroid.writeExportChunk(id, btoa(bin));
                  }
                  window.FolioAndroid.finishExport(id);
                } catch (err) {
                  console.error('export', err);
                }
              };

              // Sync Android system bar colors with Folio's live wall/lamp/night theme.
              let lastSent = '';
              const syncTheme = () => {
                const bg = getComputedStyle(document.body).backgroundColor || '#e6e3db';
                const dark = document.body.hasAttribute('data-night') ||
                  document.body.getAttribute('data-theme') === 'dark' ||
                  document.body.getAttribute('data-theme') === 'color' ||
                  document.documentElement.getAttribute('data-boot-theme') === 'dark';
                const key = bg + '|' + dark;
                if (key === lastSent) return;
                lastSent = key;
                window.FolioAndroid.onThemeChanged(bg, dark);
              };
              const mo = new MutationObserver(syncTheme);
              mo.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'data-boot-theme'] });
              mo.observe(document.body, { attributes: true, attributeFilter: ['style', 'data-theme', 'data-night'] });
              syncTheme();
            })();
        """.trimIndent()
        webView.evaluateJavascript(glue, null)
    }

    private fun triggerBlobExport(blobUrl: String, fileName: String, mimeType: String) {
        val script = "window.__folioExportBlob && window.__folioExportBlob(${JSONObject.quote(blobUrl)}, ${JSONObject.quote(fileName)}, ${JSONObject.quote(mimeType)});"
        webView.evaluateJavascript(script, null)
    }

    private fun collectIncomingUris(intent: Intent?) {
        if (intent == null) return
        when (intent.action) {
            Intent.ACTION_VIEW -> intent.data?.let { pendingUris.add(it) }
            Intent.ACTION_SEND -> getParcelableUri(intent, Intent.EXTRA_STREAM)?.let { pendingUris.add(it) }
            Intent.ACTION_SEND_MULTIPLE -> getParcelableUriList(intent, Intent.EXTRA_STREAM).forEach {
                pendingUris.add(it)
            }
        }
    }

    @Suppress("DEPRECATION")
    private fun getParcelableUri(intent: Intent, key: String): Uri? =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            intent.getParcelableExtra(key, Uri::class.java)
        } else {
            intent.getParcelableExtra(key)
        }

    @Suppress("DEPRECATION")
    private fun getParcelableUriList(intent: Intent, key: String): List<Uri> =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            intent.getParcelableArrayListExtra(key, Uri::class.java).orEmpty()
        } else {
            intent.getParcelableArrayListExtra<Uri>(key).orEmpty()
        }

    private fun handOverPendingUris() {
        if (!appReady || pendingUris.isEmpty()) return
        val batch = pendingUris.toList()
        pendingUris.clear()

        val jsonList = JSONArray()
        for (uri in batch) {
            val item = JSONObject().apply {
                put("url", LocalAssetServer.lendUri(uri))
                put("name", resolveDisplayName(uri))
                put("mime", contentResolver.getType(uri) ?: "")
            }
            jsonList.put(item)
        }

        // Mirrors desktop/main.cjs takeIn(list): imports books and opens a single book immediately.
        val script = """
            (async (list) => {
              const folio = window.folio;
              if (!folio) return;
              const files = await Promise.all(
                list.map(async ({ url, name, mime }) => new File([await (await fetch(url)).blob()], name, mime ? { type: mime } : undefined))
              );
              if (files.length > 1) return void folio.addFiles(files);
              let res = null;
              await folio.queueImport(1, async () => {
                res = await folio.takeFiles(files, folio.shelf.mode === 'case' ? folio.shelf.row.shelfId : null);
              });
              const meta = res && (res.added[0] || (res.known[0] && res.known[0].meta));
              if (meta) folio.openBookById(meta.id);
            })($jsonList);
        """.trimIndent()
        webView.evaluateJavascript(script, null)
    }

    private fun resolveDisplayName(uri: Uri): String {
        if (uri.scheme == "content") {
            contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
                if (cursor.moveToFirst()) {
                    val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (idx >= 0) {
                        val name = cursor.getString(idx)
                        if (!name.isNullOrBlank()) return name
                    }
                }
            }
        }
        return uri.lastPathSegment?.substringAfterLast('/')?.takeIf { it.isNotBlank() } ?: "book.pdf"
    }

    private fun flushFolioState() {
        if (appReady) {
            webView.evaluateJavascript("window.folio && window.folio.saveNow && window.folio.saveNow();", null)
        }
    }

    private fun openExternally(uri: Uri) {
        runCatching {
            startActivity(Intent(Intent.ACTION_VIEW, uri))
        }
    }

    private fun parseCssColor(css: String): Int {
        val trimmed = css.trim()
        if (trimmed.startsWith("#")) {
            return runCatching { Color.parseColor(trimmed) }.getOrDefault(Color.parseColor("#e6e3db"))
        }
        val nums = Regex("\\d+").findAll(trimmed).map { it.value.toInt().coerceIn(0, 255) }.toList()
        if (nums.size >= 3) {
            return Color.rgb(nums[0], nums[1], nums[2])
        }
        return Color.parseColor("#e6e3db")
    }

    @Suppress("DEPRECATION")
    private fun applySystemBars(color: Int, isDark: Boolean) {
        window.statusBarColor = color
        window.navigationBarColor = color
        if (::rootContainer.isInitialized) {
            rootContainer.setBackgroundColor(color)
        }
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.isAppearanceLightStatusBars = !isDark
        controller.isAppearanceLightNavigationBars = !isDark
    }

    private inner class FolioBridge {

        @JavascriptInterface
        fun onAppReady() {
            runOnUiThread {
                appReady = true
                handOverPendingUris()
            }
        }

        @JavascriptInterface
        fun onThemeChanged(cssBg: String, isDark: Boolean) {
            val color = parseCssColor(cssBg)
            runOnUiThread {
                applySystemBars(color, isDark)
            }
        }

        @JavascriptInterface
        fun beginExport(fileName: String, mimeType: String): String {
            val id = UUID.randomUUID().toString()
            val safeName = fileName.replace(Regex("[^A-Za-z0-9._-]"), "_").ifBlank { "folio-export" }
            val tempFile = File(cacheDir, "export-$id-$safeName")
            exportStreams[id] = ExportSession(
                file = tempFile,
                stream = FileOutputStream(tempFile),
                fileName = fileName.ifBlank { safeName },
                mimeType = mimeType.ifBlank { "application/octet-stream" },
            )
            return id
        }

        @JavascriptInterface
        fun writeExportChunk(id: String, base64Chunk: String) {
            val session = exportStreams[id] ?: return
            val bytes = Base64.decode(base64Chunk, Base64.DEFAULT)
            session.stream.write(bytes)
        }

        @JavascriptInterface
        fun finishExport(id: String) {
            val session = exportStreams.remove(id) ?: return
            runCatching { session.stream.flush() }
            runCatching { session.stream.close() }
            runOnUiThread {
                pendingExportFile?.delete()
                pendingExportFile = session.file
                val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = session.mimeType
                    putExtra(Intent.EXTRA_TITLE, session.fileName)
                }
                try {
                    createDocumentLauncher.launch(intent)
                } catch (_: Exception) {
                    pendingExportFile = null
                    session.file.delete()
                }
            }
        }
    }
}
