package si.ceyo.app.assistant;

import android.app.Activity;
import android.app.NotificationManager;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import si.ceyo.app.R;

/** Full-screen ring over the lock screen: gentle alarm, morning briefing, night reflection or a bot call. */
public class CeyoRingActivity extends Activity {
    private Ringtone tone;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private String kind, id, path;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true); }
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        kind = getIntent().getStringExtra("kind");
        id = String.valueOf(getIntent().getStringExtra("id"));
        path = CeyoIntents.safePath(getIntent().getStringExtra("path"));
        if (getIntent().getBooleanExtra("answer", false)) { CeyoAlarmReceiver.cancelRinging(this); startActivity(CeyoIntents.openIntent(this, path)); finishRing(); return; }
        String title = getIntent().getStringExtra("title");
        boolean call = CeyoAlarmReceiver.KIND_CALL.equals(kind);
        boolean morning = CeyoAlarmReceiver.KIND_MORNING.equals(kind);
        boolean night = CeyoAlarmReceiver.KIND_NIGHT.equals(kind);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setBackgroundColor(Color.BLACK);
        root.setPadding(64, 64, 64, 64);
        ImageView robot = new ImageView(this);
        robot.setImageBitmap(CeyoRobot.bitmap(this, "talking", 320));
        root.addView(robot, new LinearLayout.LayoutParams(320, 320));
        TextView head = text(call ? (title == null ? "Ceyo" : title) : morning ? "Good morning ☀️" : night ? "Before you sleep 🌙" : "Ceyo alarm", 30);
        root.addView(head);
        TextView sub = text(call ? "is calling you…" : morning ? "Tap for your daily briefing" : night ? "Tell me what's on your mind and I'll plan tomorrow" : String.valueOf(title), 17);
        sub.setAlpha(0.7f);
        root.addView(sub);
        LinearLayout row = new LinearLayout(this);
        row.setGravity(Gravity.CENTER);
        row.setPadding(0, 96, 0, 0);
        Button no = button(call ? "Decline" : "Stop", Color.parseColor("#2A2A2A"));
        Button yes = button(call ? "Answer" : morning ? "Go" : night ? "Talk" : "OK", Color.WHITE);
        yes.setTextColor(Color.BLACK);
        row.addView(no); row.addView(yes);
        root.addView(row);
        setContentView(root);

        no.setOnClickListener(v -> { if (call) MegsyBridge.dispatchCallAction(id, "decline"); finishRing(); });
        yes.setOnClickListener(v -> {
            stopTone();
            if (call) { CeyoAlarmReceiver.cancelRinging(this); startActivity(CeyoIntents.openIntent(this, path)); finishRing(); return; }
            if (morning) {
                String now = new SimpleDateFormat("h:mm", Locale.US).format(new Date());
                CeyoSpeech.speak(this, "Good morning! It's " + now + ". Preparing your daily briefing now.", "en");
                startActivity(CeyoIntents.openIntent(this, "/?ceyoSend=1&ceyoPrompt=" + Uri.encode("Good morning, give me my daily briefing: weather, today's schedule and tasks, and the top news in my field.")));
            } else if (night) {
                startActivity(new android.content.Intent(this, CeyoAssistantActivity.class).putExtra("prompt_prefix", "Turn these thoughts into tasks for tomorrow: "));
            }
            finishRing();
        });
        Uri uri = RingtoneManager.getDefaultUri(call ? RingtoneManager.TYPE_RINGTONE : RingtoneManager.TYPE_ALARM);
        if (!night) { tone = RingtoneManager.getRingtone(this, uri); if (tone != null) { if (Build.VERSION.SDK_INT >= 28) tone.setLooping(true); tone.play(); } }
        handler.postDelayed(() -> { if (call) MegsyBridge.dispatchCallAction(id, "missed"); finishRing(); }, call ? 45000 : 120000);
    }

    private TextView text(String s, int sp) {
        TextView t = new TextView(this); t.setText(s); t.setTextColor(Color.WHITE); t.setTextSize(sp); t.setGravity(Gravity.CENTER); t.setPadding(0, 24, 0, 0); return t;
    }
    private Button button(String s, int bg) {
        Button btn = new Button(this); btn.setText(s); btn.setTextColor(Color.WHITE); btn.setTextSize(18); btn.setAllCaps(false);
        GradientDrawable d = new GradientDrawable(); d.setColor(bg); d.setCornerRadius(120); btn.setBackground(d);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, 170, 1f); lp.setMargins(24, 0, 24, 0); btn.setLayoutParams(lp); return btn;
    }
    private void stopTone() { if (tone != null && tone.isPlaying()) tone.stop(); }
    private void finishRing() {
        stopTone(); handler.removeCallbacksAndMessages(null);
        NotificationManager nm = getSystemService(NotificationManager.class);
        nm.cancel(("call" + id).hashCode()); nm.cancel(id.hashCode()); nm.cancel(("routine" + kind).hashCode());
        finish();
    }
    @Override protected void onDestroy() { stopTone(); handler.removeCallbacksAndMessages(null); super.onDestroy(); }
    @Override protected void onNewIntent(android.content.Intent in) {
        super.onNewIntent(in); setIntent(in);
        if (in.getBooleanExtra("answer", false)) { startActivity(CeyoIntents.openIntent(this, CeyoIntents.safePath(in.getStringExtra("path")))); finishRing(); }
    }
}
