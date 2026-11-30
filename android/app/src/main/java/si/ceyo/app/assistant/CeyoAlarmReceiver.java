package si.ceyo.app.assistant;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.Person;
import si.ceyo.app.R;

/** Fires scheduled alarms, reminders, bot calls and daily routines (morning briefing / night reflection). */
public class CeyoAlarmReceiver extends BroadcastReceiver {
    public static final String KIND_ALARM = "alarm", KIND_REMINDER = "reminder", KIND_CALL = "call", KIND_MORNING = "morning", KIND_NIGHT = "night", KIND_NUDGE = "nudge";
    private static final String[] NUDGES = {"Haven't heard from you in a while 👀", "How's your day going? I'm here if you need anything", "Take a short break and drink some water 💧", "How's that thing you were working on? Want a hand?", "It's been a while — everything OK?"};

    static PendingIntent pi(Context c, String kind, String id, String title, String extra, String path) {
        Intent i = new Intent(c, CeyoAlarmReceiver.class).setAction("si.ceyo.app.FIRE." + kind)
            .putExtra("kind", kind).putExtra("id", id).putExtra("title", title).putExtra("extra", extra).putExtra("path", path);
        return PendingIntent.getBroadcast(c, (kind + id).hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void schedule(Context c, String kind, String id, String title, String extra, String path, long at) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        PendingIntent p = pi(c, kind, id, title, extra, path);
        boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
        if (KIND_NUDGE.equals(kind)) { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p); return; }
        if (exact && !KIND_REMINDER.equals(kind)) am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, CeyoIntents.open(c, path, 7)), p);
        else if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
    }

    static void cancel(Context c, String kind, String id) {
        c.getSystemService(AlarmManager.class).cancel(pi(c, kind, id, "", "", "/"));
    }

    @Override public void onReceive(Context c, Intent in) {
        CeyoChannels.ensure(c);
        String kind = in.getStringExtra("kind");
        String id = String.valueOf(in.getStringExtra("id"));
        String title = in.getStringExtra("title");
        String path = CeyoIntents.safePath(in.getStringExtra("path"));
        if (KIND_NUDGE.equals(kind)) {
            Routines.scheduleNudge(c);
            CeyoMessage.post(c, 830, null, NUDGES[(int) (System.currentTimeMillis() / 3600000L % NUDGES.length)], CeyoRobot.path(c));
        } else if (KIND_REMINDER.equals(kind)) {
            notify(c, id.hashCode(), CeyoChannels.UPDATES, "Ceyo", title, path);
        } else if (KIND_CALL.equals(kind)) {
            showIncomingCall(c, id, title, in.getStringExtra("extra"), path);
        } else if (KIND_MORNING.equals(kind) || KIND_NIGHT.equals(kind)) {
            Routines.rescheduleNext(c, kind);
            Intent ring = new Intent(c, CeyoRingActivity.class).putExtra("kind", kind).putExtra("id", id).putExtra("title", title).putExtra("path", path)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent full = PendingIntent.getActivity(c, id.hashCode(), ring, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            boolean night = KIND_NIGHT.equals(kind);
            if (night) { CeyoMessage.post(c, ("routine" + kind).hashCode(), null, "Before you sleep 🌙 anything on your mind? Tell me how your day went", CeyoRobot.path(c)); return; }
            NotificationCompat.Builder b = new NotificationCompat.Builder(c, night ? CeyoChannels.UPDATES : CeyoChannels.ALARMS)
                .setSmallIcon(R.mipmap.ic_launcher).setContentTitle(night ? "Ceyo · Bedtime" : "Ceyo · Good morning")
                .setContentText(night ? "Anything to clear from your mind before sleep?" : "Tap for your daily briefing")
                .setContentIntent(full).setAutoCancel(true).setPriority(NotificationCompat.PRIORITY_HIGH);
            if (!night) b.setCategory(NotificationCompat.CATEGORY_ALARM);
            post(c, ("routine" + kind).hashCode(), b);
        } else {
            Intent ring = new Intent(c, CeyoRingActivity.class).putExtra("kind", KIND_ALARM).putExtra("id", id).putExtra("title", title).putExtra("path", path)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent full = PendingIntent.getActivity(c, id.hashCode(), ring, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            post(c, id.hashCode(), new NotificationCompat.Builder(c, CeyoChannels.ALARMS).setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle("Ceyo · Alarm").setContentText(title).setCategory(NotificationCompat.CATEGORY_ALARM)
                .setPriority(NotificationCompat.PRIORITY_MAX).setContentIntent(full).setAutoCancel(true));
        }
    }

    static void showIncomingCall(Context c, String id, String botName, String callKind, String path) {
        CeyoChannels.ensure(c);
        String name = botName == null || botName.isEmpty() ? "Ceyo" : botName;
        Intent ring = new Intent(c, CeyoRingActivity.class).putExtra("kind", KIND_CALL).putExtra("id", id).putExtra("title", name).putExtra("path", path)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent full = PendingIntent.getActivity(c, ("call" + id).hashCode(), ring, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent answer = PendingIntent.getActivity(c, ("ans" + id).hashCode(), new Intent(ring).putExtra("answer", true), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent dec = new Intent(c, CeyoCallActionReceiver.class).setAction("si.ceyo.app.DECLINE").putExtra("id", id);
        PendingIntent decline = PendingIntent.getBroadcast(c, ("dec" + id).hashCode(), dec, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Person caller = new Person.Builder().setName(name).setImportant(true).build();
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CeyoChannels.CALLS).setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(name).setContentText("video".equals(callKind) ? "Video call from Ceyo" : "Voice call from Ceyo")
            .setStyle(NotificationCompat.CallStyle.forIncomingCall(caller, decline, answer))
            .setCategory(NotificationCompat.CATEGORY_CALL).setPriority(NotificationCompat.PRIORITY_MAX)
            .setContentIntent(full).setFullScreenIntent(full, true).setOngoing(true).setTimeoutAfter(45000);
        post(c, ("call" + id).hashCode(), b);
        // Android blocks arbitrary background starts. An unlocked overlay grant or visible app is an allowed exception;
        // otherwise the system-owned full-screen intent handles lock-screen calls (heads-up may remain when unlocked).
        boolean fullAllowed = Build.VERSION.SDK_INT < 34 || c.getSystemService(NotificationManager.class).canUseFullScreenIntent();
        if (FullScreenCallPolicy.canLaunch(Build.VERSION.SDK_INT, fullAllowed, si.ceyo.app.MainActivity.onScreen, CeyoIslandService.canShow(c))) {
            try { c.startActivity(ring); } catch (Exception ignored) { }
        }
    }

    /** Once a call is answered or started, no ringing notification may stay next to the live one. */
    public static void cancelRinging(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT < 26) return;
        try {
            for (android.service.notification.StatusBarNotification n : nm.getActiveNotifications())
                if (CeyoChannels.CALLS.equals(n.getNotification().getChannelId())) nm.cancel(n.getTag(), n.getId());
        } catch (Exception ignored) { }
    }

    static void notify(Context c, int nid, String channel, String title, String text, String path) {
        post(c, nid, new NotificationCompat.Builder(c, channel).setSmallIcon(R.mipmap.ic_launcher).setContentTitle(title)
            .setContentText(text).setStyle(new NotificationCompat.BigTextStyle().bigText(text))
            .setContentIntent(CeyoIntents.open(c, path, nid)).setAutoCancel(true));
    }

    static void post(Context c, int nid, NotificationCompat.Builder b) {
        try { c.getSystemService(NotificationManager.class).notify(nid, b.build()); } catch (SecurityException ignored) { }
    }
}
