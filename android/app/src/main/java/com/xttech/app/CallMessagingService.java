package com.xttech.app;

import android.util.Log;

import androidx.annotation.NonNull;

import com.capacitorjs.plugins.pushnotifications.MessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

/**
 * Dịch vụ FCM duy nhất của app. Kế thừa MessagingService của plugin @capacitor/push-notifications để:
 *  - push data-only type=call / call_cancel: tự xử lý (thông báo cuộc gọi đến toàn màn hình / gỡ thông báo);
 *  - mọi push khác (tin nhắn...): chuyển cho lớp cha như cũ (sendRemoteMessage -> JS);
 *  - token FCM mới: onNewToken của lớp cha vẫn chạy (PushNotificationsPlugin.onNewToken -> JS).
 *
 * Dịch vụ gốc của plugin bị gỡ khỏi manifest bằng tools:node="remove" (chỉ một dịch vụ nhận MESSAGING_EVENT).
 * Hàm onMessageReceived chạy ngắn, đồng bộ, không chặn (FCM chỉ cho ~20 giây).
 */
public class CallMessagingService extends MessagingService {
    private static final String TAG = "CallMessagingService";

    private static final String TYPE_CALL = "call";
    private static final String TYPE_CALL_CANCEL = "call_cancel";

    @Override
    public void onMessageReceived(@NonNull RemoteMessage remoteMessage) {
        Map<String, String> data = remoteMessage.getData();
        String type = data.get("type");

        if (TYPE_CALL.equals(type)) {
            try {
                handleCall(data);
            } catch (Exception e) {
                Log.e(TAG, "Lỗi xử lý push cuộc gọi đến", e);
            }
            return;
        }

        if (TYPE_CALL_CANCEL.equals(type)) {
            try {
                CallNotificationHelper.handleCancel(getApplicationContext(), data.get("callId"));
            } catch (Exception e) {
                Log.e(TAG, "Lỗi xử lý push hủy cuộc gọi", e);
            }
            return;
        }

        // Không phải cuộc gọi: giữ nguyên hành vi cũ của plugin push
        super.onMessageReceived(remoteMessage);
    }

    private void handleCall(Map<String, String> data) {
        // App đang mở: WebSocket/JS lo chuông, tránh reo đôi
        if (MainActivity.isInForeground) {
            Log.d(TAG, "App đang foreground, bỏ qua push call (JS lo)");
            return;
        }

        String callId = data.get("callId");
        String conversationId = data.get("conversationId");
        boolean video = "1".equals(data.get("video"));
        String fromName = data.get("fromName");
        long expiresAt = parseLong(data.get("expiresAt"));

        // Chuỗi mờ do backend ký: chỉ chuyển nguyên văn cho nút "Từ chối", không đọc, không ghi log
        String declineToken = data.get("declineToken");

        CallNotificationHelper.showIncomingCall(getApplicationContext(), callId, conversationId, video, fromName, expiresAt, declineToken);
    }

    private static long parseLong(String value) {
        if (value == null) return 0L;
        try {
            return Long.parseLong(value.trim());
        } catch (NumberFormatException e) {
            return 0L;
        }
    }
}
