package com.xttech.app;

import android.content.Context;
import android.util.Log;

import androidx.annotation.Nullable;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * Tệp app khác chia sẻ vào, chờ web lấy: mỗi lần chia sẻ là một thư mục con trong `cache/xt-share`, kèm một danh sách
 * chờ `pending.json` (chỉ giữ lần mới nhất). Không dùng `xt-media` vì NativeMediaPlugin xóa sạch thư mục đó mỗi lần mở app.
 */
final class ShareInbox {
    private static final String TAG = "ShareInbox";
    private static final String DIR = "xt-share";
    private static final String PENDING = "pending.json";
    /** Chưa đăng nhập / chưa mở app: tệp chờ tối đa 30 phút. */
    private static final long TTL_MS = 30 * 60 * 1000L;

    private ShareInbox() {}

    static File root(Context context) {
        return new File(context.getCacheDir(), DIR);
    }

    static File batchDir(Context context, String id) {
        return new File(root(context), id);
    }

    /** Ghi danh sách chờ (sau khi mọi tệp đã chép xong); lần mới thay lần cũ. */
    static synchronized void publish(Context context, JSONObject batch) throws IOException, JSONException {
        JSONObject old = load(context);
        File root = root(context);
        if (!root.isDirectory() && !root.mkdirs()) throw new IOException("Không tạo được thư mục tạm");
        batch.put("createdAt", System.currentTimeMillis());
        File temp = new File(root, PENDING + ".tmp");
        try (FileOutputStream out = new FileOutputStream(temp)) {
            out.write(batch.toString().getBytes(StandardCharsets.UTF_8));
        }
        if (!temp.renameTo(new File(root, PENDING))) throw new IOException("Không ghi được danh sách chờ");
        if (old != null && !old.optString("id").equals(batch.optString("id"))) deleteBatch(context, old.optString("id"));
    }

    /** Lô đang chờ; null nếu không có hoặc đã quá hạn (quá hạn thì xóa luôn). */
    @Nullable
    static synchronized JSONObject pending(Context context) {
        JSONObject batch = load(context);
        if (batch == null) return null;
        if (expired(batch.optLong("createdAt"))) {
            clear(context, batch.optString("id"));
            return null;
        }
        batch.remove("createdAt");
        return batch;
    }

    /** `id` null: xóa hết. Có `id`: chỉ xóa lô đó, lô mới hơn (nếu có) giữ nguyên. */
    static synchronized void clear(Context context, @Nullable String id) {
        if (id == null) {
            deleteTree(root(context));
            return;
        }
        JSONObject batch = load(context);
        if (batch != null && id.equals(batch.optString("id"))) new File(root(context), PENDING).delete();
        deleteBatch(context, id);
    }

    /** Dọn lúc nạp app: lô quá hạn và thư mục mồ côi (app bị tắt giữa chừng khi đang chép). */
    static synchronized void prune(Context context) {
        pending(context);
        File[] entries = root(context).listFiles();
        if (entries == null) return;
        for (File entry : entries) {
            // Thư mục còn mới có thể đang được màn nhận chia sẻ chép vào: để yên
            if (entry.isDirectory() && expired(entry.lastModified())) deleteTree(entry);
        }
    }

    private static boolean expired(long time) {
        return System.currentTimeMillis() - time > TTL_MS;
    }

    @Nullable
    private static JSONObject load(Context context) {
        File file = new File(root(context), PENDING);
        if (!file.isFile()) return null;
        try (FileInputStream in = new FileInputStream(file)) {
            byte[] bytes = new byte[(int) file.length()];
            int read = 0;
            while (read < bytes.length) {
                int n = in.read(bytes, read, bytes.length - read);
                if (n < 0) break;
                read += n;
            }
            return new JSONObject(new String(bytes, 0, read, StandardCharsets.UTF_8));
        } catch (IOException | JSONException e) {
            Log.w(TAG, "Danh sách chờ hỏng, bỏ qua", e);
            file.delete();
            return null;
        }
    }

    /** Mã lô do app sinh (UUID); chuỗi lạ (từ web) không được dùng làm đường dẫn. */
    private static void deleteBatch(Context context, String id) {
        if (id.matches("[0-9a-fA-F-]{36}")) deleteTree(batchDir(context, id));
    }

    static void deleteTree(File file) {
        File[] children = file.listFiles();
        if (children != null) for (File child : children) deleteTree(child);
        file.delete();
    }
}
