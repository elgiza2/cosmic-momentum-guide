package si.ceyo.app.assistant;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.os.Build;

public final class CeyoChannels {
    public static final String LIVE = "ceyo_live";
    public static final String UPDATES = "ceyo_messages_v2";
    public static final String CALLS = "ceyo_calls";
    public static final String ALARMS = "ceyo_alarms";
    public static final String GUARD = "ceyo_guard";
    private CeyoChannels() {}

    public static void ensure(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(LIVE, "Running tasks", NotificationManager.IMPORTANCE_LOW));
        nm.deleteNotificationChannel("ceyo_updates");
        // Custom Ceyo chime (res/raw/ceyo_chime) with a short double-tap vibration.
        NotificationChannel updates = new NotificationChannel(UPDATES, "Messages & updates", NotificationManager.IMPORTANCE_HIGH);
        updates.setSound(android.net.Uri.parse("android.resource://" + c.getPackageName() + "/" + si.ceyo.app.R.raw.ceyo_chime),
            new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
        updates.enableVibration(true); updates.setVibrationPattern(new long[]{0, 40, 70, 40});
        nm.createNotificationChannel(updates);
        nm.createNotificationChannel(new NotificationChannel(GUARD, "Alerts & bills", NotificationManager.IMPORTANCE_HIGH));
        AudioAttributes ring = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
        NotificationChannel calls = new NotificationChannel(CALLS, "Calls", NotificationManager.IMPORTANCE_HIGH);
        calls.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE), ring);
        calls.enableVibration(true);
        nm.createNotificationChannel(calls);
        AudioAttributes alarm = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
        NotificationChannel alarms = new NotificationChannel(ALARMS, "Alarms", NotificationManager.IMPORTANCE_HIGH);
        alarms.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM), alarm);
        nm.createNotificationChannel(alarms);
    }
}
