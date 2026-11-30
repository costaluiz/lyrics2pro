package com.costaluiz.lyrics2pro;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

// Planning Center (Services API) with a Personal Access Token — same behavior as the desktop apps.
// The token is kept only on this phone, in the app's private storage.
class Pco {
    static final String API = "https://api.planningcenteronline.com";

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("pco", Context.MODE_PRIVATE); }

    static String auth(Context c) throws Exception {
        String id = prefs(c).getString("id", ""), sec = prefs(c).getString("secret", "");
        if (id.isEmpty() || sec.isEmpty()) throw new Exception("token do Planning Center não configurado");
        return "Basic " + Base64.encodeToString((id + ":" + sec).getBytes(StandardCharsets.UTF_8), Base64.NO_WRAP);
    }

    static byte[] readAll(InputStream in, int max) throws Exception {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        byte[] buf = new byte[64 * 1024];
        int n;
        while ((n = in.read(buf)) > 0) { b.write(buf, 0, n); if (b.size() > max) break; }
        return b.toByteArray();
    }

    static String request(Context ctx, String method, String path, String body) throws Exception {
        if (!path.startsWith("/services/v2/")) throw new Exception("caminho não permitido");
        HttpURLConnection c;
        try {
            c = (HttpURLConnection) new URL(API + path).openConnection();
            c.setConnectTimeout(20000); c.setReadTimeout(90000);
            c.setRequestMethod(method);
            c.setRequestProperty("Authorization", auth(ctx));
            c.setRequestProperty("Accept", "application/json");
            if (body != null) {
                c.setDoOutput(true);
                c.setRequestProperty("Content-Type", "application/json");
                try (OutputStream o = c.getOutputStream()) { o.write(body.getBytes(StandardCharsets.UTF_8)); }
            }
            int code = c.getResponseCode();
            if (code == 401) throw new Exception("token inválido (401) — confira o Application ID e o Secret");
            if (code == 403) throw new Exception("sem permissão para isso no Planning Center (403)");
            InputStream in = code >= 300 ? c.getErrorStream() : c.getInputStream();
            String out = in == null ? "" : new String(readAll(in, 20 << 20), StandardCharsets.UTF_8);
            if (code >= 300) throw new Exception("Planning Center respondeu " + code + ": " + (out.length() > 200 ? out.substring(0, 200) : out));
            return out;
        } catch (java.io.IOException e) {
            throw new Exception("sem conexão com o Planning Center: " + e.getMessage());
        }
    }

    static boolean digits(String s) { return s != null && !s.isEmpty() && s.matches("\\d+"); }

    static String download(Context ctx, String id) throws Exception {
        if (!digits(id)) throw new Exception("id de arquivo inválido");
        JSONObject r = new JSONObject(request(ctx, "POST", "/services/v2/attachments/" + id + "/open", "{\"data\":{\"type\":\"AttachmentActivity\",\"attributes\":{}}}"));
        String u = r.getJSONObject("data").getJSONObject("attributes").optString("attachment_url", "");
        if (!u.startsWith("https://")) throw new Exception("o Planning Center não devolveu o link do arquivo");
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
        c.setConnectTimeout(20000); c.setReadTimeout(90000);
        if (c.getResponseCode() >= 300) throw new Exception("download do arquivo falhou (" + c.getResponseCode() + ")");
        return Base64.encodeToString(readAll(c.getInputStream(), 60 << 20), Base64.NO_WRAP);
    }

    static String upload(Context ctx, String arg) throws Exception {
        JSONObject a = new JSONObject(arg);
        String song = a.optString("song", a.optString("Song")), arr = a.optString("arr", a.optString("Arr"));
        String name = a.optString("filename", a.optString("Filename")), data = a.optString("data", a.optString("Data"));
        if (!digits(song) || !digits(arr)) throw new Exception("música ou arranjo não informado");
        byte[] bytes = Base64.decode(data, Base64.DEFAULT);
        // 1) upload the file
        String bnd = "----lyrics2pro" + System.currentTimeMillis();
        HttpURLConnection c = (HttpURLConnection) new URL("https://upload.planningcenteronline.com/v2/files").openConnection();
        c.setConnectTimeout(20000); c.setReadTimeout(90000);
        c.setRequestMethod("POST");
        c.setDoOutput(true);
        c.setRequestProperty("Authorization", auth(ctx));
        c.setRequestProperty("Content-Type", "multipart/form-data; boundary=" + bnd);
        try (OutputStream o = c.getOutputStream()) {
            String safe = name.replace("\"", "'");
            o.write(("--" + bnd + "\r\nContent-Disposition: form-data; name=\"file\"; filename=\"" + safe + "\"\r\nContent-Type: application/octet-stream\r\n\r\n").getBytes(StandardCharsets.UTF_8));
            o.write(bytes);
            o.write(("\r\n--" + bnd + "--\r\n").getBytes(StandardCharsets.UTF_8));
        }
        int code = c.getResponseCode();
        InputStream in = code >= 300 ? c.getErrorStream() : c.getInputStream();
        String body = in == null ? "" : new String(readAll(in, 1 << 20), StandardCharsets.UTF_8);
        if (code >= 300) throw new Exception("upload recusado (" + code + "): " + (body.length() > 200 ? body.substring(0, 200) : body));
        JSONObject up = new JSONObject(body);
        String fileId = "";
        Object d = up.opt("data");
        if (d instanceof JSONArray && ((JSONArray) d).length() > 0) fileId = ((JSONArray) d).getJSONObject(0).optString("id");
        else if (d instanceof JSONObject) fileId = ((JSONObject) d).optString("id");
        if (fileId.isEmpty()) throw new Exception("o Planning Center não devolveu o id do arquivo enviado");
        // 2) attach it to the arrangement
        JSONObject payload = new JSONObject().put("data", new JSONObject().put("type", "Attachment")
                .put("attributes", new JSONObject().put("file_upload_identifier", fileId).put("filename", name)));
        JSONObject att = new JSONObject(request(ctx, "POST", "/services/v2/songs/" + song + "/arrangements/" + arr + "/attachments", payload.toString()));
        return att.getJSONObject("data").optString("id");
    }

    static String call(Context ctx, String kind, String arg) throws Exception {
        switch (kind) {
            case "hascreds": {
                SharedPreferences p = prefs(ctx);
                return !p.getString("id", "").isEmpty() && !p.getString("secret", "").isEmpty() ? "1" : "0";
            }
            case "setcreds": {
                JSONObject j = new JSONObject(arg);
                String id = j.optString("id").trim(), sec = j.optString("secret").trim();
                SharedPreferences p = prefs(ctx);
                String oid = p.getString("id", ""), osec = p.getString("secret", "");
                p.edit().putString("id", id).putString("secret", sec).commit();
                try { request(ctx, "GET", "/services/v2/service_types?per_page=1", null); }
                catch (Exception e) { p.edit().putString("id", oid).putString("secret", osec).commit(); throw e; }
                return "ok";
            }
            case "clearcreds":
                prefs(ctx).edit().clear().commit();
                return "ok";
            case "get":
                return request(ctx, "GET", arg, null);
            case "file":
                return download(ctx, arg);
            case "upload":
                return upload(ctx, arg);
        }
        throw new Exception("pedido desconhecido");
    }
}
