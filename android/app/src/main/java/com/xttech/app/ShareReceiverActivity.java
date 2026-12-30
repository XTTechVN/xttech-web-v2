package com.xttech.app;

import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ProviderInfo;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.OpenableColumns;
import android.util.Log;
import android.view.Gravity;
import android.webkit.MimeTypeMap;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.annotation.Nullable;
import androidx.core.content.IntentCompat;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

/**
 * Đích của bảng "Chia sẻ" (SEND / SEND_MULTIPLE). Chép tệp vào `cache/xt-share` khi quyền `content://` còn hiệu lực,
 * ghi danh sách chờ rồi mới mở app; không đụng tới intent của MainActivity (singleTask, đang lo cuộc gọi).
 * Chỉ Back mới hủy việc chép: hệ thống hủy màn này (người dùng chuyển app) thì vẫn chép xong và giữ tệp chờ.
 */
public class ShareReceiverActivity extends ComponentActivity {
    private static final String TAG = "ShareReceiver";
    /** Trùng MAX_STAGED ở web */
    private static final int MAX_FILES = 10;
    /** Trùng CHAT_FILE_MAX_BYTES ở web (200MB trừ 16 byte mã xác thực khi mã hóa) */
    private static final long MAX_BYTES = 200L * 1024 * 1024 - 16;
    /** Chừa lại cho máy sau khi chép */
    private static final long FREE_MARGIN_BYTES = 50L * 1024 * 1024;
    private static final int MAX_NAME = 200;

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final String batchId = UUID.randomUUID().toString();
    private volatile boolean cancelled = false;
    private boolean published = false;
    private boolean resumed = false;

