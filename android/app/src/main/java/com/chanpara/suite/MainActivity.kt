package com.chanpara.suite

import android.Manifest
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.MediaStore
import android.util.Base64
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.core.content.FileProvider
import androidx.webkit.WebViewAssetLoader
import java.io.File
import java.io.IOException

/**
 * Chanpara for Android. The app's page (assets/app/index.html) is shown at
 * https://appassets.androidplatform.net/assets/app/index.html, so it has a proper web address (saved data, online database, PDF).
 * This activity adds what a phone needs: camera and gallery, saving files to Downloads, sharing PDFs to WhatsApp, printing,
 * WhatsApp / phone / SMS links, the back button, location for check-ins, and installing a newer version from Settings.
 */
class MainActivity : Activity() {
    private companion object {
        const val HOST = "appassets.androidplatform.net"
        const val START = "https://$HOST/assets/app/index.html"
        const val UPDATED = "https://$HOST/update/index.html" // a newer version installed from Settings → Software update
        const val FILE_REQUEST = 7
        const val LOCATION_REQUEST = 8
    }

    private lateinit var web: WebView
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var cameraUri: Uri? = null
    private var geoCallback: GeolocationPermissions.Callback? = null
    private var geoOrigin: String? = null

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        web = WebView(this)
        setContentView(web)

        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .addPathHandler("/update/", WebViewAssetLoader.InternalStoragePathHandler(this, updateDir()))
            .build()

        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            @Suppress("DEPRECATION") databaseEnabled = true
            setGeolocationEnabled(true)
            allowFileAccess = false
            allowContentAccess = true
            textZoom = 100
            setSupportMultipleWindows(false)
        }

        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                loader.shouldInterceptRequest(request.url)

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (request.url.host == HOST) return false
                openExternal(request.url.toString())
                return true
            }
        }

        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean =
                chooseFile(callback, params)

            // check-ins note where the phone is: ask Android once, then let the page read it
            override fun onGeolocationPermissionsShowPrompt(origin: String, callback: GeolocationPermissions.Callback) {
                if (Build.VERSION.SDK_INT < 23 || checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                    callback.invoke(origin, true, false)
                } else {
                    geoOrigin = origin
                    geoCallback = callback
                    requestPermissions(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION), LOCATION_REQUEST)
                }
            }
        }

        web.addJavascriptInterface(Bridge(), "AndroidBridge")

        if (state != null) web.restoreState(state) else web.loadUrl(startUrl())
    }

    override fun onSaveInstanceState(out: Bundle) {
        super.onSaveInstanceState(out)
        web.saveState(out)
    }

    override fun onRequestPermissionsResult(code: Int, perms: Array<String>, results: IntArray) {
        super.onRequestPermissionsResult(code, perms, results)
        if (code == LOCATION_REQUEST) {
            geoCallback?.invoke(geoOrigin, results.firstOrNull() == PackageManager.PERMISSION_GRANTED, false)
            geoCallback = null
        }
    }

    /* ---------- the phone's back button: close a window or go back a page first ---------- */
    @Deprecated("Still the simplest way to catch Back on every Android version this app supports")
    override fun onBackPressed() {
        web.evaluateJavascript("(window.appBack && window.appBack()) ? 1 : 0") { v ->
            @Suppress("DEPRECATION") if (v != "1") super.onBackPressed()
        }
    }

    /* ---------- software updates: a newer version downloaded inside the app wins over the one that came with the APK ---------- */
    private fun updateDir(): File = File(filesDir, "update").apply { mkdirs() }

    private fun prefs() = getSharedPreferences("chanpara", MODE_PRIVATE)

    private fun bundledBuild(): Int = try {
        assets.open("app/build.txt").bufferedReader().use { it.readText().trim().toInt() }
    } catch (e: Exception) { 0 }

    /* auto rollback: a new version counts its starts ("updateTrial") until the page says it opened fine (-1).
       Two starts without that and it is put aside, so the app goes back to the version it came with. */
    private fun startUrl(): String {
        val p = prefs()
        val installed = p.getInt("updateBuild", 0)
        val have = File(updateDir(), "index.html").exists()
        if (!have || installed <= bundledBuild()) return START
        val trial = p.getInt("updateTrial", -1)
        if (trial < 0) return UPDATED
        if (trial < 2) { p.edit().putInt("updateTrial", trial + 1).apply(); return UPDATED }
        p.edit().putInt("rolledBack", installed).putInt("updateBuild", 0).putInt("updateTrial", -1).apply()
        return START
    }

    /* ---------- photos: camera or gallery ---------- */
    private fun chooseFile(callback: ValueCallback<Array<Uri>>, params: WebChromeClient.FileChooserParams): Boolean {
        fileCallback?.onReceiveValue(null)
        fileCallback = callback
        val pick = params.createIntent().addCategory(Intent.CATEGORY_OPENABLE)
        if (params.mode == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE) pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
        val chooser = Intent.createChooser(pick, getString(R.string.choose_photo))
        cameraUri = try {
            val photo = File(File(cacheDir, "camera").apply { mkdirs() }, "photo-${System.currentTimeMillis()}.jpg")
            val uri = FileProvider.getUriForFile(this, "$packageName.files", photo)
            val camera = Intent(MediaStore.ACTION_IMAGE_CAPTURE)
                .putExtra(MediaStore.EXTRA_OUTPUT, uri)
                .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
            chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, arrayOf(camera))
            uri
        } catch (e: Exception) { null }
        return try {
            @Suppress("DEPRECATION") startActivityForResult(chooser, FILE_REQUEST)
            true
        } catch (e: ActivityNotFoundException) {
            fileCallback = null
            false
        }
    }

    @Deprecated("Matches startActivityForResult above")
    override fun onActivityResult(request: Int, result: Int, data: Intent?) {
        @Suppress("DEPRECATION") super.onActivityResult(request, result, data)
        val cb = fileCallback ?: return
        if (request != FILE_REQUEST) return
        val picked: Array<Uri>? = when {
            result != RESULT_OK -> null
            data?.clipData != null -> data.clipData!!.let { c -> Array(c.itemCount) { c.getItemAt(it).uri } }
            data?.data != null -> arrayOf(data.data!!)
            cameraUri != null -> arrayOf(cameraUri!!)
            else -> null
        }
        cb.onReceiveValue(picked)
        fileCallback = null
    }

    /* ---------- links that leave the app: WhatsApp, phone calls, SMS, Facebook, websites ---------- */
    private fun openExternal(url: String) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (e: ActivityNotFoundException) {
            Toast.makeText(this, R.string.no_app, Toast.LENGTH_SHORT).show()
        }
    }

    private fun safeName(name: String?): String =
        (name ?: "file").replace(Regex("[\\\\/:*?\"<>|]"), "_").trim().ifEmpty { "file" }

    private fun writeShared(name: String, bytes: ByteArray): File =
        File(File(cacheDir, "share").apply { mkdirs() }, safeName(name)).apply { writeBytes(bytes) }

    /** Called from the web app (see the "inside the Android, Mac or Linux app" part of the app). Runs on a background thread. */
    private inner class Bridge {
        @JavascriptInterface fun appBuild(): Int = bundledBuild()

        /** The page opened fine: keep this version. Returns the build that had to be put aside earlier, or 0. */
        @JavascriptInterface fun updateOk(): Int {
            val p = prefs(); val rolled = p.getInt("rolledBack", 0)
            p.edit().putInt("updateTrial", -1).remove("rolledBack").apply()
            return rolled
        }

        @JavascriptInterface fun installUpdate(html: String, build: Int): Boolean = try {
            val dir = updateDir()
            val tmp = File(dir, "index.html.part")
            val dest = File(dir, "index.html")
            tmp.writeText(html, Charsets.UTF_8)
            if (dest.exists()) dest.delete()
            if (!tmp.renameTo(dest)) throw IOException("rename failed")
            prefs().edit().putInt("updateBuild", build).putInt("updateTrial", 0).apply()
            runOnUiThread {
                Toast.makeText(this@MainActivity, "Chanpara updated", Toast.LENGTH_SHORT).show()
                web.clearCache(false)
                web.loadUrl(startUrl())
            }
            true
        } catch (e: IOException) { false }

        @JavascriptInterface fun saveFile(name: String, mime: String, base64: String): Boolean = try {
            val bytes = Base64.decode(base64, Base64.DEFAULT)
            val file = safeName(name)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val v = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, file)
                    put(MediaStore.Downloads.MIME_TYPE, mime)
                    put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Chanpara")
                }
                val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v) ?: throw IOException("no uri")
                contentResolver.openOutputStream(uri)?.use { it.write(bytes) } ?: throw IOException("no stream")
            } else {
                File(File(getExternalFilesDir(null), "Download").apply { mkdirs() }, file).writeBytes(bytes)
            }
            true
        } catch (e: Exception) { false }

        @JavascriptInterface fun shareFile(name: String, mime: String, base64: String, text: String?) {
            try {
                val f = writeShared(name, Base64.decode(base64, Base64.DEFAULT))
                val uri = FileProvider.getUriForFile(this@MainActivity, "$packageName.files", f)
                val send = Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                if (!text.isNullOrEmpty()) send.putExtra(Intent.EXTRA_TEXT, text)
                runOnUiThread { startActivity(Intent.createChooser(send, getString(R.string.share))) }
            } catch (e: Exception) {
                runOnUiThread { Toast.makeText(this@MainActivity, R.string.no_app, Toast.LENGTH_SHORT).show() }
            }
        }

        @JavascriptInterface fun shareText(text: String) {
            val send = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text)
            runOnUiThread { startActivity(Intent.createChooser(send, getString(R.string.share))) }
        }

        @JavascriptInterface fun openUrl(url: String) { runOnUiThread { openExternal(url) } }

        @JavascriptInterface fun copy(text: String) {
            (getSystemService(CLIPBOARD_SERVICE) as? ClipboardManager)?.setPrimaryClip(ClipData.newPlainText("Chanpara", text))
        }

        @JavascriptInterface fun print(title: String) {
            runOnUiThread {
                val pm = getSystemService(PRINT_SERVICE) as? PrintManager ?: return@runOnUiThread
                pm.print(title, web.createPrintDocumentAdapter(title), PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build())
            }
        }
    }
}
