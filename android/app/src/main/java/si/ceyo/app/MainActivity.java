package si.ceyo.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import si.ceyo.app.assistant.CeyoChannels;
import si.ceyo.app.assistant.CeyoIntents;
import si.ceyo.app.assistant.MegsyBridge;

public class MainActivity extends BridgeActivity {
    /** Longest the ghost splash waits for the web app before showing whatever has loaded. */
    private static final long SPLASH_MAX_MS = 30000;
    private static volatile boolean webReady = false;
    private long splashDeadline;

    /** Called by MegsyBridge.appReady() once the web app has painted its first real screen. */
    public static void markWebReady() { webReady = true; }

    @Override public void onCreate(Bundle savedInstanceState) {
        // The ghost launch screen stays up until the web app says it is ready, so the
        // icon → second loader → app jump no longer happens.
        androidx.core.splashscreen.SplashScreen splash = androidx.core.splashscreen.SplashScreen.installSplashScreen(this);
        webReady = false;
        splashDeadline = android.os.SystemClock.uptimeMillis() + SPLASH_MAX_MS;
        splash.setKeepOnScreenCondition(() -> !webReady && android.os.SystemClock.uptimeMillis() < splashDeadline);
        splash.setOnExitAnimationListener(view -> view.getView().animate().alpha(0f).setDuration(220)
            .withEndAction(view::remove).start());
        registerPlugin(CeyoPlayBillingPlugin.class);
        registerPlugin(CeyoPhotosPlugin.class);
        super.onCreate(savedInstanceState);
        CeyoChannels.ensure(this);
        WebView web = getBridge().getWebView();
        MegsyBridge assistant = new MegsyBridge(this, web);
        getBridge().setWebViewClient(new BridgeWebViewClient(getBridge()) {
            @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                assistant.pageChanged(url); super.onPageStarted(view, url, favicon);
            }
            @Override public void onPageFinished(WebView view, String url) {
                assistant.pageChanged(url); super.onPageFinished(view, url);
            }
            @Override public void doUpdateVisitedHistory(WebView view, String url, boolean reload) {
                assistant.pageChanged(url); super.doUpdateVisitedHistory(view, url, reload);
            }
        });
        web.addJavascriptInterface(assistant, "MegsyAndroid");
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        handleLaunch(getIntent());
        publishShortcuts();
        playExtras();
    }

    /** Long-press launcher shortcuts; built at runtime so trial and store packages both work. */
    private void publishShortcuts() {
        try {
            java.util.List<androidx.core.content.pm.ShortcutInfoCompat> list = new java.util.ArrayList<>();
            String[][] items = { {"new_chat", getString(R.string.sc_new_chat), "/chat"},
                {"voice_note", getString(R.string.sc_voice_note), "/?ceyoSend=0&ceyoPrompt=" + Uri.encode("Quick note: ")} };
            for (String[] it : items) {
                Intent i = new Intent(this, MainActivity.class).setAction(Intent.ACTION_VIEW).putExtra(CeyoIntents.EXTRA_PATH, it[2]);
                if ("voice_note".equals(it[0])) i = new Intent(this, si.ceyo.app.assistant.CeyoMemoActivity.class).setAction(Intent.ACTION_VIEW);
                list.add(new androidx.core.content.pm.ShortcutInfoCompat.Builder(this, it[0]).setShortLabel(it[1])
                    .setIcon(androidx.core.graphics.drawable.IconCompat.createWithResource(this, R.mipmap.ic_launcher)).setIntent(i).build());
            }
            list.add(new androidx.core.content.pm.ShortcutInfoCompat.Builder(this, "voice_assistant").setShortLabel("Talk to Ceyo")
                .setIcon(androidx.core.graphics.drawable.IconCompat.createWithResource(this, R.drawable.ic_widget_mic))
                .setIntent(new Intent(this, si.ceyo.app.assistant.CeyoVoiceLaunchActivity.class).setAction(Intent.ACTION_ASSIST)).build());
            androidx.core.content.pm.ShortcutManagerCompat.setDynamicShortcuts(this, list);
        } catch (Exception ignored) { }
    }

    /** True while Ceyo is on screen: message pushes are then not shown, like WhatsApp. */
    public static volatile boolean onScreen;

    /** True during a live voice/video call: leaving the app shrinks it to a floating window. */
    public static volatile boolean callActive;
    private long pausedAt = 0;
    private boolean unlocking = false;

    @Override public void onResume() {
        super.onResume(); onScreen = true; si.ceyo.app.assistant.Routines.restoreAll(this);
        maybeLock();
    }
    @Override public void onPause() { onScreen = false; pausedAt = android.os.SystemClock.elapsedRealtime(); super.onPause(); }

    @Override protected void onUserLeaveHint() {
        super.onUserLeaveHint();
        if (callActive && android.os.Build.VERSION.SDK_INT >= 26) {
            try { enterPictureInPictureMode(new android.app.PictureInPictureParams.Builder().setAspectRatio(new android.util.Rational(9, 16)).build()); } catch (Exception ignored) { }
        }
    }

    /** Fingerprint / face / screen-lock gate when the owner turned on App lock; re-locks after 30 s away. */
    private void maybeLock() {
        if (unlocking || !si.ceyo.app.assistant.Routines.prefs(this).getBoolean("app_lock", false)) return;
        if (pausedAt != 0 && android.os.SystemClock.elapsedRealtime() - pausedAt < 30000) return;
        int auth = androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_WEAK | androidx.biometric.BiometricManager.Authenticators.DEVICE_CREDENTIAL;
        if (androidx.biometric.BiometricManager.from(this).canAuthenticate(auth) != androidx.biometric.BiometricManager.BIOMETRIC_SUCCESS) return;
        unlocking = true;
        final android.view.View web = getBridge().getWebView();
        web.setVisibility(android.view.View.INVISIBLE);
        new androidx.biometric.BiometricPrompt(this, androidx.core.content.ContextCompat.getMainExecutor(this), new androidx.biometric.BiometricPrompt.AuthenticationCallback() {
            @Override public void onAuthenticationSucceeded(androidx.biometric.BiometricPrompt.AuthenticationResult r) { unlocking = false; web.setVisibility(android.view.View.VISIBLE); }
            @Override public void onAuthenticationError(int code, CharSequence msg) { unlocking = false; pausedAt = 0; moveTaskToBack(true); }
        }).authenticate(new androidx.biometric.BiometricPrompt.PromptInfo.Builder().setTitle("Unlock Ceyo").setAllowedAuthenticators(auth).build());
    }

    /** Google Play in-app update (flexible) and, after a few opens, the in-app review card. */
    private void playExtras() {
        try {
            com.google.android.play.core.appupdate.AppUpdateManager um = com.google.android.play.core.appupdate.AppUpdateManagerFactory.create(this);
            um.getAppUpdateInfo().addOnSuccessListener(info -> {
                if (info.updateAvailability() == com.google.android.play.core.install.model.UpdateAvailability.UPDATE_AVAILABLE
                    && info.isUpdateTypeAllowed(com.google.android.play.core.install.model.AppUpdateType.FLEXIBLE)) {
                    try { um.startUpdateFlowForResult(info, this, com.google.android.play.core.appupdate.AppUpdateOptions.newBuilder(com.google.android.play.core.install.model.AppUpdateType.FLEXIBLE).build(), 61); } catch (Exception ignored) { }
                }
            });
            um.registerListener(state -> { if (state.installStatus() == com.google.android.play.core.install.model.InstallStatus.DOWNLOADED) um.completeUpdate(); });
            android.content.SharedPreferences p = si.ceyo.app.assistant.Routines.prefs(this);
            int opens = p.getInt("opens", 0) + 1; p.edit().putInt("opens", opens).apply();
            if (opens == 6 || opens == 40) {
                com.google.android.play.core.review.ReviewManager rm = com.google.android.play.core.review.ReviewManagerFactory.create(this);
                rm.requestReviewFlow().addOnSuccessListener(info -> rm.launchReviewFlow(this, info));
            }
        } catch (Exception ignored) { }
    }

    @Override public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        super.onRequestPermissionsResult(code, perms, res);
        if (code == 53 && res.length > 0 && res[0] == android.content.pm.PackageManager.PERMISSION_GRANTED)
        if ((code == 53 || code == 52) && (res.length == 0 || res[0] != android.content.pm.PackageManager.PERMISSION_GRANTED)) {
            getSharedPreferences("ceyo_assistant", MODE_PRIVATE).edit().putBoolean(code == 53 ? "wake_on" : "car_on", false).commit();
        }
    }

    @Override protected void onNewIntent(Intent intent) { super.onNewIntent(intent); setIntent(intent); handleLaunch(intent); }

    /** Opens a notification/widget/assistant path, or a shared text/link from another app, inside the trusted origin only. */
    private void handleLaunch(Intent in) {
        if (in == null) return;
        String path = null;
        Bundle typed = androidx.core.app.RemoteInput.getResultsFromIntent(in);
        CharSequence reply = typed == null ? null : typed.getCharSequence(si.ceyo.app.assistant.CeyoMessage.REPLY_KEY);
        if (reply != null && reply.toString().trim().length() > 0) {
            getSystemService(android.app.NotificationManager.class).cancel(in.getIntExtra("reply_nid", 0));
            String base = CeyoIntents.safePath(in.getStringExtra(CeyoIntents.EXTRA_PATH));
            String t = reply.toString().trim(); if (t.length() > 1200) t = t.substring(0, 1200);
            path = base + (base.contains("?") ? "&" : "?") + "ceyoSend=1&ceyoPrompt=" + Uri.encode(t);
        } else if (in.hasExtra(CeyoIntents.EXTRA_PATH)) path = CeyoIntents.safePath(in.getStringExtra(CeyoIntents.EXTRA_PATH));
        else if (Intent.ACTION_ASSIST.equals(in.getAction()) || "android.intent.action.VOICE_COMMAND".equals(in.getAction())) {
            // The assistant is a floating call over other apps; it never takes over the full app.
            in.setAction(Intent.ACTION_MAIN);
            startActivity(new Intent(this, si.ceyo.app.assistant.CeyoVoiceLaunchActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            moveTaskToBack(true);
            return;
        }
        else if (Intent.ACTION_PROCESS_TEXT.equals(in.getAction())) {
            CharSequence picked = in.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT);
            if (picked != null && picked.length() > 0) {
                String t = picked.toString(); if (t.length() > 1200) t = t.substring(0, 1200);
                path = "/?ceyoSend=0&ceyoPrompt=" + Uri.encode(t + "\n\nExplain this:");
            }
        }
        else if (Intent.ACTION_SEND.equals(in.getAction())) {
            CharSequence shared = in.getCharSequenceExtra(Intent.EXTRA_TEXT);
            String subject = in.getStringExtra(Intent.EXTRA_SUBJECT);
            if (shared != null && shared.length() > 0) {
                String t = shared.toString(); if (t.length() > 1200) t = t.substring(0, 1200);
                path = "/?ceyoSend=0&ceyoPrompt=" + Uri.encode((subject != null ? subject + "\n" : "") + t + "\n\nSummarize this:");
            } else path = "/?ceyoSend=0&ceyoPrompt=" + Uri.encode("I shared a photo or file from another app. Attach it with +");
        }
        in.removeExtra(CeyoIntents.EXTRA_PATH);
        if (path == null || "/".equals(path) && getBridge().getWebView().getUrl() != null) return;
        final String target = "https://" + MegsyBridge.TRUSTED_HOST + path;
        getBridge().getWebView().post(() -> getBridge().getWebView().loadUrl(target));
    }
}
