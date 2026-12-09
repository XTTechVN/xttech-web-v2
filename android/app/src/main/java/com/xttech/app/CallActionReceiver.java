package com.xttech.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.text.TextUtils;
import android.util.Log;

import org.json.JSONObject;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * Nút "Từ chối" trên thông báo cuộc gọi đến.
 *
 * Luôn tắt thông báo/chuông NGAY (không chờ mạng). Sau đó:
 *  - có declineToken (do backend ký, chuyển nguyên văn) và có địa chỉ API (JS đặt qua NativeCall.configure):
 *    gửi POST {apiBase}/api/v1/chat/calls/decline ở luồng nền (goAsync giữ receiver sống) để người gọi ngừng đổ chuông;
 *  - 2xx hoặc 400 (mã sai/hết hạn): xong, không lưu hành động chờ;
 *  - mọi trường hợp khác (không mạng, timeout, 5xx, 429, chuyển hướng, thiếu token/apiBase): giữ hành vi cũ
 *    (NativeCallPlugin.dispatchOrStore: phát sự kiện callAction hoặc lưu hành động chờ) để JS báo "reject" khi mở app.
 *
 * Tuyệt đối không ghi token / body ra log.
 */
public class CallActionReceiver extends BroadcastReceiver {
    private static final String TAG = "CallActionReceiver";

    private static final String DECLINE_PATH = "/api/v1/chat/calls/decline";
    private static final int CONNECT_TIMEOUT_MS = 4_000;
    private static final int READ_TIMEOUT_MS = 4_000;

    @Override
    public void onReceive(Context context, Intent intent) {
        final Context appContext = context.getApplicationContext() != null ? context.getApplicationContext() : context;
        CallNotificationHelper.CallInfo info = null;
        try {
            info = CallNotificationHelper.fromIntent(intent);
            if (info == null || !CallNotificationHelper.ACTION_DECLINE.equals(info.action)) {
                return;
            }
            // Tắt chuông/thông báo trước, không phụ thuộc mạng
            CallNotificationHelper.cancelNotification(appContext, info.callId);

            final String token = intent.getStringExtra(CallNotificationHelper.EXTRA_DECLINE_TOKEN);
            final String apiBase = CallNotificationHelper.readApiBase(appContext);
            if (TextUtils.isEmpty(token) || TextUtils.isEmpty(info.callId) || apiBase == null) {
                // Không đủ điều kiện báo từ native: hành vi cũ
                NativeCallPlugin.dispatchOrStore(appContext, info);
                return;
            }

            final PendingResult pendingResult = goAsync();
            if (pendingResult == null) {
                NativeCallPlugin.dispatchOrStore(appContext, info);
                return;
            }

            final CallNotificationHelper.CallInfo callInfo = info;
            try {
                Thread worker = new Thread(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            boolean done = postDecline(apiBase, callInfo.callId, token);
                            if (!done) {
                                NativeCallPlugin.dispatchOrStore(appContext, callInfo);
                            }
                        } catch (Throwable t) {
                            Log.e(TAG, "Lỗi luồng báo từ chối cuộc gọi: " + t.getClass().getSimpleName());
                            try {
                                NativeCallPlugin.dispatchOrStore(appContext, callInfo);
                            } catch (Throwable inner) {
                                Log.e(TAG, "Không lưu được hành động từ chối: " + inner.getClass().getSimpleName());
                            }
                        } finally {
                            pendingResult.finish();
                        }
                    }
                }, "xt-call-decline");
                worker.start();
            } catch (Throwable t) {
                // Không tạo/chạy được luồng: trả receiver ngay và rơi về hành vi cũ
                Log.e(TAG, "Không khởi động được luồng báo từ chối: " + t.getClass().getSimpleName());
                try {
                    NativeCallPlugin.dispatchOrStore(appContext, callInfo);
                } finally {
                    pendingResult.finish();
                }
            }
        } catch (Exception e) {
            Log.e(TAG, "Lỗi xử lý hành động từ chối cuộc gọi: " + e.getClass().getSimpleName());
            // Đã tắt thông báo (nếu tới được đó); cố giữ hành động cho JS để người gọi không bị bỏ rơi
            if (info != null && CallNotificationHelper.ACTION_DECLINE.equals(info.action)) {
                try {
                    NativeCallPlugin.dispatchOrStore(appContext, info);
                } catch (Exception ignored) {
                    // Hết cách
                }
            }
        }
    }

    /**
     * Gọi API từ chối. Trả true nếu coi như xong (2xx, hoặc 400 = mã sai/hết hạn, không thử lại);
     * false nếu cần giữ hành động chờ cho JS (lỗi mạng, timeout, 5xx, 429, chuyển hướng...).
     * Chỉ log mã trạng thái / loại lỗi.
     */
    private static boolean postDecline(String apiBase, String callId, String token) {
        HttpURLConnection conn = null;
        try {
            byte[] body = new JSONObject()
                .put("callId", callId)
                .put("token", token)
                .toString()
                .getBytes(StandardCharsets.UTF_8);

            conn = (HttpURLConnection) new URL(apiBase + DECLINE_PATH).openConnection();
            conn.setRequestMethod("POST");
            conn.setConnectTimeout(CONNECT_TIMEOUT_MS);
            conn.setReadTimeout(READ_TIMEOUT_MS);
            conn.setInstanceFollowRedirects(false);
            conn.setUseCaches(false);
            conn.setDoOutput(true);
            conn.setRequestProperty("Content-Type", "application/json");
            conn.setRequestProperty("Accept", "application/json");
            conn.setFixedLengthStreamingMode(body.length);

            try (OutputStream out = conn.getOutputStream()) {
                out.write(body);
            }

            int code = conn.getResponseCode();
            if (code >= 200 && code < 300) {
                Log.i(TAG, "Đã báo từ chối cuộc gọi cho máy chủ (HTTP " + code + ")");
                return true;
            }
            if (code == 400) {
                Log.w(TAG, "Máy chủ từ chối mã (HTTP 400), không thử lại");
                return true;
            }
            Log.w(TAG, "Báo từ chối thất bại (HTTP " + code + "), giữ hành động chờ cho JS");
            return false;
        } catch (Exception e) {
            Log.w(TAG, "Báo từ chối thất bại (" + e.getClass().getSimpleName() + "), giữ hành động chờ cho JS");
            return false;
        } finally {
            if (conn != null) {
                try {
                    conn.disconnect();
                } catch (Exception ignored) {
                    // Bỏ qua
                }
            }
        }
    }
}
