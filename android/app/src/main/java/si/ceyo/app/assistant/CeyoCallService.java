package si.ceyo.app.assistant;

import android.annotation.SuppressLint;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.core.app.NotificationCompat;
import androidx.core.app.Person;
import androidx.core.app.ServiceCompat;
import si.ceyo.app.R;

/**
 * Keeps a live bot call (and its microphone) running while the user leaves the app or locks the
 * screen, and shows a small draggable glass bubble over other apps when overlay access is granted.
 * Tap the bubble to return to the call; tap its red button to hang up.
 */
public class CeyoCallService extends Service {
    private WindowManager wm; private View bubble; private PowerManager.WakeLock lock; private String callId = "";
    public static volatile boolean nativeActive;
    private CeyoLiveCall audio;
    private TextView callLabel;
    private final android.os.Handler handler = new android.os.Handler(android.os.Looper.getMainLooper());

    @Override public int onStartCommand(Intent in, int flags, int startId) {
        CeyoChannels.ensure(this);
        boolean nativeCall = in != null && in.getBooleanExtra("native", false);
        if (audio != null && nativeCall) return START_NOT_STICKY;
        if (nativeCall && si.ceyo.app.MainActivity.callActive) return START_NOT_STICKY;
        if (!nativeCall && audio != null) { nativeActive = false; CeyoLiveCall running = audio; audio = null; running.end(); }
        String name = in == null || in.getStringExtra("botName") == null ? "Ceyo" : in.getStringExtra("botName");
        callId = in == null || in.getStringExtra("id") == null ? "" : in.getStringExtra("id");
        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CeyoChannels.LIVE).setSmallIcon(R.drawable.ceyo_notification_icon)
            .setContentTitle(name).setContentText("Call in progress").setOngoing(true).setContentIntent(nativeCall ? CeyoIntents.listen(this, 702) : CeyoIntents.open(this, "/", 702))
            .setStyle(NotificationCompat.CallStyle.forOngoingCall(new Person.Builder().setName(name).build(), hangupIntent()))
            .setCategory(NotificationCompat.CATEGORY_CALL);
        int type = Build.VERSION.SDK_INT >= 30 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE : 0;
        try { ServiceCompat.startForeground(this, 700, b.build(), type); } catch (Exception e) { stopSelf(); return START_NOT_STICKY; }
        if (lock == null) {
            try { lock = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ceyo:call"); lock.acquire(2 * 60 * 60 * 1000L); } catch (Exception ignored) { lock = null; }
        }
        // In-app calls already shrink to a picture-in-picture window; a bubble too would be a second call indicator.
        if (!nativeCall && bubble != null && wm != null) { try { wm.removeView(bubble); } catch (Exception ignored) { } bubble = null; callLabel = null; }
        if (nativeCall && bubble == null && CeyoIslandService.canShow(this)) showBubble(name);
        if (nativeCall) {
            nativeActive = true;
            getSystemService(android.app.NotificationManager.class).cancel(800);
            audio = new CeyoLiveCall(this, new CeyoLiveCall.Listener() {
                public void onState(String state, String line) { handler.post(() -> { if (callLabel != null) { callLabel.setText("connecting".equals(state) ? "Connecting…" : "speaking".equals(state) ? "Speaking…" : "thinking".equals(state) ? "Thinking…" : "Listening…"); callLabel.setContentDescription(line == null ? state : line); } }); }
                public void onEnded(String reason) { handler.post(() -> { if (!nativeActive) return; if (!"ended".equals(reason)) android.widget.Toast.makeText(CeyoCallService.this, reason != null && reason.startsWith("say:") ? reason.substring(4) : "sign-in".equals(reason) ? "Open Ceyo once to reconnect your session" : "mic".equals(reason) ? "Allow the microphone for Ceyo" : "Voice call unavailable. Please try again.", android.widget.Toast.LENGTH_LONG).show(); stopSelf(); }); }
            });
            audio.start(); handler.postDelayed(this::stopSelf, 2 * 60 * 60 * 1000L);
        }
        return START_NOT_STICKY;
    }

