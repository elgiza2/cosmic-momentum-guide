package si.ceyo.app.assistant;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.text.method.ScrollingMovementMethod;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Home-screen tools that work over whatever is on screen, without opening the full app:
 * "link" summarizes a pasted link, "scan" reads text from a photo on the phone (on-device),
 * "plan" orders the Today checklist. Answers can be copied or shared.
 */
public class CeyoQuickToolActivity extends Activity {
    public static final String EXTRA_TOOL = "tool";
    private static final int PICK = 71, CAMERA = 72;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private String tool;
    private LinearLayout card, actions;
    private EditText input;
    private TextView result, status;
    private ProgressBar spinner;
    private Uri cameraUri;
    private boolean clipboardRead;

    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        tool = String.valueOf(getIntent().getStringExtra(EXTRA_TOOL));
        if (!"link".equals(tool) && !"scan".equals(tool) && !"plan".equals(tool)) tool = "link";
        LinearLayout root = new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL); root.setGravity(Gravity.TOP | Gravity.CENTER_HORIZONTAL);
        root.setBackgroundColor(0x99000000); root.setOnClickListener(v -> finish());
        root.setOnApplyWindowInsetsListener((v, insets) -> { v.setPadding(0, insets.getSystemWindowInsetTop() + dp(48), 0, insets.getSystemWindowInsetBottom() + dp(16)); return insets; });
        card = new LinearLayout(this); card.setOrientation(LinearLayout.VERTICAL); card.setClickable(true);
        card.setPadding(dp(18), dp(16), dp(18), dp(14));
        GradientDrawable bg = new GradientDrawable(); bg.setColor(0xF2141418); bg.setStroke(dp(1), 0x25FFFFFF); bg.setCornerRadius(dp(26)); card.setBackground(bg);
        TextView title = new TextView(this); title.setTextColor(0xFFFFFFFF); title.setTextSize(17);
        title.setText("link".equals(tool) ? "Read a link" : "scan".equals(tool) ? "Scan text" : "Plan my day");
        card.addView(title);
        status = new TextView(this); status.setTextColor(0xA6FFFFFF); status.setTextSize(13); status.setPadding(0, dp(4), 0, dp(8));
        card.addView(status);
        input = new EditText(this); input.setTextColor(0xFFFFFFFF); input.setHintTextColor(0x80FFFFFF); input.setTextSize(15);
        GradientDrawable field = new GradientDrawable(); field.setColor(0x14FFFFFF); field.setCornerRadius(dp(16)); input.setBackground(field);
        input.setPadding(dp(14), dp(10), dp(14), dp(10));
        spinner = new ProgressBar(this); spinner.setVisibility(View.GONE);
        result = new TextView(this); result.setTextColor(0xFFFFFFFF); result.setTextSize(15); result.setTextIsSelectable(true);
        result.setLineSpacing(0, 1.15f); result.setMovementMethod(new ScrollingMovementMethod());
        ScrollView scroll = new ScrollView(this); scroll.addView(result);
        actions = new LinearLayout(this); actions.setOrientation(LinearLayout.HORIZONTAL); actions.setGravity(Gravity.END); actions.setPadding(0, dp(12), 0, 0);
        if ("link".equals(tool)) {
            input.setHint("Paste a link"); input.setSingleLine(true);
            status.setText("Get the key points of any page in seconds.");
            card.addView(input, new LinearLayout.LayoutParams(-1, -2));
            button("Summarize", true, v -> run(input.getText().toString()));
        } else if ("plan".equals(tool)) {
            String tasks = openTasks();
            input.setHint("What do you need to do today?"); input.setMinLines(2);
            if (!tasks.isEmpty()) input.setText(tasks);
            status.setText(tasks.isEmpty() ? "List your tasks and Ceyo orders your day." : "From your Today checklist:");
            card.addView(input, new LinearLayout.LayoutParams(-1, -2));
            button("Plan", true, v -> run(input.getText().toString()));
        } else {
            status.setText("Read text from a photo. Works offline, on this phone.");
            button("Photo", false, v -> pick());
            button("Camera", true, v -> camera());
        }
        card.addView(spinner, new LinearLayout.LayoutParams(-2, -2));
        LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(-1, -2); sp.topMargin = dp(8);
        card.addView(scroll, sp);
        scroll.getLayoutParams().height = LinearLayout.LayoutParams.WRAP_CONTENT;
        result.setMaxHeight(Math.round(getResources().getDisplayMetrics().heightPixels * 0.5f));
        card.addView(actions);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2); lp.setMargins(dp(14), 0, dp(14), 0);
        root.addView(card, lp);
        setContentView(root);
        if (!"scan".equals(tool)) {
            getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE | WindowManager.LayoutParams.SOFT_INPUT_ADJUST_PAN);
            input.requestFocus();
        }
    }

    /** Android only lets the focused app read the clipboard, so a copied link is offered once the sheet has focus. */
    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (!focus || clipboardRead || !"link".equals(tool) || input.getText().length() > 0) return;
        clipboardRead = true;
        try {
            ClipboardManager cm = getSystemService(ClipboardManager.class);
            ClipData clip = cm == null ? null : cm.getPrimaryClip();
            CharSequence t = clip == null || clip.getItemCount() == 0 ? null : clip.getItemAt(0).coerceToText(this);
            if (t != null && t.toString().matches("(?s).*https?://\\S+.*") && t.length() < 2000) input.setText(t.toString().trim());
        } catch (Exception ignored) { }
    }

    private void button(String label, boolean primary, View.OnClickListener click) {
        TextView v = new TextView(this); v.setText(label); v.setTextSize(14); v.setGravity(Gravity.CENTER);
        v.setTextColor(primary ? 0xFF000000 : 0xFFFFFFFF);
        GradientDrawable pill = new GradientDrawable(); pill.setColor(primary ? 0xFFFFFFFF : 0x1FFFFFFF); pill.setCornerRadius(dp(20)); v.setBackground(pill);
        v.setPadding(dp(18), dp(9), dp(18), dp(9)); v.setOnClickListener(click);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2); lp.setMarginStart(dp(8));
        actions.addView(v, lp);
    }

    private void showResult(String text) {
        spinner.setVisibility(View.GONE); result.setText(text);
        actions.removeAllViews();
        button("Copy", false, v -> {
            ClipboardManager cm = getSystemService(ClipboardManager.class);
            if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Ceyo", result.getText()));
            android.widget.Toast.makeText(this, "Copied", android.widget.Toast.LENGTH_SHORT).show();
        });
        button("Share", false, v -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, result.getText().toString()), "Share")));
        button("Done", true, v -> finish());
    }

    private void fail(String text) {
        spinner.setVisibility(View.GONE); status.setText(text);
        actions.setVisibility(View.VISIBLE);
    }

    private String openTasks() {
        JSONArray a = CeyoTasksWidget.load(this); StringBuilder s = new StringBuilder();
        for (int i = 0; i < a.length(); i++) { JSONObject o = a.optJSONObject(i); if (o != null && !o.optBoolean("d")) s.append("- ").append(o.optString("t")).append('\n'); }
        return s.toString().trim();
    }

    private void run(String text) {
        String value = text == null ? "" : text.trim();
        if (value.isEmpty()) { input.setError("link".equals(tool) ? "Paste a link" : "Add at least one task"); return; }
        if (value.length() > 8000) value = value.substring(0, 8000);
        callServer("link".equals(tool) ? "link" : "plan".equals(tool) ? "plan" : "text", value);
    }

    private void callServer(String kind, String value) {
        if (!CeyoVoiceSession.hasSession(this)) { fail("Open Ceyo once while signed in, then these tools work from your home screen."); return; }
        actions.setVisibility(View.GONE); spinner.setVisibility(View.VISIBLE);
        status.setText("link".equals(kind) ? "Reading the page…" : "Thinking…");
        new Thread(() -> {
            String error = "Ceyo is unavailable right now. Please try again.", answer = null;
            try {
                String bearer = CeyoVoiceSession.token(this);
                if (bearer.isEmpty()) error = "Open Ceyo once to reconnect your session.";
                else {
                    HttpURLConnection h = (HttpURLConnection) new URL("https://" + MegsyBridge.TRUSTED_HOST + "/api/quick-tool").openConnection();
                    h.setRequestMethod("POST"); h.setConnectTimeout(10000); h.setReadTimeout(60000); h.setDoOutput(true);
                    h.setRequestProperty("Authorization", "Bearer " + bearer); h.setRequestProperty("Content-Type", "application/json");
                    JSONObject body = new JSONObject().put("tool", kind).put("input", value).put("operationId", UUID.randomUUID().toString());
                    try (OutputStream o = h.getOutputStream()) { o.write(body.toString().getBytes(StandardCharsets.UTF_8)); }
                    int code = h.getResponseCode();
                    InputStream in = code < 400 ? h.getInputStream() : h.getErrorStream();
                    ByteArrayOutputStream out = new ByteArrayOutputStream();
                    if (in != null) try (InputStream s = in) { byte[] buf = new byte[4096]; int n; while ((n = s.read(buf)) != -1 && out.size() < 262144) out.write(buf, 0, n); }
                    JSONObject r; try { r = new JSONObject(out.toString("UTF-8")); } catch (Exception e) { r = new JSONObject(); }
                    if (code == 401) { CeyoVoiceSession.expireAccess(this); error = "Open Ceyo once to reconnect your session."; }
                    else if (code == 200 && !r.optString("text").isEmpty()) answer = r.optString("text");
                    else if (!r.optString("error").isEmpty()) error = r.optString("error");
                }
            } catch (Exception e) { error = "No connection. Check your internet and try again."; }
            final String a = answer, err = error;
            ui.post(() -> { if (isFinishing()) return; if (a != null) { status.setText(""); showResult(a); } else fail(err); });
        }, "ceyo-quick-tool").start();
    }

    private void pick() {
        Intent i = Build.VERSION.SDK_INT >= 33 ? new Intent(MediaStore.ACTION_PICK_IMAGES) : new Intent(Intent.ACTION_GET_CONTENT).setType("image/*");
        try { startActivityForResult(i, PICK); } catch (Exception e) { fail("No photo picker is available on this phone."); }
    }

    private void camera() {
        try {
            File f = new File(getCacheDir(), "scan-" + System.currentTimeMillis() + ".jpg");
            cameraUri = androidx.core.content.FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", f);
            Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, cameraUri).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            startActivityForResult(i, CAMERA);
        } catch (Exception e) { fail("The camera could not be opened."); }
    }

    @Override protected void onActivityResult(int code, int res, Intent data) {
        super.onActivityResult(code, res, data);
        if (res != RESULT_OK) return;
        Uri uri = code == CAMERA ? cameraUri : data == null ? null : data.getData();
        if (uri == null) return;
        recognize(uri);
    }

    /** On-device text recognition (ML Kit, Latin script); nothing leaves the phone unless the user asks for a clean-up. */
    private void recognize(Uri uri) {
        actions.setVisibility(View.GONE); spinner.setVisibility(View.VISIBLE); status.setText("Reading text…");
        try {
            com.google.mlkit.vision.common.InputImage image = com.google.mlkit.vision.common.InputImage.fromFilePath(this, uri);
            com.google.mlkit.vision.text.TextRecognizer recognizer = com.google.mlkit.vision.text.TextRecognition.getClient(com.google.mlkit.vision.text.latin.TextRecognizerOptions.DEFAULT_OPTIONS);
            recognizer.process(image).addOnSuccessListener(text -> {
                String found = text.getText().trim();
                if (found.isEmpty()) { fail("No text found in that photo."); actions.removeAllViews(); button("Photo", false, v -> pick()); button("Camera", true, v -> camera()); return; }
                status.setText("Text found");
                showResult(found);
                button("Clean up", false, v -> callServer("text", result.getText().toString()));
            }).addOnFailureListener(e -> fail("The text could not be read. Try a clearer photo."))
              .addOnCompleteListener(t -> recognizer.close());
        } catch (Exception e) { fail("That photo could not be opened."); }
    }
}
