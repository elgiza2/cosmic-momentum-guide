package si.ceyo.app.assistant;

import android.app.Activity;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import java.lang.ref.WeakReference;
import org.json.JSONObject;
import si.ceyo.app.R;

/** `window.MegsyAndroid` — only answers pages from the trusted Ceyo origin. See docs/android-bridge.md. */
public class MegsyBridge {
    public static final String TRUSTED_HOST = si.ceyo.app.BuildConfig.WEB_HOST;
    private static WeakReference<WebView> current = new WeakReference<>(null);
    private final Activity activity;
    private final WebView web;
    private volatile String currentUrl;

    public MegsyBridge(Activity activity, WebView web) { this.activity = activity; this.web = web; current = new WeakReference<>(web); currentUrl = web.getUrl(); }
    /** Called on the UI thread by Capacitor's existing navigation client. */
    public void pageChanged(String url) { currentUrl = url; }

    public static boolean trustedUrl(String url) {
        if (url == null) return false;
        Uri u = Uri.parse(url);
        return "https".equals(u.getScheme()) && TRUSTED_HOST.equals(u.getHost());
    }

    private boolean trusted() {
        return trustedUrl(currentUrl);
    }

    private Context ctx() { return activity.getApplicationContext(); }
    private static JSONObject parse(String json) { try { return new JSONObject(json); } catch (Exception e) { return new JSONObject(); } }

    public static void dispatchCallAction(String id, String action) {
        WebView w = current.get();
        if (w == null) return;
        String safeId = id.replaceAll("[^A-Za-z0-9_\\-]", "");
        w.post(() -> w.evaluateJavascript("window.megsyNativeCallAction&&window.megsyNativeCallAction('" + safeId + "','" + action + "')", null));
    }

    @JavascriptInterface public void scheduleAlarm(String json) { if (!trusted()) return; JSONObject o = parse(json);
        CeyoAlarmReceiver.schedule(ctx(), CeyoAlarmReceiver.KIND_ALARM, o.optString("id"), o.optString("title"), "", o.optString("path", "/"), o.optLong("at")); }
    @JavascriptInterface public void scheduleReminder(String json) { if (!trusted()) return; JSONObject o = parse(json);
        CeyoAlarmReceiver.schedule(ctx(), CeyoAlarmReceiver.KIND_REMINDER, o.optString("id"), o.optString("title"), "", o.optString("path", "/"), o.optLong("at")); }
    @JavascriptInterface public void cancel(String id) { if (!trusted()) return;
        CeyoAlarmReceiver.cancel(ctx(), CeyoAlarmReceiver.KIND_ALARM, id); CeyoAlarmReceiver.cancel(ctx(), CeyoAlarmReceiver.KIND_REMINDER, id); }
    @JavascriptInterface public void requestPushToken() { if (!trusted()) return;
        try {
            if (com.google.firebase.FirebaseApp.getApps(ctx()).isEmpty() && com.google.firebase.FirebaseApp.initializeApp(ctx()) == null) return;
            com.google.firebase.messaging.FirebaseMessaging.getInstance().getToken().addOnSuccessListener(MegsyBridge::dispatchPushToken);
        } catch (Throwable ignored) { /* push not configured in this build */ } }

    /** The web app painted its first screen: let the native ghost splash go. */
    @JavascriptInterface public void appReady() { if (trusted()) si.ceyo.app.MainActivity.markWebReady(); }
    @JavascriptInterface public boolean hasVoiceKey() { return trusted() && !CeyoLiveCall.key(ctx()).isEmpty(); }
    @JavascriptInterface public void setVoiceKey(String key) { if (trusted()) CeyoLiveCall.saveKey(ctx(), key); }
    @JavascriptInterface public void syncVoiceSession(String json) {
        if (!trusted()) return; JSONObject o = parse(json);
        CeyoVoiceSession.save(ctx(), o.optString("token"), o.optLong("expires"));
        if (o.optString("token").isEmpty()) ctx().stopService(new Intent(ctx(), CeyoCallService.class));
    }

