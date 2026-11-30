package si.ceyo.app.assistant;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.media.MediaPlayer;
import android.media.MediaRecorder;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.*;
import java.io.File;
import java.util.Arrays;

/** Private, on-phone recordings and playback; no network or launch of the web workspace. */
public class CeyoMemoActivity extends Activity {
    private MediaRecorder recorder; private MediaPlayer player; private File output;
    private Button record; private LinearLayout list; private TextView status;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout root = new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL); root.setPadding(40, 40, 40, 40); root.setGravity(Gravity.CENTER); root.setBackgroundColor(0xF2141418);
        status = new TextView(this); status.setText("Voice memos"); status.setTextColor(0xFFFFFFFF); status.setTextSize(20); root.addView(status);
        record = new Button(this); record.setText("Record"); root.addView(record);
        record.setOnClickListener(v -> { if (recorder != null) stop(); else if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 92); else start(); });
        ScrollView scroll = new ScrollView(this); list = new LinearLayout(this); list.setOrientation(LinearLayout.VERTICAL); scroll.addView(list); root.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));
        Button close = new Button(this); close.setText("Close"); close.setOnClickListener(v -> finish()); root.addView(close); setContentView(root); refresh();
    }
    private File folder() { File f = new File(getFilesDir(), "voice-memos"); f.mkdirs(); return f; }
    private void start() {
        try {
            if (player != null) { player.release(); player = null; }
            output = new File(folder(), "memo-" + System.currentTimeMillis() + ".m4a");
            recorder = new MediaRecorder(); recorder.setAudioSource(MediaRecorder.AudioSource.MIC); recorder.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
            recorder.setAudioEncoder(MediaRecorder.AudioEncoder.AAC); recorder.setOutputFile(output.getPath()); recorder.setMaxDuration(30 * 60 * 1000);
            recorder.setOnInfoListener((r, what, extra) -> { if (what == MediaRecorder.MEDIA_RECORDER_INFO_MAX_DURATION_REACHED) stop(); });
            recorder.prepare(); recorder.start(); record.setText("Save recording"); status.setText("Recording…");
        } catch (Exception e) { if (recorder != null) recorder.release(); recorder = null; if (output != null) output.delete(); status.setText("Could not start recording"); }
    }
    private void stop() {
        if (recorder == null) return;
        try { recorder.stop(); status.setText("Recording saved on this phone"); } catch (Exception e) { if (output != null) output.delete(); status.setText("Recording was too short"); }
        recorder.release(); recorder = null; record.setText("Record"); refresh();
    }
    private void refresh() {
        list.removeAllViews(); File[] files = folder().listFiles((dir, name) -> name.endsWith(".m4a")); if (files == null) return;
        Arrays.sort(files, (a,b) -> Long.compare(b.lastModified(), a.lastModified()));
        for (File f : files) {
            Button play = new Button(this); play.setText(java.text.DateFormat.getDateTimeInstance().format(new java.util.Date(f.lastModified())));
            play.setOnClickListener(v -> { try { if (player != null) player.release(); player = new MediaPlayer(); player.setDataSource(f.getPath()); player.prepare(); player.start(); status.setText("Playing memo"); } catch (Exception e) { status.setText("Could not play this memo"); } }); list.addView(play);
        }
    }
    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) { super.onRequestPermissionsResult(code, p, r); if (code == 92 && r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) start(); else status.setText("Microphone access was not granted"); }
    @Override public void onPause() { stop(); if (player != null) { player.release(); player = null; } super.onPause(); }
}