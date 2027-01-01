package io.github.sun685.folio

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import java.io.BufferedReader
import java.io.IOException
import java.io.InputStreamReader
import java.io.OutputStream
import java.net.BindException
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.ServerSocket
import java.net.Socket
import java.net.URLDecoder
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/**
 * In-process loopback HTTP server bound strictly to 127.0.0.1 so Android WebView loads Folio
 * through Chromium's native HTTP stack. Unlike shouldInterceptRequest, this cleanly serves
 * ES module workers, nested module workers (pdf.js inside painter-worker), and worker fetches
 * while preserving a Secure Context (http://127.0.0.1:<port>) for IndexedDB and Web APIs.
 */
object LocalAssetServer {

    private const val HOST = "127.0.0.1"
    private val PREFERRED_PORTS = intArrayOf(47193, 47194, 47195, 0)

    private val MIME_TYPES = mapOf(
        "html" to "text/html; charset=utf-8",
        "js" to "text/javascript; charset=utf-8",
        "mjs" to "text/javascript; charset=utf-8",
        "css" to "text/css; charset=utf-8",
        "json" to "application/json; charset=utf-8",
        "webmanifest" to "application/manifest+json; charset=utf-8",
        "svg" to "image/svg+xml; charset=utf-8",
        "txt" to "text/plain; charset=utf-8",
        "md" to "text/plain; charset=utf-8",
        "png" to "image/png",
        "jpg" to "image/jpeg",
        "jpeg" to "image/jpeg",
        "webp" to "image/webp",
        "woff2" to "font/woff2",
        "woff" to "font/woff",
        "ttf" to "font/ttf",
        "bin" to "application/octet-stream",
        "pfb" to "application/octet-stream",
        "bcmap" to "application/octet-stream",
        "pdf" to "application/pdf",
        "zip" to "application/zip",
        "gz" to "application/gzip",
    )

    @Volatile
    private var serverSocket: ServerSocket? = null

    @Volatile
    private var boundPort: Int = 0

    private lateinit var appContext: Context
    private val lentUris = ConcurrentHashMap<String, Uri>()

    private val executor: ExecutorService = Executors.newCachedThreadPool { r ->
        Thread(r, "folio-http").apply { isDaemon = true }
    }

    @Synchronized
    fun start(context: Context): Int {
        val existing = serverSocket
        if (existing != null && !existing.isClosed) {
            return boundPort
        }
        appContext = context.applicationContext

        val loopback = InetAddress.getByName(HOST)
        var opened: ServerSocket? = null
        var lastError: IOException? = null
        for (p in PREFERRED_PORTS) {
            try {
                val candidate = ServerSocket()
                candidate.reuseAddress = true
                candidate.bind(InetSocketAddress(loopback, p), 64)
                opened = candidate
                break
            } catch (e: BindException) {
                lastError = e
            }
        }
        val socket = opened ?: throw (lastError ?: IOException("Could not bind local server socket"))
        serverSocket = socket
        boundPort = socket.localPort

        Thread({
            while (!socket.isClosed) {
                try {
                    val client = socket.accept()
                    executor.execute { handleClient(client) }
                } catch (_: IOException) {
                    if (socket.isClosed) break
                }
            }
        }, "folio-http-accept").apply {
            isDaemon = true
            start()
        }

        return boundPort
    }

    fun port(): Int = boundPort

    fun origin(): String = "http://$HOST:$boundPort"

    fun lendUri(uri: Uri): String {
        val token = UUID.randomUUID().toString()
        lentUris[token] = uri
        return "${origin()}/.open/$token"
    }

    private fun handleClient(socket: Socket) {
        socket.use { sock ->
            try {
                sock.soTimeout = 10_000
                val reader = BufferedReader(InputStreamReader(sock.getInputStream(), Charsets.US_ASCII))
                val out = sock.getOutputStream()

                val requestLine = reader.readLine() ?: return
                while (true) {
                    val header = reader.readLine() ?: break
                    if (header.isEmpty()) break
                }

                val parts = requestLine.split(' ')
                if (parts.size < 2) {
                    sendStatus(out, 400, "Bad Request")
                    return
                }
                val method = parts[0]
                val rawTarget = parts[1]
                if (method != "GET" && method != "HEAD") {
                    sendStatus(out, 405, "Method Not Allowed")
                    return
                }

                val pathOnly = rawTarget.substringBefore('?')
                val decodedPath = try {
                    URLDecoder.decode(pathOnly.replace("+", "%2B"), "UTF-8")
                } catch (_: Exception) {
                    sendStatus(out, 400, "Bad Request")
                    return
                }

                // Service worker is unnecessary inside the APK (files are already bundled locally).
                if (decodedPath == "/sw.js") {
                    sendStatus(out, 404, "Not Found")
                    return
                }

                if (decodedPath.startsWith("/.open/")) {
                    serveLentUri(decodedPath.removePrefix("/.open/"), method, out)
                    return
                }

                serveBundledAsset(decodedPath, method, out)
            } catch (_: Exception) {
                // Client disconnected or stream failed mid-response.
            }
        }
    }

