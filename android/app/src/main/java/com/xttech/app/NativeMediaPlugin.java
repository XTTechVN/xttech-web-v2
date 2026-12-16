package com.xttech.app;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Log;
import android.util.Size;

import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.ByteArrayOutputStream;
import java.io.FileInputStream;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

/**
 * Thư viện ảnh/video của máy cho bảng chọn tự dựng trong chat (cùng tên hàm với plugin iOS `NativeMedia`).
 *
 * Không tải tệp qua URL (WebView của app chạy từ máy chủ từ xa): thumbnail trả dạng data URL nhỏ, còn tệp gốc đọc từng
 * khúc base64 (prepareAsset -> readChunk -> releaseAsset) để video lớn không phải nằm trọn trong một lần gọi cầu nối.
 */
@CapacitorPlugin(
    name = "NativeMedia",
    permissions = {
        @Permission(alias = "mediaLegacy", strings = { Manifest.permission.READ_EXTERNAL_STORAGE }),
        @Permission(alias = "mediaT", strings = { "android.permission.READ_MEDIA_IMAGES", "android.permission.READ_MEDIA_VIDEO" }),
        @Permission(
            alias = "mediaU",
            strings = {
                "android.permission.READ_MEDIA_IMAGES",
                "android.permission.READ_MEDIA_VIDEO",
                "android.permission.READ_MEDIA_VISUAL_USER_SELECTED"
            }
        )
    }
)
public class NativeMediaPlugin extends Plugin {
    private static final String TAG = "NativeMediaPlugin";

    private static final String ALBUM_ALL = "all";
    private static final String ALBUM_VIDEOS = "videos";
    private static final int THUMB_SIZE = 240;
    private static final int THUMB_QUALITY = 70;
    private static final int MAX_PAGE = 120;
    private static final int MAX_CHUNK = 2 * 1024 * 1024;
    private static final String HANDLE_PREFIX = "content://media/";

    private static final String TYPE_SELECTION = "(" + MediaStore.Files.FileColumns.MEDIA_TYPE + "=" + MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE
        + " OR " + MediaStore.Files.FileColumns.MEDIA_TYPE + "=" + MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO + ")";

    private static final ExecutorService THUMB_POOL = Executors.newFixedThreadPool(4);

    // ------------------------------------------------------------------
    // Quyền
    // ------------------------------------------------------------------

    private boolean granted(String permission) {
        return ContextCompat.checkSelfPermission(getContext(), permission) == PackageManager.PERMISSION_GRANTED;
    }

    /** granted = đủ quyền; limited = Android 14+ chỉ cấp "một số ảnh"; denied = chưa/không cấp. */
    private String status() {
        if (Build.VERSION.SDK_INT >= 34) {
            boolean full = granted("android.permission.READ_MEDIA_IMAGES") && granted("android.permission.READ_MEDIA_VIDEO");
            if (full) return "granted";
            return granted("android.permission.READ_MEDIA_VISUAL_USER_SELECTED") ? "limited" : "denied";
        }
        if (Build.VERSION.SDK_INT >= 33) {
            return granted("android.permission.READ_MEDIA_IMAGES") || granted("android.permission.READ_MEDIA_VIDEO") ? "granted" : "denied";
        }
        return granted(Manifest.permission.READ_EXTERNAL_STORAGE) ? "granted" : "denied";
    }

    private String[] aliases() {
        if (Build.VERSION.SDK_INT >= 34) return new String[] { "mediaU" };
        if (Build.VERSION.SDK_INT >= 33) return new String[] { "mediaT" };
        return new String[] { "mediaLegacy" };
    }

    private JSObject statusResult() {
        JSObject ret = new JSObject();
        ret.put("status", status());
        return ret;
    }

    @PluginMethod
    public void getPermission(PluginCall call) {
        call.resolve(statusResult());
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        if ("granted".equals(status())) {
            call.resolve(statusResult());
            return;
        }
        requestPermissionForAliases(aliases(), call, "onPermissionResult");
    }

