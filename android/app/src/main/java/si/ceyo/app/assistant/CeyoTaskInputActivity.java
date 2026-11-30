package si.ceyo.app.assistant;

import android.app.Activity;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.Gravity;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * Small glass sheet over the home screen to add a task to the Today widget without opening the app.
 * It sits in the upper part of the screen, so the keyboard can never cover the field (Android 15+
 * draws edge-to-edge and no longer resizes translucent windows for the keyboard).
 */
public class CeyoTaskInputActivity extends Activity {
    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout root = new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL); root.setGravity(Gravity.TOP | Gravity.CENTER_HORIZONTAL);
        root.setBackgroundColor(0x99000000);
        root.setOnClickListener(v -> finish());
        root.setOnApplyWindowInsetsListener((v, insets) -> { v.setPadding(0, insets.getSystemWindowInsetTop() + dp(72), 0, 0); return insets; });
        LinearLayout card = new LinearLayout(this); card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(18), dp(14), dp(14), dp(14)); card.setClickable(true);
        GradientDrawable bg = new GradientDrawable(); bg.setColor(0xF2141418); bg.setStroke(dp(1), 0x25FFFFFF); bg.setCornerRadius(dp(26)); card.setBackground(bg);
        TextView title = new TextView(this); title.setText("Add to Today"); title.setTextColor(0xB3FFFFFF); title.setTextSize(13);
        card.addView(title);
        LinearLayout row = new LinearLayout(this); row.setOrientation(LinearLayout.HORIZONTAL); row.setGravity(Gravity.CENTER_VERTICAL);
        EditText input = new EditText(this); input.setHint("New task"); input.setTextColor(0xFFFFFFFF); input.setHintTextColor(0x80FFFFFF); input.setTextSize(17);
        input.setBackground(null); input.setSingleLine(true); input.setImeOptions(EditorInfo.IME_ACTION_DONE); input.setPadding(0, dp(8), dp(8), dp(8));
        TextView add = new TextView(this); add.setText("Add"); add.setTextColor(0xFF000000); add.setTextSize(14); add.setGravity(Gravity.CENTER);
        GradientDrawable pill = new GradientDrawable(); pill.setColor(0xFFFFFFFF); pill.setCornerRadius(dp(20)); add.setBackground(pill); add.setPadding(dp(18), dp(9), dp(18), dp(9));
        Runnable save = () -> { String text = input.getText().toString().trim(); if (text.isEmpty()) { input.setError("Enter a task"); return; } CeyoTasksWidget.add(this, text); finish(); };
        add.setOnClickListener(v -> save.run());
        input.setOnEditorActionListener((v, id, e) -> { if (id != EditorInfo.IME_ACTION_DONE) return false; save.run(); return true; });
        row.addView(input, new LinearLayout.LayoutParams(0, -2, 1)); row.addView(add);
        card.addView(row);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2); lp.setMargins(dp(14), 0, dp(14), 0);
        root.addView(card, lp);
        setContentView(root);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE | WindowManager.LayoutParams.SOFT_INPUT_ADJUST_PAN);
        input.requestFocus();
        input.postDelayed(() -> { InputMethodManager im = getSystemService(InputMethodManager.class); if (im != null) im.showSoftInput(input, InputMethodManager.SHOW_IMPLICIT); }, 150);
    }
}
