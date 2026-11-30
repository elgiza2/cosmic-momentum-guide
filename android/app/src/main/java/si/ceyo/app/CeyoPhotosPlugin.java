package si.ceyo.app;

import android.Manifest;
import android.content.ContentUris;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Size;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/** Gallery access is user-triggered, bounded and compatible with Android's selected-photo grant. */
@CapacitorPlugin(name = "CeyoPhotos", permissions = {
    @Permission(alias = "images", strings = {"android.permission.READ_MEDIA_IMAGES", "android.permission.READ_MEDIA_VISUAL_USER_SELECTED"}),
    @Permission(alias = "legacy", strings = {Manifest.permission.READ_EXTERNAL_STORAGE})
})
public class CeyoPhotosPlugin extends Plugin {
    private boolean allowed() {
        return Build.VERSION.SDK_INT >= 33
            ? getContext().checkSelfPermission("android.permission.READ_MEDIA_IMAGES") == PackageManager.PERMISSION_GRANTED
                || (Build.VERSION.SDK_INT >= 34 && getContext().checkSelfPermission("android.permission.READ_MEDIA_VISUAL_USER_SELECTED") == PackageManager.PERMISSION_GRANTED)
            : getContext().checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED;
    }
    @PluginMethod public void recentPhotos(PluginCall call) {
        if (!allowed()) { requestPermissionForAlias(Build.VERSION.SDK_INT >= 33 ? "images" : "legacy", call, "photosPermission"); return; }
        readRecent(call);
    }
    @PermissionCallback private void photosPermission(PluginCall call) {
        if (!allowed()) { JSObject empty = new JSObject(); empty.put("photos", new JSArray()); call.resolve(empty); return; }
        readRecent(call);
    }
    private void readRecent(PluginCall call) {
        getBridge().execute(() -> {
            JSArray photos = new JSArray();
            int limit = Math.max(1, Math.min(12, call.getInt("limit", 12)));
            try (Cursor cursor = getContext().getContentResolver().query(MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                new String[]{MediaStore.Images.Media._ID, MediaStore.Images.Media.DISPLAY_NAME}, null, null, MediaStore.Images.Media.DATE_ADDED + " DESC")) {
                while (cursor != null && cursor.moveToNext() && photos.length() < limit) {
                    long id = cursor.getLong(0); Uri uri = ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id);
                    Bitmap thumb = Build.VERSION.SDK_INT >= 29 ? getContext().getContentResolver().loadThumbnail(uri, new Size(320, 320), null)
                        : MediaStore.Images.Thumbnails.getThumbnail(getContext().getContentResolver(), id, MediaStore.Images.Thumbnails.MINI_KIND, null);
                    if (thumb == null) continue;
                    ByteArrayOutputStream out = new ByteArrayOutputStream(); thumb.compress(Bitmap.CompressFormat.JPEG, 75, out); thumb.recycle();
                    JSObject p = new JSObject(); p.put("id", String.valueOf(id)); p.put("uri", uri.toString()); p.put("name", cursor.getString(1));
                    p.put("dataUrl", "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)); photos.put(p);
                }
                JSObject result = new JSObject(); result.put("photos", photos); call.resolve(result);
            } catch (Exception e) { call.reject("Could not read permitted photos"); }
        });
    }
    @PluginMethod public void readPhoto(PluginCall call) {
        String raw = call.getString("uri", ""); Uri uri = Uri.parse(raw);
        if (!allowed() || !"content".equals(uri.getScheme()) || !"media".equals(uri.getAuthority()) || !raw.contains("/images/media/")) {
            call.reject("Photo access is not permitted"); return;
        }
        getBridge().execute(() -> {
            try (InputStream in = getContext().getContentResolver().openInputStream(uri); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                if (in == null) { call.reject("Photo not found"); return; }
                byte[] buffer = new byte[8192]; int count;
                while ((count = in.read(buffer)) != -1) { if (out.size() + count > 20 * 1024 * 1024) { call.reject("Photo exceeds 20 MB"); return; } out.write(buffer, 0, count); }
                String mime = getContext().getContentResolver().getType(uri);
                JSObject result = new JSObject(); result.put("dataUrl", "data:" + (mime == null ? "image/jpeg" : mime) + ";base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)); call.resolve(result);
            } catch (Exception e) { call.reject("Could not attach that photo"); }
        });
    }
}