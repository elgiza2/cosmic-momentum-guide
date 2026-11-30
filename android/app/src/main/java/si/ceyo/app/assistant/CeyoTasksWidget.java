package si.ceyo.app.assistant;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Paint;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;
import si.ceyo.app.R;

/** Home-screen daily checklist stored on the phone: add with +, tick to finish, "Plan" asks Ceyo to order the day. */
public class CeyoTasksWidget extends AppWidgetProvider {
    static final String TOGGLE = "si.ceyo.app.TASK_TOGGLE";
    static final int MAX = 4;
    static final int[][] ROWS = { { R.id.k_r0, R.id.k_c0, R.id.k_t0 }, { R.id.k_r1, R.id.k_c1, R.id.k_t1 }, { R.id.k_r2, R.id.k_c2, R.id.k_t2 }, { R.id.k_r3, R.id.k_c3, R.id.k_t3 } };

    static JSONArray load(Context c) { try { return new JSONArray(Routines.prefs(c).getString("w_tasks", "[]")); } catch (Exception e) { return new JSONArray(); } }
    static void save(Context c, JSONArray a) { Routines.prefs(c).edit().putString("w_tasks", a.toString()).apply(); refresh(c); }

    /** Adds a task at the top; finished tasks beyond the list size are dropped first. */
    public static void add(Context c, String text) {
        String t = text == null ? "" : text.trim(); if (t.isEmpty()) return;
        if (t.length() > 120) t = t.substring(0, 120);
        JSONArray old = load(c), next = new JSONArray();
        try { next.put(new JSONObject().put("t", t).put("d", false)); } catch (Exception ignored) { }
        for (int i = 0; i < old.length(); i++) if (!old.optJSONObject(i).optBoolean("d")) next.put(old.optJSONObject(i));
        for (int i = 0; i < old.length() && next.length() < 20; i++) if (old.optJSONObject(i).optBoolean("d")) next.put(old.optJSONObject(i));
        save(c, next);
    }

    static void refresh(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, CeyoTasksWidget.class));
        if (ids.length > 0) new CeyoTasksWidget().onUpdate(c, m, ids);
    }

    @Override public void onReceive(Context c, Intent in) {
        if (TOGGLE.equals(in.getAction())) {
            JSONArray a = load(c); int i = in.getIntExtra("i", -1);
            JSONObject o = a.optJSONObject(i);
            if (o != null) {
                try { o.put("d", !o.optBoolean("d")); } catch (Exception ignored) { }
                if (o.optBoolean("d")) { // finished tasks drop to the bottom; cleared after 20
                    JSONArray next = new JSONArray();
                    for (int k = 0; k < a.length(); k++) if (k != i) next.put(a.optJSONObject(k));
                    next.put(o); a = next;
                }
                save(c, a);
            }
            return;
        }
        super.onReceive(c, in);
    }

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        JSONArray a = load(c); int open = 0; StringBuilder list = new StringBuilder();
        for (int i = 0; i < a.length(); i++) if (!a.optJSONObject(i).optBoolean("d")) { open++; list.append("- ").append(a.optJSONObject(i).optString("t")).append('\n'); }
        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.ceyo_tasks_widget);
            v.setTextViewText(R.id.k_count, a.length() == 0 ? "Nothing planned" : open == 0 ? "All done" : open + (open == 1 ? " task left" : " tasks left"));
            v.setViewVisibility(R.id.k_empty, a.length() == 0 ? View.VISIBLE : View.GONE);
            v.setViewVisibility(R.id.k_list, a.length() == 0 ? View.GONE : View.VISIBLE);
            for (int r = 0; r < MAX; r++) {
                JSONObject o = a.optJSONObject(r);
                if (o == null) { v.setViewVisibility(ROWS[r][0], View.INVISIBLE); continue; }
                boolean done = o.optBoolean("d");
                v.setViewVisibility(ROWS[r][0], View.VISIBLE);
                v.setTextViewText(ROWS[r][2], o.optString("t"));
                v.setTextColor(ROWS[r][2], done ? 0x66FFFFFF : 0xFFFFFFFF);
                v.setInt(ROWS[r][2], "setPaintFlags", done ? Paint.STRIKE_THRU_TEXT_FLAG | Paint.ANTI_ALIAS_FLAG : Paint.ANTI_ALIAS_FLAG);
                v.setImageViewResource(ROWS[r][1], done ? R.drawable.ic_widget_check_on : R.drawable.ic_widget_check_off);
                Intent t = new Intent(c, CeyoTasksWidget.class).setAction(TOGGLE).putExtra("i", r);
                v.setOnClickPendingIntent(ROWS[r][0], PendingIntent.getBroadcast(c, 600 + r, t, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            }
            Intent add = new Intent(c, CeyoTaskInputActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
            v.setOnClickPendingIntent(R.id.k_add, PendingIntent.getActivity(c, 610, add, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            v.setOnClickPendingIntent(R.id.k_empty, PendingIntent.getActivity(c, 611, add, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            v.setOnClickPendingIntent(R.id.k_plan, CeyoToolsWidget.tool(c, "plan", 612));
            m.updateAppWidget(id, v);
        }
    }
}