    public static void dispatchPushToken(String token) {
        WebView w = current.get();
        if (w == null || token == null) return;
        String safe = token.replaceAll("[^A-Za-z0-9_:\\-]", "");
        String pkg = w.getContext().getPackageName().replaceAll("[^A-Za-z0-9_.]", "");
        w.post(() -> w.evaluateJavascript("window.megsyNativePushToken&&window.megsyNativePushToken('" + safe + "','" + pkg + "')", null));
    }

    @JavascriptInterface public void scheduleCall(String json) { if (!trusted()) return; JSONObject o = parse(json);
        CeyoAlarmReceiver.schedule(ctx(), CeyoAlarmReceiver.KIND_CALL, o.optString("id"), o.optString("botName"), o.optString("kind"), o.optString("path", "/"), o.optLong("at"));
        activity.runOnUiThread(this::offerFullScreenRinging); }

    /** Right after the user asks for a call: explain once a day why Android needs these two switches for a full-screen ring. */
    private void offerFullScreenRinging() {
        boolean overlay = CeyoIslandService.canShow(ctx());
        boolean fullScreen = Build.VERSION.SDK_INT < 34 || ctx().getSystemService(NotificationManager.class).canUseFullScreenIntent();
        if (overlay && fullScreen) return;
        android.content.SharedPreferences p = Routines.prefs(ctx());
        if (System.currentTimeMillis() - p.getLong("ring_ask_at", 0) < 20 * 60 * 60 * 1000L) return;
        p.edit().putLong("ring_ask_at", System.currentTimeMillis()).apply();
        Intent settings = !overlay
            ? new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + ctx().getPackageName()))
            : new Intent("android.settings.MANAGE_APP_USE_FULL_SCREEN_INTENT", Uri.parse("package:" + ctx().getPackageName()));
        try {
            new android.app.AlertDialog.Builder(activity)
                .setTitle("Ring full screen")
                .setMessage(!overlay
                    ? "To show Ceyo's calls as a full screen like a real phone call, even while you use other apps, turn on \"Display over other apps\" for Ceyo."
                    : "To ring full screen on the lock screen, turn on \"Full-screen notifications\" for Ceyo.")
                .setPositiveButton("Open settings", (d, w) -> { try { activity.startActivity(settings); } catch (Exception e) { activity.startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx().getPackageName()))); } })
                .setNegativeButton("Not now", null).show();
        } catch (Exception ignored) { }
    }
    @JavascriptInterface public void showIncomingCall(String json) { if (!trusted()) return; JSONObject o = parse(json);
        CeyoAlarmReceiver.showIncomingCall(ctx(), o.optString("id"), o.optString("botName"), o.optString("kind"), CeyoIntents.safePath(o.optString("path", "/"))); }
    @JavascriptInterface public void cancelCall(String id) { if (!trusted()) return;
        CeyoAlarmReceiver.cancel(ctx(), CeyoAlarmReceiver.KIND_CALL, id); ctx().getSystemService(NotificationManager.class).cancel(("call" + id).hashCode()); }
    @JavascriptInterface public void callStarted(String json) { if (!trusted()) return; JSONObject o = parse(json);
        ctx().getSystemService(NotificationManager.class).cancel(800);
        ctx().getSystemService(NotificationManager.class).cancel(("call" + o.optString("id")).hashCode());
        CeyoAlarmReceiver.cancelRinging(ctx());
        Intent i = new Intent(ctx(), CeyoCallService.class).putExtra("id", o.optString("id")).putExtra("botName", o.optString("botName", "Ceyo"));
        si.ceyo.app.MainActivity.callActive = true;
        try { if (Build.VERSION.SDK_INT >= 26) ctx().startForegroundService(i); else ctx().startService(i); } catch (Exception ignored) { } }
    @JavascriptInterface public void callEnded(String id) { if (!trusted()) return; si.ceyo.app.MainActivity.callActive = false; ctx().stopService(new Intent(ctx(), CeyoCallService.class)); }

    @JavascriptInterface public void setBotIdentity(String json) { if (trusted()) CeyoRobot.sync(ctx(), parse(json)); }
    /** Compact robot + state, expanded robot + current action. Android/OEM owns the status-bar chip. */
    @JavascriptInterface public void liveUpdate(String json) {
        if (!trusted()) return; JSONObject o = parse(json); CeyoChannels.ensure(ctx());
        if (si.ceyo.app.MainActivity.callActive || CeyoCallService.nativeActive) { ctx().getSystemService(NotificationManager.class).cancel(800); return; }
        String state = o.optString("state", "thinking"), title = o.optString("title", "Thinking…"), text = o.optString("text", "");
        android.widget.RemoteViews compact = new android.widget.RemoteViews(ctx().getPackageName(), R.layout.ceyo_live_compact);
        android.widget.RemoteViews expanded = new android.widget.RemoteViews(ctx().getPackageName(), R.layout.ceyo_live_expanded);
        android.graphics.Bitmap robot = CeyoRobot.bitmap(ctx(), state, 128);
        compact.setImageViewBitmap(R.id.live_robot, robot); compact.setTextViewText(R.id.live_state, title);
        expanded.setImageViewBitmap(R.id.live_robot, robot); expanded.setTextViewText(R.id.live_state, o.optString("name", CeyoRobot.name(ctx())) + " · " + title); expanded.setTextViewText(R.id.live_detail, text);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx(), CeyoChannels.LIVE).setSmallIcon(R.drawable.ceyo_notification_icon)
            .setLargeIcon(robot).setContentTitle(title).setContentText(text).setOngoing(true).setOnlyAlertOnce(true)
            .setCustomContentView(compact).setCustomBigContentView(expanded).setStyle(new NotificationCompat.DecoratedCustomViewStyle())
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE).setContentIntent(CeyoIntents.open(ctx(), o.optString("path", CeyoRobot.path(ctx())), 801));
        // Custom RemoteViews are intentionally not advertised as Android 16 promoted live updates.
        CeyoAlarmReceiver.post(ctx(), 800, b);
        Routines.prefs(ctx()).edit().putString("bot_state", state).apply(); CeyoWidget.setStatus(ctx(), title, text);
    }
    @JavascriptInterface public void liveEnd(String json) {
        if (!trusted()) return; JSONObject o = parse(json); ctx().getSystemService(NotificationManager.class).cancel(800);
        String text = o.optString("text", ""), name = o.optString("title", CeyoRobot.name(ctx()));
        if (!text.isEmpty()) {
            CeyoChannels.ensure(ctx());
            CeyoMessage.post(ctx(), 802, name, text, o.optString("path", CeyoRobot.path(ctx())));
        }
        Routines.prefs(ctx()).edit().putString("bot_state", "done").apply(); CeyoWidget.setStatus(ctx(), name, text);
    }
    @JavascriptInterface public void widgetStatus(String json) { if (!trusted()) return; JSONObject o = parse(json); CeyoWidget.setStatus(ctx(), o.optString("title"), o.optString("text")); }
    @JavascriptInterface public void speak(String json) { if (!trusted()) return; JSONObject o = parse(json); CeyoSpeech.speak(ctx(), o.optString("text"), o.optString("lang", null)); }
    @JavascriptInterface public void stopSpeaking() { if (trusted()) CeyoSpeech.stop(); }
    @JavascriptInterface public void setRoutine(String json) { if (!trusted()) return; JSONObject o = parse(json);
        String kind = o.optString("kind");
        if (!CeyoAlarmReceiver.KIND_MORNING.equals(kind) && !CeyoAlarmReceiver.KIND_NIGHT.equals(kind)) return;
        Routines.set(ctx(), kind, Math.max(0, Math.min(23, o.optInt("hour", 7))), Math.max(0, Math.min(59, o.optInt("minute", 0))), o.optBoolean("on")); }
    @JavascriptInterface public void setOption(String json) { if (!trusted()) throw new SecurityException("Untrusted page"); JSONObject o = parse(json);
        String key = o.optString("key");
        if (key.equals("screen_mode")) {
            String mode = o.optString("value", "notify");
            if (!mode.matches("off|notify|silence")) return;
            Routines.prefs(ctx()).edit().putString("screen_mode", mode).apply();
            if (!"off".equals(mode)) activity.runOnUiThread(this::requestScreeningRole);
            return;
        }
        if (!key.equals("app_lock") && !key.equals("car_on") && !key.equals("guard_links") && !key.equals("guard_bills") && !key.equals("wake_on")) return;
        boolean on = o.optBoolean("on");
        Routines.prefs(ctx()).edit().putBoolean(key, on).commit();
        if (key.equals("wake_on")) {
            // Never clear a marker while its live engine still owns the microphone.
            if (on && !"listening".equals(CeyoWakeService.health(ctx())) && !"starting".equals(CeyoWakeService.health(ctx()))) { new java.io.File(ctx().getFilesDir(), "wake_status").delete(); new java.io.File(ctx().getFilesDir(), "wake_init").delete(); }
            if (!o.optBoolean("on")) { CeyoWakeService.stop(ctx()); return; }
            if (activity.checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) != android.content.pm.PackageManager.PERMISSION_GRANTED)
                activity.runOnUiThread(() -> activity.requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO}, 53));
            else activity.runOnUiThread(() -> CeyoWakeService.start(activity));
            return;
        }
        if (key.equals("car_on") && on && Build.VERSION.SDK_INT >= 31 && activity.checkSelfPermission("android.permission.BLUETOOTH_CONNECT") != android.content.pm.PackageManager.PERMISSION_GRANTED)
            activity.runOnUiThread(() -> activity.requestPermissions(new String[]{"android.permission.BLUETOOTH_CONNECT"}, 52)); }
    private void requestScreeningRole() {
        if (Build.VERSION.SDK_INT < 29) return;
        android.app.role.RoleManager rm = activity.getSystemService(android.app.role.RoleManager.class);
        if (rm != null && rm.isRoleAvailable(android.app.role.RoleManager.ROLE_CALL_SCREENING) && !rm.isRoleHeld(android.app.role.RoleManager.ROLE_CALL_SCREENING))
            activity.startActivityForResult(rm.createRequestRoleIntent(android.app.role.RoleManager.ROLE_CALL_SCREENING), 54);
    }

    @JavascriptInterface public String status() { if (!trusted()) return "{}";
        try {
            JSONObject s = new JSONObject();
            android.content.SharedPreferences p = Routines.prefs(ctx());
            s.put("notifications", NotificationManagerCompat.from(ctx()).areNotificationsEnabled());
            s.put("contacts", activity.checkSelfPermission(android.Manifest.permission.READ_CONTACTS) == android.content.pm.PackageManager.PERMISSION_GRANTED);
            s.put("location", activity.checkSelfPermission(android.Manifest.permission.ACCESS_COARSE_LOCATION) == android.content.pm.PackageManager.PERMISSION_GRANTED);
            s.put("microphone", activity.checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == android.content.pm.PackageManager.PERMISSION_GRANTED);
            s.put("full_screen_calls", Build.VERSION.SDK_INT < 34 || ctx().getSystemService(NotificationManager.class).canUseFullScreenIntent());
            s.put("listener", NotificationManagerCompat.getEnabledListenerPackages(ctx()).contains(ctx().getPackageName()));
            String assistant = Settings.Secure.getString(ctx().getContentResolver(), "voice_interaction_service");
            s.put("assistant", assistant != null && assistant.startsWith(ctx().getPackageName()));
            s.put("screen_mode", p.getString("screen_mode", "notify"));
            s.put("bundled_voice", CeyoVoiceEngine.available(ctx()));
            s.put("wake_status", CeyoWakeService.health(ctx()));
            s.put("overlay", CeyoIslandService.canShow(ctx()));
            android.os.PowerManager pm = ctx().getSystemService(android.os.PowerManager.class);
            s.put("battery", pm != null && pm.isIgnoringBatteryOptimizations(ctx().getPackageName()));
            s.put("recognizer", CeyoRecognizer.any(ctx()));
            s.put("recognizer_name", CeyoRecognizer.name(ctx()));
            s.put("recognizers", CeyoRecognizer.all(ctx()));
            s.put("spent_today", p.getString("spent_day", "").equals(new java.text.SimpleDateFormat("yyyyMMdd", java.util.Locale.ROOT).format(new java.util.Date())) ? p.getFloat("spent_total", 0f) : 0f);
            if (Build.VERSION.SDK_INT >= 29) { android.app.role.RoleManager rm = activity.getSystemService(android.app.role.RoleManager.class);
                s.put("screening", rm != null && rm.isRoleHeld(android.app.role.RoleManager.ROLE_CALL_SCREENING)); }
            for (String k : new String[]{"app_lock", "car_on", "guard_links", "guard_bills", "morning_on", "night_on", "wake_on"}) s.put(k, p.getBoolean(k, k.startsWith("guard")));
            s.put("morning_h", p.getInt("morning_h", 7)); s.put("morning_m", p.getInt("morning_m", 0));
            s.put("night_h", p.getInt("night_h", 23)); s.put("night_m", p.getInt("night_m", 0));
            s.put("digest_count", p.getInt("digest_count", 0));
            return s.toString();
        } catch (Exception e) { return "{}"; } }
    @JavascriptInterface public void openSettings(String which) { if (!trusted()) return;
        Intent i;
        switch (which) {
            case "assistant":
                if (Build.VERSION.SDK_INT >= 29) {
                    android.app.role.RoleManager rm = activity.getSystemService(android.app.role.RoleManager.class);
                    if (rm != null && rm.isRoleAvailable(android.app.role.RoleManager.ROLE_ASSISTANT) && !rm.isRoleHeld(android.app.role.RoleManager.ROLE_ASSISTANT)) {
                        activity.runOnUiThread(() -> activity.startActivityForResult(rm.createRequestRoleIntent(android.app.role.RoleManager.ROLE_ASSISTANT), 55)); return;
                    }
                }
                i = new Intent(Settings.ACTION_VOICE_INPUT_SETTINGS); break;
            case "contacts":
                if (activity.checkSelfPermission(android.Manifest.permission.READ_CONTACTS) != android.content.pm.PackageManager.PERMISSION_GRANTED) { activity.runOnUiThread(() -> activity.requestPermissions(new String[]{android.Manifest.permission.READ_CONTACTS}, 56)); return; }
                i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx().getPackageName())); break;
            case "location":
                if (activity.checkSelfPermission(android.Manifest.permission.ACCESS_COARSE_LOCATION) != android.content.pm.PackageManager.PERMISSION_GRANTED) { activity.runOnUiThread(() -> activity.requestPermissions(new String[]{android.Manifest.permission.ACCESS_COARSE_LOCATION, android.Manifest.permission.ACCESS_FINE_LOCATION}, 57)); return; }
                i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx().getPackageName())); break;
            case "listener": i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS); break;
            case "overlay": i = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + ctx().getPackageName())); break;
            case "battery": i = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS); break;
            case "test_voice": activity.runOnUiThread(() -> activity.startActivity(new Intent(activity, CeyoVoiceLaunchActivity.class))); return;
            case "full_screen_calls": i = Build.VERSION.SDK_INT >= 34 ? new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + ctx().getPackageName())) : new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, ctx().getPackageName()); break;
            case "notifications":
                if (Build.VERSION.SDK_INT >= 33 && activity.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) { activity.runOnUiThread(() -> activity.requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 51)); return; }
                i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, ctx().getPackageName()); break;
            case "alarms": i = Build.VERSION.SDK_INT >= 31 ? new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + ctx().getPackageName())) : null; break;
            default: return;
        }
        if (i == null) return;
        Intent fi = i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        activity.runOnUiThread(() -> { try { activity.startActivity(fi); } catch (Exception e) { activity.startActivity(new Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } }); }
}