    private PendingIntent hangupIntent() {
        Intent hang = new Intent(this, CeyoCallActionReceiver.class).setAction("si.ceyo.app.HANGUP").putExtra("id", callId);
        return PendingIntent.getBroadcast(this, 701, hang, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }

    @SuppressLint("ClickableViewAccessibility")
    private void showBubble(String name) {
        wm = getSystemService(WindowManager.class);
        LinearLayout pill = new LinearLayout(this); pill.setOrientation(LinearLayout.HORIZONTAL); pill.setGravity(Gravity.CENTER_VERTICAL);
        pill.setPadding(dp(6), dp(6), dp(6), dp(6));
        GradientDrawable glass = new GradientDrawable(); glass.setColor(0xCC16161A); glass.setCornerRadius(dp(30)); glass.setStroke(dp(1), 0x33FFFFFF); pill.setBackground(glass);
        pill.setElevation(dp(8));
        ImageView orb = new ImageView(this); orb.setImageResource(R.drawable.ic_widget_orb); orb.setPadding(dp(8), dp(8), dp(8), dp(8));
        GradientDrawable orbBg = new GradientDrawable(); orbBg.setShape(GradientDrawable.OVAL); orbBg.setColor(0x22FFFFFF); orb.setBackground(orbBg);
        pill.addView(orb, new LinearLayout.LayoutParams(dp(44), dp(44)));
        TextView label = new TextView(this); label.setText(name); label.setTextColor(0xFFFFFFFF); label.setTextSize(13); label.setMaxLines(1); label.setMaxWidth(dp(110));
        callLabel = label;
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2); lp.setMarginStart(dp(10)); lp.setMarginEnd(dp(10)); pill.addView(label, lp);
        FrameLayout end = new FrameLayout(this);
        GradientDrawable red = new GradientDrawable(); red.setShape(GradientDrawable.OVAL); red.setColor(0xFFFF3B30); end.setBackground(red);
        ImageView endIcon = new ImageView(this); endIcon.setImageResource(R.drawable.ic_widget_hangup); endIcon.setPadding(dp(10), dp(10), dp(10), dp(10));
        end.addView(endIcon, new FrameLayout.LayoutParams(-1, -1)); end.setContentDescription("End call");
        end.setOnClickListener(v -> { MegsyBridge.dispatchCallAction(callId, "hangup"); stopSelf(); });
        pill.addView(end, new LinearLayout.LayoutParams(dp(40), dp(40)));
        WindowManager.LayoutParams w = new WindowManager.LayoutParams(-2, -2,
            Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN, PixelFormat.TRANSLUCENT);
        w.gravity = Gravity.TOP | Gravity.START; w.x = dp(12); w.y = dp(120);
        final float[] start = new float[4]; final boolean[] moved = {false};
        pill.setOnTouchListener((v, e) -> {
            switch (e.getAction()) {
                case MotionEvent.ACTION_DOWN: start[0] = e.getRawX(); start[1] = e.getRawY(); start[2] = w.x; start[3] = w.y; moved[0] = false; return true;
                case MotionEvent.ACTION_MOVE:
                    float dx = e.getRawX() - start[0], dy = e.getRawY() - start[1];
                    if (Math.abs(dx) + Math.abs(dy) > dp(6)) moved[0] = true;
                    w.x = (int) (start[2] + dx); w.y = (int) (start[3] + dy);
                    try { wm.updateViewLayout(pill, w); } catch (Exception ignored) { }
                    return true;
                case MotionEvent.ACTION_UP:
                    if (!moved[0] && !nativeActive) try { CeyoIntents.open(this, "/", 702).send(); } catch (Exception ignored) { }
                    return true;
            }
            return false;
        });
        try { wm.addView(pill, w); bubble = pill; } catch (Exception ignored) { bubble = null; }
    }

    @Override public void onDestroy() {
        handler.removeCallbacksAndMessages(null); nativeActive = false;
        if (audio != null) { CeyoLiveCall running = audio; audio = null; running.end(); }
        si.ceyo.app.MainActivity.callActive = false;
        stopForeground(STOP_FOREGROUND_REMOVE);
        if (bubble != null && wm != null) try { wm.removeView(bubble); } catch (Exception ignored) { }
        bubble = null;
        if (lock != null && lock.isHeld()) try { lock.release(); } catch (Exception ignored) { }
        super.onDestroy();
    }
    @Override public IBinder onBind(Intent i) { return null; }
}
