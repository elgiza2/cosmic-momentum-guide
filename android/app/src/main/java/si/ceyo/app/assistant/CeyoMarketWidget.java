package si.ceyo.app.assistant;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.widget.RemoteViews;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONObject;
import si.ceyo.app.R;

/** Crypto prices (BTC, ETH, SOL, TON) with 24h change from CoinGecko's public API; last result is cached for offline. */
public class CeyoMarketWidget extends AppWidgetProvider {
    static final String[][] COINS = { {"bitcoin", "BTC"}, {"ethereum", "ETH"}, {"solana", "SOL"}, {"the-open-network", "TON"} };

    static String price(double p) { return p >= 100 ? String.format(Locale.US, "$%,.0f", p) : String.format(Locale.US, "$%.2f", p); }

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        draw(c, m, ids);
        final PendingResult done = goAsync();
        new Thread(() -> {
            try {
                HttpURLConnection h = (HttpURLConnection) new URL("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,the-open-network&vs_currencies=usd&include_24hr_change=true").openConnection();
                h.setConnectTimeout(8000); h.setReadTimeout(8000);
                StringBuilder s = new StringBuilder();
                try (BufferedReader r = new BufferedReader(new InputStreamReader(h.getInputStream()))) { String l; while ((l = r.readLine()) != null) s.append(l); }
                JSONObject o = new JSONObject(s.toString());
                if (o.length() > 0) Routines.prefs(c).edit().putString("m_json", o.toString()).putLong("m_at", System.currentTimeMillis()).apply();
            } catch (Exception ignored) { /* keep last cached prices */ }
            draw(c, m, m.getAppWidgetIds(new ComponentName(c, CeyoMarketWidget.class)));
            done.finish();
        }).start();
    }

    static final int[][] ROWS = {
        { R.id.m_s0, R.id.m_p0, R.id.m_a0, R.id.m_c0 }, { R.id.m_s1, R.id.m_p1, R.id.m_a1, R.id.m_c1 },
        { R.id.m_s2, R.id.m_p2, R.id.m_a2, R.id.m_c2 }, { R.id.m_s3, R.id.m_p3, R.id.m_a3, R.id.m_c3 } };

    static void draw(Context c, AppWidgetManager m, int[] ids) {
        SharedPreferences p = Routines.prefs(c);
        long at = p.getLong("m_at", 0);
        JSONObject o; try { o = new JSONObject(p.getString("m_json", "{}")); } catch (Exception e) { o = new JSONObject(); }
        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.ceyo_market_widget);
            for (int r = 0; r < COINS.length; r++) {
                int[] row = ROWS[r]; JSONObject x = o.optJSONObject(COINS[r][0]);
                v.setTextViewText(row[0], COINS[r][1]);
                if (x == null) { v.setTextViewText(row[1], "--"); v.setTextViewText(row[3], ""); v.setImageViewResource(row[2], android.R.color.transparent); continue; }
                double ch = x.optDouble("usd_24h_change", 0); boolean up = ch >= 0;
                v.setTextViewText(row[1], price(x.optDouble("usd", 0)));
                v.setImageViewResource(row[2], up ? R.drawable.ic_widget_up : R.drawable.ic_widget_down);
                v.setTextViewText(row[3], String.format(Locale.US, "%.1f%%", Math.abs(ch)));
                v.setTextColor(row[3], up ? 0xFF34E39B : 0xFFFF5C7A);
            }
            v.setTextViewText(R.id.m_time, at == 0 ? "Updating" : new SimpleDateFormat("HH:mm", Locale.US).format(new Date(at)));
            v.setOnClickPendingIntent(R.id.m_ask, CeyoIntents.open(c, "/?ceyoSend=0&ceyoPrompt=" + Uri.encode("Give me a quick market outlook for BTC, ETH, SOL and TON today."), 501));
            v.setOnClickPendingIntent(R.id.m_root, CeyoIntents.open(c, "/wallet", 502));
            m.updateAppWidget(id, v);
        }
    }
}