    /** Android 14+: xin lại quyền để người dùng chọn thêm ảnh (hộp thoại "chọn thêm" của hệ thống). */
    @PluginMethod
    public void openLimitedPicker(PluginCall call) {
        requestPermissionForAliases(aliases(), call, "onPermissionResult");
    }

    @PermissionCallback
    private void onPermissionResult(PluginCall call) {
        call.resolve(statusResult());
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        if (OemSettings.openAppDetails(getContext())) call.resolve();
        else call.reject("Không mở được cài đặt");
    }

    // ------------------------------------------------------------------
    // Album
    // ------------------------------------------------------------------

    private static final class Album {
        final String name;
        int count;

        Album(String name) {
            this.name = name;
        }
    }

    @PluginMethod
    public void getAlbums(PluginCall call) {
        if ("denied".equals(status())) {
            call.reject("Chưa được cấp quyền truy cập ảnh");
            return;
        }
        String[] projection = {
            MediaStore.Files.FileColumns.BUCKET_ID,
            MediaStore.Files.FileColumns.BUCKET_DISPLAY_NAME,
            MediaStore.Files.FileColumns.MEDIA_TYPE
        };
        int total = 0;
        int videos = 0;
        Map<String, Album> albums = new LinkedHashMap<>();
        try (Cursor c = getContext().getContentResolver().query(filesUri(), projection, TYPE_SELECTION, null, null)) {
            if (c != null) {
                while (c.moveToNext()) {
                    total++;
                    if (c.getInt(2) == MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO) videos++;
                    String bucketId = c.getString(0);
                    if (bucketId == null) continue;
                    Album album = albums.get(bucketId);
                    if (album == null) {
                        String name = c.getString(1);
                        album = new Album(name == null || name.isEmpty() ? "Khác" : name);
                        albums.put(bucketId, album);
                    }
                    album.count++;
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "Không đọc được danh sách album", e);
            call.reject("Không đọc được danh sách album");
            return;
        }

        List<Map.Entry<String, Album>> sorted = new ArrayList<>(albums.entrySet());
        sorted.sort((a, b) -> Integer.compare(b.getValue().count, a.getValue().count));
        JSArray list = new JSArray();
        for (Map.Entry<String, Album> e : sorted) {
            JSObject o = new JSObject();
            o.put("id", e.getKey());
            o.put("name", e.getValue().name);
            o.put("count", e.getValue().count);
            list.put(o);
        }
        JSObject ret = new JSObject();
        ret.put("total", total);
        ret.put("videos", videos);
        ret.put("albums", list);
        call.resolve(ret);
    }

    // ------------------------------------------------------------------
    // Danh sách ảnh/video + thumbnail
    // ------------------------------------------------------------------

    private static Uri filesUri() {
        return MediaStore.Files.getContentUri("external");
    }

    private static Uri uriFor(long id, int mediaType) {
        Uri base = mediaType == MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO
            ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI
            : MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
        return ContentUris.withAppendedId(base, id);
    }

    private static final class Row {
        long id;
        int mediaType;
        int width;
        int height;
        long durationMs;
        String thumb;
    }

    @PluginMethod
    public void getAssets(PluginCall call) {
        if ("denied".equals(status())) {
            call.reject("Chưa được cấp quyền truy cập ảnh");
            return;
        }
        String albumId = call.getString("albumId", ALBUM_ALL);
        int offset = Math.max(0, call.getInt("offset", 0));
        int limit = Math.min(MAX_PAGE, Math.max(1, call.getInt("limit", 60)));

        StringBuilder selection = new StringBuilder(TYPE_SELECTION);
        List<String> args = new ArrayList<>();
        if (ALBUM_VIDEOS.equals(albumId)) {
            selection.append(" AND ").append(MediaStore.Files.FileColumns.MEDIA_TYPE).append("=").append(MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO);
        } else if (!ALBUM_ALL.equals(albumId)) {
            selection.append(" AND ").append(MediaStore.Files.FileColumns.BUCKET_ID).append("=?");
            args.add(albumId);
        }
        String sort = MediaStore.Files.FileColumns.DATE_ADDED + " DESC, " + MediaStore.Files.FileColumns._ID + " DESC";

        List<String> projection = new ArrayList<>();
        projection.add(MediaStore.Files.FileColumns._ID);
        projection.add(MediaStore.Files.FileColumns.MEDIA_TYPE);
        projection.add(MediaStore.Files.FileColumns.WIDTH);
        projection.add(MediaStore.Files.FileColumns.HEIGHT);
        boolean hasDuration = Build.VERSION.SDK_INT >= 29;
        if (hasDuration) projection.add(MediaStore.MediaColumns.DURATION);

        List<Row> rows = new ArrayList<>();
        boolean hasMore = false;
        ContentResolver cr = getContext().getContentResolver();
        try (Cursor c = queryPage(cr, projection.toArray(new String[0]), selection.toString(), args.toArray(new String[0]), sort, offset, limit + 1)) {
            if (c != null) {
                while (c.moveToNext()) {
                    if (rows.size() == limit) {
                        hasMore = true;
                        break;
                    }
                    Row r = new Row();
                    r.id = c.getLong(0);
                    r.mediaType = c.getInt(1);
                    r.width = c.getInt(2);
                    r.height = c.getInt(3);
                    r.durationMs = hasDuration ? c.getLong(4) : 0L;
                    rows.add(r);
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "Không đọc được danh sách ảnh", e);
            call.reject("Không đọc được danh sách ảnh");
            return;
        }

        // Thumbnail sinh song song (4 luồng): cả trang 60 ô vẫn nhanh
        List<Future<?>> jobs = new ArrayList<>();
        for (Row r : rows) {
            jobs.add(THUMB_POOL.submit((Callable<Void>) () -> {
                r.thumb = thumbnail(cr, r);
                return null;
            }));
        }
        for (Future<?> f : jobs) {
            try {
                f.get();
            } catch (Exception e) {
                Log.w(TAG, "Thumbnail lỗi", e);
            }
        }

        JSArray items = new JSArray();
        for (Row r : rows) {
            JSObject o = new JSObject();
            o.put("id", String.valueOf(r.id));
            o.put("kind", r.mediaType == MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO ? "video" : "image");
            o.put("durationMs", r.durationMs);
            o.put("width", r.width);
            o.put("height", r.height);
            o.put("thumb", r.thumb == null ? "" : r.thumb);
            items.put(o);
        }
        JSObject ret = new JSObject();
        ret.put("items", items);
        ret.put("hasMore", hasMore);
        call.resolve(ret);
    }

    @Nullable
    private static Cursor queryPage(ContentResolver cr, String[] projection, String selection, String[] args, String sort, int offset, int limit) {
        if (Build.VERSION.SDK_INT >= 26) {
            Bundle bundle = new Bundle();
            bundle.putString(ContentResolver.QUERY_ARG_SQL_SELECTION, selection);
            bundle.putStringArray(ContentResolver.QUERY_ARG_SQL_SELECTION_ARGS, args);
            bundle.putString(ContentResolver.QUERY_ARG_SQL_SORT_ORDER, sort);
            bundle.putInt(ContentResolver.QUERY_ARG_LIMIT, limit);
            bundle.putInt(ContentResolver.QUERY_ARG_OFFSET, offset);
            return cr.query(filesUri(), projection, bundle, null);
        }
        return cr.query(filesUri(), projection, selection, args, sort + " LIMIT " + limit + " OFFSET " + offset);
    }

    /** Thumbnail JPEG nhỏ dạng data URL; null nếu không tạo được (ô hiện nền xám). */
    @Nullable
    @SuppressWarnings("deprecation")
    private static String thumbnail(ContentResolver cr, Row r) {
        Bitmap bitmap = null;
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                bitmap = cr.loadThumbnail(uriFor(r.id, r.mediaType), new Size(THUMB_SIZE, THUMB_SIZE), null);
            } else if (r.mediaType == MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO) {
                bitmap = MediaStore.Video.Thumbnails.getThumbnail(cr, r.id, MediaStore.Video.Thumbnails.MINI_KIND, null);
            } else {
                bitmap = MediaStore.Images.Thumbnails.getThumbnail(cr, r.id, MediaStore.Images.Thumbnails.MINI_KIND, null);
            }
            if (bitmap == null) return null;
            ByteArrayOutputStream out = new ByteArrayOutputStream(16 * 1024);
            bitmap.compress(Bitmap.CompressFormat.JPEG, THUMB_QUALITY, out);
            return "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
        } catch (Exception e) {
            return null;
        } finally {
            if (bitmap != null) bitmap.recycle();
        }
    }