    private fun serveLentUri(token: String, method: String, out: OutputStream) {
        val uri = if (method == "HEAD") lentUris[token] else lentUris.remove(token)
        if (uri == null) {
            sendStatus(out, 404, "Not Found")
            return
        }

        val resolver = appContext.contentResolver
        var contentLength: Long? = null
        try {
            resolver.query(uri, arrayOf(OpenableColumns.SIZE), null, null, null)?.use { cursor ->
                if (cursor.moveToFirst()) {
                    val idx = cursor.getColumnIndex(OpenableColumns.SIZE)
                    if (idx >= 0 && !cursor.isNull(idx)) {
                        val size = cursor.getLong(idx)
                        if (size >= 0L) contentLength = size
                    }
                }
            }
        } catch (_: Exception) {
            // Optional size header.
        }

        val stream = try {
            resolver.openInputStream(uri)
        } catch (_: Exception) {
            null
        }
        if (stream == null) {
            sendStatus(out, 404, "Not Found")
            return
        }

        stream.use { input ->
            val headers = buildString {
                append("HTTP/1.1 200 OK\r\n")
                append("Content-Type: application/octet-stream\r\n")
                if (contentLength != null) {
                    append("Content-Length: ").append(contentLength).append("\r\n")
                }
                append("Cache-Control: no-store\r\n")
                append("X-Content-Type-Options: nosniff\r\n")
                append("Connection: close\r\n")
                append("\r\n")
            }
            out.write(headers.toByteArray(Charsets.US_ASCII))
            if (method == "GET") {
                val buf = ByteArray(64 * 1024)
                while (true) {
                    val n = input.read(buf)
                    if (n <= 0) break
                    out.write(buf, 0, n)
                }
            }
            out.flush()
        }
    }

    private fun serveBundledAsset(decodedPath: String, method: String, out: OutputStream) {
        val normalized = decodedPath.trimStart('/').ifEmpty { "index.html" }
        val safePath = if (normalized.endsWith("/")) "${normalized}index.html" else normalized
        if (safePath.split('/').any { it == ".." || it == "." }) {
            sendStatus(out, 404, "Not Found")
            return
        }

        val bytes = try {
            appContext.assets.open("web/$safePath").use { it.readBytes() }
        } catch (_: IOException) {
            sendStatus(out, 404, "Not Found")
            return
        }

        val ext = safePath.substringAfterLast('.', "").lowercase()
        val contentType = MIME_TYPES[ext] ?: "application/octet-stream"
        val headers = buildString {
            append("HTTP/1.1 200 OK\r\n")
            append("Content-Type: ").append(contentType).append("\r\n")
            append("Content-Length: ").append(bytes.size).append("\r\n")
            append("Cache-Control: no-cache\r\n")
            append("X-Content-Type-Options: nosniff\r\n")
            append("Connection: close\r\n")
            append("\r\n")
        }
        out.write(headers.toByteArray(Charsets.US_ASCII))
        if (method == "GET") {
            out.write(bytes)
        }
        out.flush()
    }

    private fun sendStatus(out: OutputStream, code: Int, reason: String) {
        val body = reason.toByteArray(Charsets.UTF_8)
        val response = buildString {
            append("HTTP/1.1 ").append(code).append(' ').append(reason).append("\r\n")
            append("Content-Type: text/plain; charset=utf-8\r\n")
            append("Content-Length: ").append(body.size).append("\r\n")
            append("Connection: close\r\n")
            append("\r\n")
        }
        out.write(response.toByteArray(Charsets.US_ASCII))
        out.write(body)
        out.flush()
    }
}
