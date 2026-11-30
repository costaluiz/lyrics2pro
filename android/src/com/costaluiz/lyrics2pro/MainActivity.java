package com.costaluiz.lyrics2pro;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.graphics.Insets;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

// lyrics2pro for Android: a thin shell around the web app (GitHub Pages) that adds what a
// browser can't do: Planning Center, saving straight to Downloads, sharing, receiving files
// from other apps, picking many photos at once, and updates from GitHub.
public class MainActivity extends Activity {
    static final String VERSION = "1.0.1";
    static final String BASE = "https://costaluiz.github.io/lyrics2pro/";
    static final String RAW = "https://raw.githubusercontent.com/costaluiz/lyrics2pro/main/";
    static final int PICK = 1;

    WebView web;
    ValueCallback<Uri[]> fileCb;
    boolean pageReady = false, usedFallback = false;
    String pendingShare = null;
    final Map<String, Uri> saved = new HashMap<>();
    final Map<String, File> shareFiles = new HashMap<>();

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        // if the app crashed last time, show why (so it can be reported) and keep a log
        final File crash = new File(getFilesDir(), "crash.txt");
        final Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((t, e) -> {
            try (java.io.PrintWriter w = new java.io.PrintWriter(crash)) { e.printStackTrace(w); } catch (Exception x) { }
            if (prev != null) prev.uncaughtException(t, e);
        });
        if (crash.exists()) {
            try {
                String txt = new String(readAll(new FileInputStream(crash)), StandardCharsets.UTF_8);
                crash.delete();
                new android.app.AlertDialog.Builder(this).setTitle("lyrics2pro fechou da última vez")
                        .setMessage(txt.length() > 1500 ? txt.substring(0, 1500) : txt).setPositiveButton("OK", null).show();
            } catch (Exception x) { }
        }
        web = new WebView(this);
        web.setBackgroundColor(0xFF0E0F13);
        setContentView(web);
        // Android 15+ draws behind the status/navigation bars: keep the page clear of them
        web.setOnApplyWindowInsetsListener((v, ins) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                Insets i = ins.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime() | WindowInsets.Type.displayCutout());
                v.setPadding(i.left, i.top, i.right, i.bottom);
            }
            return WindowInsets.CONSUMED;
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setCacheMode(online() ? WebSettings.LOAD_DEFAULT : WebSettings.LOAD_CACHE_ELSE_NETWORK);
        web.addJavascriptInterface(new Bridge(), "AndroidBridge");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (u.toString().startsWith(BASE)) return false;
                // other links (Planning Center, GitHub…) open in the browser
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { }
                return true;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (u.startsWith(BASE + "__share/")) {
                    String key = r.getUrl().getLastPathSegment();
                    File f = shareFiles.get(key);
                    if (f == null) return null;
                    try {
                        Map<String, String> h = new HashMap<>();
                        h.put("Cache-Control", "no-store");
                        return new WebResourceResponse("application/octet-stream", null, 200, "OK", h, new FileInputStream(f));
                    } catch (Exception e) { return null; }
                }
                return null;
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                pageReady = true;
                if (pendingShare != null) { String js = pendingShare; pendingShare = null; sendShare(js); }
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame() && !usedFallback) loadBundled();
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                Intent i = p.createIntent();
                if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try { startActivityForResult(i, PICK); } catch (ActivityNotFoundException e) { fileCb = null; return false; }
                return true;
            }
        });

        if (b != null) web.restoreState(b);
        else if (online()) web.loadUrl(BASE);
        else loadBundled();
        handleIntent(getIntent());
    }

    // offline (or GitHub Pages not reachable): the copy of the page inside the APK, same origin
    void loadBundled() {
        usedFallback = true;
        try (InputStream in = getAssets().open("index.html")) {
            web.loadDataWithBaseURL(BASE, new String(readAll(in), StandardCharsets.UTF_8), "text/html", "utf-8", null);
        } catch (Exception e) { toast("Sem internet"); }
    }

    boolean online() {
        try {
            ConnectivityManager cm = getSystemService(ConnectivityManager.class);
            if (cm == null || cm.getActiveNetwork() == null) return false;
            NetworkCapabilities c = cm.getNetworkCapabilities(cm.getActiveNetwork());
            return c != null && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        } catch (Exception e) { return true; }
    }

    @Override
    protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

    @Override
    protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); handleIntent(i); }

    @Override
    public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req != PICK || fileCb == null) { super.onActivityResult(req, res, data); return; }
        Uri[] out = null;
        if (res == RESULT_OK && data != null) {
            ClipData cd = data.getClipData();
            if (cd != null) {
                out = new Uri[cd.getItemCount()];
                for (int k = 0; k < out.length; k++) out[k] = cd.getItemAt(k).getUri();
            } else if (data.getData() != null) out = new Uri[]{data.getData()};
        }
        fileCb.onReceiveValue(out);
        fileCb = null;
    }

    // ---------- files shared to lyrics2pro from other apps ----------
    void handleIntent(Intent i) {
        if (i == null) return;
        List<Uri> uris = new ArrayList<>();
        String a = i.getAction();
        if (Intent.ACTION_SEND.equals(a)) {
            Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM);
            if (u != null) uris.add(u);
        } else if (Intent.ACTION_SEND_MULTIPLE.equals(a)) {
            ArrayList<Uri> l = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
            if (l != null) uris.addAll(l);
        } else if (Intent.ACTION_VIEW.equals(a) && i.getData() != null) uris.add(i.getData());
        if (uris.isEmpty()) return;
        i.setAction(Intent.ACTION_MAIN); // handle once
        new Thread(() -> {
            try {
                File dir = new File(getCacheDir(), "share");
                dir.mkdirs();
                JSONArray list = new JSONArray();
                long t = System.currentTimeMillis();
                for (int k = 0; k < uris.size(); k++) {
                    Uri u = uris.get(k);
                    String name = displayName(u), type = getContentResolver().getType(u);
                    File f = new File(dir, "f" + t + "_" + k);
                    try (InputStream in = getContentResolver().openInputStream(u); OutputStream out = new FileOutputStream(f)) {
                        copy(in, out);
                    }
                    String key = t + "_" + k;
                    shareFiles.put(key, f);
                    list.put(new JSONObject().put("url", BASE + "__share/" + key).put("name", name).put("type", type == null ? "" : type));
                }
                String js = "window.__androidShare && window.__androidShare(" + list + ")";
                runOnUiThread(() -> { if (pageReady) sendShare(js); else pendingShare = js; });
            } catch (Exception e) { runOnUiThread(() -> toast("Não consegui abrir o arquivo")); }
        }).start();
    }

    void sendShare(String js) { web.postDelayed(() -> web.evaluateJavascript(js, null), 600); }

    String displayName(Uri u) {
        try (Cursor c = getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) { String n = c.getString(0); if (n != null) return n; }
        } catch (Exception e) { }
        String n = u.getLastPathSegment();
        return n == null ? "arquivo" : n;
    }

    // ---------- helpers ----------
    static byte[] readAll(InputStream in) throws Exception {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        copy(in, b);
        return b.toByteArray();
    }

    static void copy(InputStream in, OutputStream out) throws Exception {
        byte[] buf = new byte[64 * 1024];
        int n;
        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
    }

    void toast(String m) { runOnUiThread(() -> Toast.makeText(this, m, Toast.LENGTH_LONG).show()); }

    void done(String cb, int id, String res, String err) {
        String js = "window." + cb + " && window." + cb + "(" + id + "," + JSONObject.quote(res == null ? "" : res) + "," + JSONObject.quote(err == null ? "" : err) + ")";
        runOnUiThread(() -> web.evaluateJavascript(js, null));
    }

    static String mimeFor(String name) {
        String n = name.toLowerCase();
        if (n.endsWith(".txt")) return "text/plain";
        if (n.endsWith(".xml")) return "text/xml";
        if (n.endsWith(".pdf")) return "application/pdf";
        return "application/octet-stream";
    }

    // ---------- functions the page calls (same names as the Mac / Windows apps) ----------
    class Bridge {
        @JavascriptInterface
        public String getFolder() { return "Download/lyrics2pro"; }

        @JavascriptInterface
        public String saveFile(String name, String b64) {
            try {
                byte[] data = Base64.decode(b64, Base64.DEFAULT);
                name = name.replaceAll("[\\\\/:*?\"<>|]", "_");
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mimeFor(name));
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/lyrics2pro");
                v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                ContentResolver cr = getContentResolver();
                Uri u = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (u == null) throw new Exception("não consegui criar o arquivo");
                try (OutputStream out = cr.openOutputStream(u)) { out.write(data); }
                v.clear();
                v.put(MediaStore.MediaColumns.IS_PENDING, 0);
                cr.update(u, v, null, null);
                String real = name;
                try (Cursor c = cr.query(u, new String[]{MediaStore.MediaColumns.DISPLAY_NAME}, null, null, null)) {
                    if (c != null && c.moveToFirst()) real = c.getString(0);
                }
                String path = "Download/lyrics2pro/" + real;
                saved.put(path, u);
                return new JSONObject().put("res", path).toString();
            } catch (Exception e) {
                try { return new JSONObject().put("err", String.valueOf(e.getMessage())).toString(); } catch (Exception x) { return "{\"err\":\"erro\"}"; }
            }
        }

        // "Abrir pasta" on the desktop = share sheet on the phone
        @JavascriptInterface
        public void share(String path) {
            Uri u = saved.get(path);
            if (u == null) return;
            Intent s = new Intent(Intent.ACTION_SEND);
            s.setType(mimeFor(path));
            s.putExtra(Intent.EXTRA_STREAM, u);
            s.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            runOnUiThread(() -> startActivity(Intent.createChooser(s, path.substring(path.lastIndexOf('/') + 1))));
        }

        @JavascriptInterface
        public void pcoStart(int id, String kind, String arg) {
            new Thread(() -> {
                try { done("__pcoDone", id, Pco.call(MainActivity.this, kind, arg), null); }
                catch (Exception e) { done("__pcoDone", id, null, String.valueOf(e.getMessage())); }
            }).start();
        }

        @JavascriptInterface
        public void updStart(int id, String kind) {
            new Thread(() -> {
                try { done("__updDone", id, "install".equals(kind) ? installUpdate() : checkUpdate().toString(), null); }
                catch (Exception e) { done("__updDone", id, null, String.valueOf(e.getMessage())); }
            }).start();
        }
    }

    // ---------- updates: latest.json in the GitHub repo ("android-version", "android") ----------
    JSONObject checkUpdate() throws Exception {
        JSONObject info = new JSONObject().put("current", VERSION).put("newer", false);
        HttpURLConnection c = (HttpURLConnection) new URL(RAW + "latest.json?t=" + System.currentTimeMillis()).openConnection();
        c.setConnectTimeout(15000); c.setReadTimeout(20000);
        c.setRequestProperty("Cache-Control", "no-cache");
        if (c.getResponseCode() != 200) return info;
        JSONObject m = new JSONObject(new String(readAll(c.getInputStream()), StandardCharsets.UTF_8));
        String latest = m.optString("android-version", ""), path = m.optString("android", "");
        info.put("latest", latest).put("url", path.startsWith("https://") ? path : RAW + path);
        info.put("newer", !latest.isEmpty() && !path.isEmpty() && newer(latest, VERSION));
        return info;
    }

    static boolean newer(String a, String b) {
        String[] x = a.replace("v", "").split("\\."), y = b.replace("v", "").split("\\.");
        for (int i = 0; i < Math.max(x.length, y.length); i++) {
            int p = i < x.length ? num(x[i]) : 0, q = i < y.length ? num(y[i]) : 0;
            if (p != q) return p > q;
        }
        return false;
    }

    static int num(String s) { try { return Integer.parseInt(s.replaceAll("\\D", "")); } catch (Exception e) { return 0; } }

    String installUpdate() throws Exception {
        if (!getPackageManager().canRequestPackageInstalls()) {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
                } catch (Exception e) { }
            });
            throw new Exception("ative \"Permitir desta fonte\" para o lyrics2pro e toque de novo");
        }
        JSONObject info = checkUpdate();
        if (!info.optBoolean("newer")) throw new Exception("nenhuma versão nova");
        File dir = new File(getCacheDir(), "out");
        dir.mkdirs();
        File apk = new File(dir, "lyrics2pro-update.apk");
        HttpURLConnection c = (HttpURLConnection) new URL(info.getString("url")).openConnection();
        c.setConnectTimeout(15000); c.setReadTimeout(120000);
        if (c.getResponseCode() != 200) throw new Exception("download respondeu " + c.getResponseCode());
        try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(apk)) { copy(in, out); }
        if (apk.length() < 100000) throw new Exception("arquivo de atualização incompleto");
        Intent i = new Intent(Intent.ACTION_VIEW);
        i.setDataAndType(FilesProvider.uriFor(apk), "application/vnd.android.package-archive");
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        runOnUiThread(() -> startActivity(i));
        return "ok";
    }
}