    // ------------------------------------------------------------------
    // Tệp gốc: prepareAsset -> readChunk (lặp) -> releaseAsset
    // ------------------------------------------------------------------

    @PluginMethod
    public void prepareAsset(PluginCall call) {
        String idText = call.getString("id", "");
        long id;
        try {
            id = Long.parseLong(idText);
        } catch (NumberFormatException e) {
            call.reject("Mã tệp không hợp lệ");
            return;
        }
        String[] projection = {
            MediaStore.Files.FileColumns.MEDIA_TYPE,
            MediaStore.Files.FileColumns.DISPLAY_NAME,
            MediaStore.Files.FileColumns.MIME_TYPE,
            MediaStore.Files.FileColumns.SIZE
        };
        try (Cursor c = getContext().getContentResolver().query(
            ContentUris.withAppendedId(filesUri(), id), projection, TYPE_SELECTION, null, null)) {
            if (c == null || !c.moveToFirst()) {
                call.reject("Không tìm thấy tệp");
                return;
            }
            int mediaType = c.getInt(0);
            String name = c.getString(1);
            String mime = c.getString(2);
            JSObject ret = new JSObject();
            ret.put("handle", uriFor(id, mediaType).toString());
            ret.put("name", name == null ? "media-" + id : name);
            ret.put("mimeType", mime == null ? "application/octet-stream" : mime);
            ret.put("size", c.getLong(3));
            call.resolve(ret);
        } catch (Exception e) {
            Log.w(TAG, "prepareAsset lỗi", e);
            call.reject("Không mở được tệp");
        }
    }

