package si.ceyo.app.assistant;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.net.Uri;
import android.widget.RemoteViews;
import si.ceyo.app.R;

/** Quick tools: voice memo, scan text from a photo, read a link, plan daily tasks — each works in a small sheet without opening the app. */
public class CeyoToolsWidget extends AppWidgetProvider {
    static String prompt(String text) { return "/?ceyoSend=0&ceyoPrompt=" + Uri.encode(text); }

    /** Each tool opens a small sheet over the home screen, never the full app. */
    static android.app.PendingIntent tool(Context c, String name, int code) {
        android.content.Intent i = new android.content.Intent(c, CeyoQuickToolActivity.class).putExtra(CeyoQuickToolActivity.EXTRA_TOOL, name)
            .addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK | android.content.Intent.FLAG_ACTIVITY_CLEAR_TASK);
        return android.app.PendingIntent.getActivity(c, code, i, android.app.PendingIntent.FLAG_UPDATE_CURRENT | android.app.PendingIntent.FLAG_IMMUTABLE);
    }

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.ceyo_tools_widget);
            v.setOnClickPendingIntent(R.id.t_memo, android.app.PendingIntent.getActivity(c, 401, new android.content.Intent(c, CeyoMemoActivity.class), android.app.PendingIntent.FLAG_UPDATE_CURRENT | android.app.PendingIntent.FLAG_IMMUTABLE));
            v.setOnClickPendingIntent(R.id.t_scan, tool(c, "scan", 402));
            v.setOnClickPendingIntent(R.id.t_link, tool(c, "link", 403));
            v.setOnClickPendingIntent(R.id.t_tasks, tool(c, "plan", 404));
            m.updateAppWidget(id, v);
        }
    }
}