    private static final class Skipped {
        int tooLarge;
        int overLimit;
        int unreadable;
    }

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Intent intent = getIntent();
        // Mở lại từ "Gần đây" hoặc bị hệ thống dựng lại: quyền đọc tệp đã hết và không phải người dùng muốn chia sẻ lần nữa
        if (savedInstanceState != null || (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) {
            finish();
            return;
        }
        List<Uri> uris = sharedUris(intent);
        if (uris.isEmpty()) {
            Toast.makeText(this, "Không có tệp để gửi", Toast.LENGTH_SHORT).show();
            finish();
            return;
        }
        setFinishOnTouchOutside(false);
        showProgress();
        // Qua dispatcher của androidx: Android 16 không còn gọi onBackPressed
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                cancelled = true;
                if (published) ShareInbox.clear(getApplicationContext(), batchId);
                finish();
            }
        });
        String fallbackType = intent.getType();
        new Thread(() -> copyAll(uris, fallbackType), "xt-share-copy").start();
    }

    @Override
    protected void onResume() {
        super.onResume();
        resumed = true;
        if (published) openApp();
    }

    @Override
    protected void onPause() {
        resumed = false;
        super.onPause();
    }

    private void showProgress() {
        int pad = (int) (24 * getResources().getDisplayMetrics().density);
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(pad, pad, pad, pad);
        row.addView(new ProgressBar(this));
        TextView text = new TextView(this);
        text.setText("Đang chuẩn bị tệp...");
        text.setTextSize(16);
        text.setPadding(pad, 0, 0, 0);
        row.addView(text);
        setContentView(row);
    }

    private static List<Uri> sharedUris(Intent intent) {
        List<Uri> uris = new ArrayList<>();
        if (Intent.ACTION_SEND.equals(intent.getAction())) {
            Uri uri = IntentCompat.getParcelableExtra(intent, Intent.EXTRA_STREAM, Uri.class);
            if (uri != null) uris.add(uri);
        } else if (Intent.ACTION_SEND_MULTIPLE.equals(intent.getAction())) {
            List<Uri> list = IntentCompat.getParcelableArrayListExtra(intent, Intent.EXTRA_STREAM, Uri.class);
            if (list != null) for (Uri uri : list) if (uri != null) uris.add(uri);
        } else {
            return uris;
        }
        ClipData clip = intent.getClipData();
        if (uris.isEmpty() && clip != null) {
            for (int i = 0; i < clip.getItemCount(); i++) if (clip.getItemAt(i).getUri() != null) uris.add(clip.getItemAt(i).getUri());
        }
        return uris;
    }

    /**
     * Chỉ nhận `content://` của app khác. App ngoài có thể đẩy `file://` hoặc chính FileProvider của XTTech (mở cả
     * thư mục riêng) để lừa gửi tệp nội bộ vào chat.
     */
    private boolean isForeignContent(Uri uri) {
        if (!ContentResolver.SCHEME_CONTENT.equals(uri.getScheme())) return false;
        String authority = uri.getAuthority();
        if (authority == null) return false;
        // Dạng "0@authority" (chỉ định người dùng): ContentResolver bỏ phần trước '@'
        authority = authority.substring(authority.lastIndexOf('@') + 1);
        String own = getPackageName();
        if (authority.isEmpty() || authority.equals(own) || authority.startsWith(own + ".")) return false;
        ProviderInfo provider = getPackageManager().resolveContentProvider(authority, 0);
        return provider == null || !own.equals(provider.packageName);
    }

    private void copyAll(List<Uri> uris, @Nullable String fallbackType) {
        File dir = ShareInbox.batchDir(this, batchId);
        Skipped skipped = new Skipped();
        JSONArray files = new JSONArray();
        try {
            if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("Không tạo được thư mục tạm");
            for (Uri uri : uris) {
                if (cancelled) break;
                if (files.length() >= MAX_FILES) {
                    skipped.overLimit++;
                    continue;
                }
                if (!isForeignContent(uri)) {
                    skipped.unreadable++;
                    continue;
                }
                JSONObject file = copy(uri, dir, fallbackType, skipped);
                if (file != null) files.put(file);
            }
            JSONObject counts = new JSONObject();
            counts.put("tooLarge", skipped.tooLarge);
            counts.put("overLimit", skipped.overLimit);
            counts.put("unreadable", skipped.unreadable);
            JSONObject batch = new JSONObject();
            batch.put("id", batchId);
            batch.put("files", files);
            batch.put("skipped", counts);
            mainHandler.post(() -> finishCopy(batch));
        } catch (IOException | JSONException | RuntimeException e) {
            Log.w(TAG, "Không chuẩn bị được tệp chia sẻ", e);
            ShareInbox.deleteTree(dir);
            mainHandler.post(this::fail);
            return;
        }
        if (cancelled) ShareInbox.deleteTree(dir);
    }

    /** Chép một tệp dưới tên UUID; null nếu bị bỏ (đã đếm vào `skipped`) hoặc người dùng hủy. */
    @Nullable
    private JSONObject copy(Uri uri, File dir, @Nullable String fallbackType, Skipped skipped) throws JSONException {
        ContentResolver resolver = getContentResolver();
        String name = null;
        long declared = -1;
        String mime = null;
        try (Cursor c = resolver.query(uri, new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE }, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                if (!c.isNull(0)) name = c.getString(0);
                if (!c.isNull(1)) declared = c.getLong(1);
            }
        } catch (RuntimeException e) {
            Log.w(TAG, "Không đọc được thông tin tệp", e);
        }
        if (declared > MAX_BYTES) {
            skipped.tooLarge++;
            return null;
        }
        try {
            mime = resolver.getType(uri);
        } catch (RuntimeException e) {
            Log.w(TAG, "Không đọc được loại tệp", e);
        }
        if (mime == null && fallbackType != null && !fallbackType.contains("*")) mime = fallbackType;

        File target = new File(dir, UUID.randomUUID().toString());
        long size = 0;
        try (InputStream in = resolver.openInputStream(uri); FileOutputStream out = in == null ? null : new FileOutputStream(target)) {
            if (in == null) throw new IOException("Không mở được tệp");
            if (declared > 0 && dir.getUsableSpace() < declared + FREE_MARGIN_BYTES) throw new IOException("Máy sắp hết chỗ trống");
            byte[] buffer = new byte[64 * 1024];
            long checked = 0;
            int n;
            while ((n = in.read(buffer)) >= 0) {
                if (cancelled) return null;
                size += n;
                // Dung lượng khai báo có thể sai hoặc thiếu: đếm byte thật
                if (size > MAX_BYTES) {
                    skipped.tooLarge++;
                    target.delete();
                    return null;
                }
                out.write(buffer, 0, n);
                if (size - checked >= 8 * 1024 * 1024) {
                    checked = size;
                    if (dir.getUsableSpace() < FREE_MARGIN_BYTES) throw new IOException("Máy sắp hết chỗ trống");
                }
            }
        } catch (IOException | RuntimeException e) {
            Log.w(TAG, "Không chép được tệp", e);
            skipped.unreadable++;
            target.delete();
            return null;
        }
        String displayName = safeName(name, mime);
        if (mime == null) mime = mimeOf(displayName);
        JSONObject file = new JSONObject();
        file.put("path", target.getAbsolutePath());
        file.put("name", displayName);
        file.put("mimeType", mime);
        file.put("size", size);
        return file;
    }

    private static String mimeOf(String name) {
        String ext = name.substring(name.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        String mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
        return mime == null ? "application/octet-stream" : mime;
    }

    /** Tên hiển thị (tên trên đĩa luôn là UUID): bỏ ký tự đường dẫn, điều khiển, đảo chiều chữ và dấu chấm đầu. */
    private static String safeName(@Nullable String raw, @Nullable String mime) {
        StringBuilder clean = new StringBuilder();
        if (raw != null) {
            for (int i = 0; i < raw.length(); i++) {
                char ch = raw.charAt(i);
                boolean bidi = ch == 0x061C || ch == 0x200E || ch == 0x200F || (ch >= 0x202A && ch <= 0x202E) || (ch >= 0x2066 && ch <= 0x2069);
                if (ch != '/' && ch != '\\' && !bidi && !Character.isISOControl(ch)) clean.append(ch);
            }
        }
        String name = clean.toString().trim();
        while (name.startsWith(".")) name = name.substring(1).trim();
        String ext = mime == null ? null : MimeTypeMap.getSingleton().getExtensionFromMimeType(mime);
        if (name.isEmpty()) name = "tep";
        // Thiếu đuôi thì người nhận khó mở
        if (name.lastIndexOf('.') < 0 && ext != null) name = name + "." + ext;
        if (name.length() <= MAX_NAME) return name;
        int dot = name.lastIndexOf('.');
        String suffix = dot > 0 && name.length() - dot <= 16 ? name.substring(dot) : "";
        int keep = MAX_NAME - suffix.length();
        // Không cắt đôi một ký tự ngoài BMP (emoji)
        if (Character.isHighSurrogate(name.charAt(keep - 1))) keep--;
        return name.substring(0, keep) + suffix;
    }

    private void finishCopy(JSONObject batch) {
        Context app = getApplicationContext();
        if (cancelled) {
            ShareInbox.deleteTree(ShareInbox.batchDir(app, batchId));
            return;
        }
        try {
            ShareInbox.publish(app, batch);
        } catch (IOException | JSONException e) {
            Log.w(TAG, "Không ghi được danh sách chờ", e);
            ShareInbox.deleteTree(ShareInbox.batchDir(app, batchId));
            fail();
            return;
        }
        published = true;
        // Android 10+ chặn mở màn hình từ nền: người dùng đã chuyển app thì chờ màn này hiện lại (onResume).
        // Màn đã bị hệ thống hủy thì tệp chờ vẫn nằm đó, mở XTTech là thấy.
        if (resumed) openApp();
    }

    private void fail() {
        if (cancelled) return;
        Toast.makeText(getApplicationContext(), "Không chuẩn bị được tệp để gửi", Toast.LENGTH_LONG).show();
        finish();
    }

    private void openApp() {
        startActivity(new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP));
        finish();
    }
}
