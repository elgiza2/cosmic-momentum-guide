package si.ceyo.app.assistant;

import android.content.Context;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;

/**
 * The phone app's own signed-in session for the standalone voice assistant and home-screen tools.
 * It is issued once by the authenticated server for the signed-in user and refreshed natively, so it
 * keeps working for days without opening the app and never rotates the WebView's own session.
 * Stored encrypted with a non-exportable Android Keystore key. No provider keys.
 */
public final class CeyoVoiceSession {
    private static final String ALIAS = "ceyo-voice-session-v1";
    private static volatile boolean minting;
    private CeyoVoiceSession() {}

    private static SecretKey key() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore"); store.load(null);
        if (store.containsAlias(ALIAS)) return (SecretKey) store.getKey(ALIAS, null);
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return generator.generateKey();
    }

    private static synchronized JSONObject load(Context c) {
        try {
            String data = Routines.prefs(c).getString("voice_session", ""); if (data.isEmpty()) return new JSONObject();
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, Base64.decode(Routines.prefs(c).getString("voice_iv", ""), Base64.NO_WRAP)));
            return new JSONObject(new String(cipher.doFinal(Base64.decode(data, Base64.NO_WRAP)), StandardCharsets.UTF_8));
        } catch (Exception e) { return new JSONObject(); }
    }

    private static synchronized void store(Context c, JSONObject payload) {
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding"); cipher.init(Cipher.ENCRYPT_MODE, key());
            Routines.prefs(c).edit().putString("voice_session", Base64.encodeToString(cipher.doFinal(payload.toString().getBytes(StandardCharsets.UTF_8)), Base64.NO_WRAP))
                .putString("voice_iv", Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP)).remove("voice_key").commit();
        } catch (Exception e) { clear(c); }
    }

    static String subject(String jwt) {
        try {
            String[] parts = jwt.split("\\.");
            if (parts.length < 2) return "";
            return new JSONObject(new String(Base64.decode(parts[1], Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING), StandardCharsets.UTF_8)).optString("sub");
        } catch (Exception e) { return ""; }
    }

    private static long now() { return System.currentTimeMillis() / 1000; }

    /** Web sign-in state: a signed-in user gets (or keeps) a phone session; sign-out or another account clears it. */
    public static void save(Context c, String token, long expires) {
        if (token == null || token.isEmpty()) { clear(c); return; }
        String user = subject(token);
        JSONObject s = load(c);
        if (!user.isEmpty() && !user.equals(s.optString("user"))) s = new JSONObject();
        try {
            if (expires > now() + 60 && s.optLong("expires") < expires) s.put("token", token).put("expires", expires);
            s.put("user", user);
        } catch (Exception ignored) { }
        store(c, s);
        if (s.optString("refresh").isEmpty()) mint(c.getApplicationContext(), token);
    }

    /** Asks the authenticated server for this user's own phone session (background thread). */
    private static void mint(Context c, String bearer) {
        if (minting) return; minting = true;
        new Thread(() -> {
            try {
                JSONObject r = post("https://" + MegsyBridge.TRUSTED_HOST + "/api/device-session", "Bearer " + bearer, null, "{}");
                if (r == null || r.optString("refreshToken").isEmpty()) return;
                JSONObject s = load(c);
                if (!r.optString("userId").equals(s.optString("user"))) return;
                s.put("token", r.optString("accessToken")).put("expires", r.optLong("expiresAt")).put("refresh", r.optString("refreshToken"))
                    .put("url", r.optString("supabaseUrl")).put("key", r.optString("publishableKey"));
                store(c, s);
            } catch (Exception ignored) {
            } finally { minting = false; }
        }, "ceyo-device-session").start();
    }

    /** True when a voice call or tool can run without opening the app. Safe on the main thread. */
    public static boolean hasSession(Context c) {
        JSONObject s = load(c);
        return !s.optString("refresh").isEmpty() || (!s.optString("token").isEmpty() && s.optLong("expires") > now() + 30);
    }

    /** A valid bearer for the Ceyo server, refreshing the phone session if needed. Background threads only. */
    public static synchronized String token(Context c) {
        JSONObject s = load(c);
        if (!s.optString("token").isEmpty() && s.optLong("expires") > now() + 60) return s.optString("token");
        String refresh = s.optString("refresh"), url = s.optString("url"), apiKey = s.optString("key");
        if (refresh.isEmpty() || !url.startsWith("https://")) return "";
        try {
            JSONObject body = new JSONObject().put("refresh_token", refresh);
            JSONObject r = post(url + "/auth/v1/token?grant_type=refresh_token", null, apiKey, body.toString());
            if (r == null) return "";
            if (r.optString("access_token").isEmpty() || r.optString("refresh_token").isEmpty()) {
                if (r.has("__status") && r.optInt("__status") >= 400 && r.optInt("__status") < 500) clear(c);
                return "";
            }
            long expiresAt = r.optLong("expires_at", now() + r.optLong("expires_in", 3000));
            s.put("token", r.optString("access_token")).put("expires", expiresAt).put("refresh", r.optString("refresh_token"));
            store(c, s);
            return r.optString("access_token");
        } catch (Exception e) { return ""; }
    }

    /** Called when the server rejects the current bearer: drop it so the next call refreshes. */
    public static synchronized void expireAccess(Context c) {
        JSONObject s = load(c); s.remove("token"); s.remove("expires");
        if (s.optString("refresh").isEmpty()) clear(c); else store(c, s);
    }

    private static JSONObject post(String address, String bearer, String apiKey, String json) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(address).openConnection();
        h.setRequestMethod("POST"); h.setConnectTimeout(10000); h.setReadTimeout(20000); h.setDoOutput(true);
        h.setRequestProperty("Content-Type", "application/json");
        if (bearer != null) h.setRequestProperty("Authorization", bearer);
        if (apiKey != null && !apiKey.isEmpty()) h.setRequestProperty("apikey", apiKey);
        try (OutputStream o = h.getOutputStream()) { o.write(json.getBytes(StandardCharsets.UTF_8)); }
        int code = h.getResponseCode();
        InputStream in = code < 400 ? h.getInputStream() : h.getErrorStream();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        if (in != null) try (InputStream stream = in) { byte[] b = new byte[4096]; int n; while ((n = stream.read(b)) != -1 && out.size() < 65536) out.write(b, 0, n); }
        JSONObject r; try { r = new JSONObject(out.toString("UTF-8")); } catch (Exception e) { r = new JSONObject(); }
        r.put("__status", code);
        return code < 400 ? r : (address.contains("/auth/v1/token") ? r : null);
    }

    public static void clear(Context c) { Routines.prefs(c).edit().remove("voice_session").remove("voice_iv").remove("voice_key").commit(); }
}
