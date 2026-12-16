package com.xttech.app;

import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.text.TextUtils;
import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/**
 * Lưu tệp đã tải (từ tin nhắn chat) vào thư mục Tải xuống của máy và mở tệp đó (cùng tên hàm với plugin iOS `NativeFile`).
 *
 * Nguồn là tệp tạm trong thư mục cache của app (JS ghi bằng Filesystem), được chép sang MediaStore.Downloads
 * (Android 10+, không cần quyền). Android 9 trở xuống cần quyền ghi bộ nhớ nên báo lỗi để JS quay về khay chia sẻ.
 */
@CapacitorPlugin(name = "NativeFile")
public class NativeFilePlugin extends Plugin {
    private static final String TAG = "NativeFilePlugin";
    private static final String MEDIA_PREFIX = "content://media/";

    /** Tệp nguồn phải nằm trong cache của app: không cho đọc tệp tùy ý của app/máy. */
    private File resolveCacheFile(String path) throws IOException {
        if (TextUtils.isEmpty(path)) throw new IOException("Thiếu đường dẫn");
        Uri uri = Uri.parse(path);
        String raw = "file".equals(uri.getScheme()) ? uri.getPath() : path;
        if (raw == null) throw new IOException("Đường dẫn không hợp lệ");
        File file = new File(raw).getCanonicalFile();
        String cacheRoot = getContext().getCacheDir().getCanonicalPath() + File.separator;
        if (!file.getPath().startsWith(cacheRoot) || !file.isFile()) throw new IOException("Tệp không hợp lệ");
        return file;
    }

    private static String safeName(String name, String fallback) {
        if (name == null) return fallback;
        String cleaned = name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").trim();
        return cleaned.isEmpty() ? fallback : cleaned;
    }

    @PluginMethod
    public void saveToDownloads(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            call.reject("Android 9 trở xuống chưa hỗ trợ lưu trực tiếp", "unsupported");
            return;
        }
        File source;
        try {
            source = resolveCacheFile(call.getString("path"));
        } catch (IOException e) {
            call.reject("Không tìm thấy tệp cần lưu");
            return;
        }
        String name = safeName(call.getString("name"), source.getName());
        String mime = call.getString("mimeType", "application/octet-stream");

        ContentResolver cr = getContext().getContentResolver();
        ContentValues values = new ContentValues();
        values.put(MediaStore.Downloads.DISPLAY_NAME, name);
        values.put(MediaStore.Downloads.MIME_TYPE, mime);
        values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
        values.put(MediaStore.Downloads.IS_PENDING, 1);
        Uri target = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
        if (target == null) {
            call.reject("Không tạo được tệp trong Tải xuống");
            return;
        }
        try (InputStream in = new FileInputStream(source); OutputStream out = cr.openOutputStream(target)) {
            if (out == null) throw new IOException("Không mở được tệp đích");
            byte[] buffer = new byte[64 * 1024];
            int read;
            while ((read = in.read(buffer)) > 0) out.write(buffer, 0, read);
        } catch (IOException e) {
            Log.w(TAG, "Chép tệp vào Tải xuống lỗi", e);
            cr.delete(target, null, null);
            call.reject("Không lưu được tệp");
            return;
        }
        ContentValues done = new ContentValues();
        done.put(MediaStore.Downloads.IS_PENDING, 0);
        cr.update(target, done, null, null);

        JSObject ret = new JSObject();
        ret.put("uri", target.toString());
        ret.put("name", name);
        call.resolve(ret);
    }

    /** Mở tệp đã lưu bằng ứng dụng phù hợp của máy. */
    @PluginMethod
    public void openFile(PluginCall call) {
        String uriText = call.getString("uri", "");
        if (uriText == null || !uriText.startsWith(MEDIA_PREFIX)) {
            call.reject("Đường dẫn không hợp lệ");
            return;
        }
        Intent view = new Intent(Intent.ACTION_VIEW);
        view.setDataAndType(Uri.parse(uriText), call.getString("mimeType", "*/*"));
        view.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getContext().startActivity(view);
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.reject("Máy chưa có ứng dụng mở loại tệp này");
        }
    }
}