    @PluginMethod
    public void readChunk(PluginCall call) {
        String handle = call.getString("handle", "");
        if (handle == null || !handle.startsWith(HANDLE_PREFIX)) {
            call.reject("Mã tệp không hợp lệ");
            return;
        }
        long offset = Math.max(0L, call.getData().optLong("offset", 0L));
        int length = Math.min(MAX_CHUNK, Math.max(1, call.getInt("length", MAX_CHUNK)));
        try (ParcelFileDescriptor pfd = getContext().getContentResolver().openFileDescriptor(Uri.parse(handle), "r");
             FileInputStream in = new FileInputStream(pfd.getFileDescriptor())) {
            FileChannel channel = in.getChannel();
            channel.position(offset);
            ByteBuffer buffer = ByteBuffer.allocate(length);
            while (buffer.hasRemaining()) {
                if (channel.read(buffer) < 0) break;
            }
            JSObject ret = new JSObject();
            ret.put("data", Base64.encodeToString(buffer.array(), 0, buffer.position(), Base64.NO_WRAP));
            ret.put("length", buffer.position());
            call.resolve(ret);
        } catch (Exception e) {
            Log.w(TAG, "readChunk lỗi", e);
            call.reject("Không đọc được tệp");
        }
    }

    /** Android đọc thẳng từ MediaStore, không có tệp tạm để dọn (giữ hàm cho cùng API với iOS). */
    @PluginMethod
    public void releaseAsset(PluginCall call) {
        call.resolve();
    }
}
