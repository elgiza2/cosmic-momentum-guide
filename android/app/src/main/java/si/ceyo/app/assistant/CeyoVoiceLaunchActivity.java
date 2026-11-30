package si.ceyo.app.assistant;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Transparent user-initiated entry: permissions then native audio, never MainActivity. */
public class CeyoVoiceLaunchActivity extends Activity {
    private boolean prompted;
    @Override public void onCreate(Bundle b) { super.onCreate(b); startIfReady(); }
    @Override public void onResume() { super.onResume(); if (prompted && CeyoIslandService.canShow(this)) startIfReady(); }
    private void message(String text, String action, Runnable click) {
        LinearLayout root = new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL); root.setGravity(Gravity.CENTER);
        root.setPadding(48, 48, 48, 48); root.setBackgroundColor(0xEE141418);
        TextView label = new TextView(this); label.setText(text); label.setTextColor(0xFFFFFFFF); label.setTextSize(17); label.setGravity(Gravity.CENTER); root.addView(label);
        Button button = new Button(this); button.setText(action); button.setOnClickListener(v -> click.run()); root.addView(button); setContentView(root);
    }
    private void startIfReady() {
        if (!CeyoVoiceSession.hasSession(this)) { message("Open Ceyo once while signed in, then the voice assistant works from anywhere.", "Close", this::finish); return; }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            message("Allow the microphone to talk with Ceyo over other apps.", "Continue", () -> requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 91)); return;
        }
        if (!CeyoIslandService.canShow(this)) {
            message("Allow Ceyo to display its call capsule over other apps.", "Continue", () -> { prompted = true; startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName()))); }); return;
        }
        Intent call = new Intent(this, CeyoCallService.class).putExtra("native", true).putExtra("botName", CeyoRobot.name(this));
        try { androidx.core.content.ContextCompat.startForegroundService(this, call); finish(); }
        catch (Exception e) { message("Android could not start the microphone. Please try again.", "Close", this::finish); }
    }
    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code == 91 && results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) startIfReady();
        else message("Microphone access is required for voice calls.", "Close", this::finish);
    }
}