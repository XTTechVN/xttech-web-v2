package com.xttech.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.RingtoneManager;
import android.os.Build;
import android.text.TextUtils;
import android.util.Log;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.app.Person;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;

/**
 * Tiện ích dùng chung cho thông báo cuộc gọi đến (Android native):
 * dựng/gỡ thông báo kiểu cuộc gọi, tạo kênh "call", đóng gói extras của Intent và lưu "hành động đang chờ".
 *
 * Mọi hàm đều chạy ngắn, không chặn (được gọi từ dịch vụ FCM, receiver và luồng chính của Activity).
 */
public final class CallNotificationHelper {
    private static final String TAG = "CallNotificationHelper";

    public static final String CHANNEL_ID = "call";
    /** Kênh không tiếng/không rung cho thông báo của CallRingService (dịch vụ tự phát chuông). */
    static final String RINGING_CHANNEL_ID = "call_ringing";
    /** Tag riêng để id (hash của callId) không bao giờ đụng id thông báo khác trong app. */
    public static final String NOTIFICATION_TAG = "xt_call";

    // Extras của Intent (Activity / Receiver)
    public static final String EXTRA_ACTION = "xt_call_action";
    public static final String EXTRA_CALL_ID = "xt_call_id";
    public static final String EXTRA_CONVERSATION_ID = "xt_call_conversation_id";
    public static final String EXTRA_VIDEO = "xt_call_video";
    public static final String EXTRA_FROM_NAME = "xt_call_from_name";
    public static final String EXTRA_EXPIRES_AT = "xt_call_expires_at";
    /** Mã từ chối (JWT do backend ký) - CHỈ nằm trong Intent của nút "Từ chối", không bao giờ vào CallInfo/JS/log. */
    public static final String EXTRA_DECLINE_TOKEN = "xt_call_decline_token";

    // Giá trị của hành động
    public static final String ACTION_ANSWER = "answer";
    public static final String ACTION_DECLINE = "decline";
    public static final String ACTION_OPEN = "open";
    public static final String ACTION_NONE = "none";

    /**
     * Broadcast nội bộ (chỉ trong gói): cuộc gọi kết thúc (hủy / từ chối / đã nghe / JS hủy)
     * để IncomingCallActivity tự đóng. Kèm EXTRA_CALL_ID.
     */
    public static final String BROADCAST_CALL_DISMISS = "com.xttech.app.CALL_DISMISS";

    /** Hành động chờ quá hạn này (ms) thì bỏ. */
    private static final long PENDING_TTL_MS = 60_000L;
    /** Không có/thiếu expiresAt thì đổ chuông mặc định bấy nhiêu. */
    private static final long DEFAULT_RING_MS = 45_000L;
    /** expiresAt xa hơn mức này (đồng hồ máy lệch) thì co lại về 60 giây. */
    private static final long MAX_RING_MS = 120_000L;
    private static final long FALLBACK_RING_MS = 60_000L;
    /** Intent cũ hơn expiresAt quá khoảng này coi là đã hết hạn (Activity được hệ thống dựng lại). */
    private static final long INTENT_STALE_GRACE_MS = 10_000L;
    private static final long CANCELLED_MEMORY_MS = 120_000L;

    /** Nhịp rung cuộc gọi đến: dùng chung cho kênh thông báo và CallRinger (khi app đang mở). */
    static final long[] VIBRATION_PATTERN = new long[] { 0, 800, 600, 800, 600 };

    // SharedPreferences
    private static final String PREFS = "xttech_native_call";
    private static final String KEY_PENDING_ACTION = "pending_action";
    private static final String KEY_PENDING_CALL_ID = "pending_call_id";
    private static final String KEY_PENDING_CONVERSATION_ID = "pending_conversation_id";
    private static final String KEY_PENDING_VIDEO = "pending_video";
    private static final String KEY_PENDING_FROM_NAME = "pending_from_name";
    private static final String KEY_PENDING_SAVED_AT = "pending_saved_at";
    private static final String KEY_CANCELLED_CALL_ID = "cancelled_call_id";
    private static final String KEY_CANCELLED_AT = "cancelled_at";
    private static final String KEY_API_BASE_URL = "api_base_url";
    private static final int MAX_API_BASE_LEN = 200;

    private CallNotificationHelper() {}

    /** Thông tin một hành động / cuộc gọi, dùng để chuyển cho JS. */
    public static final class CallInfo {
        public final String action;
        public final String callId;
        public final String conversationId;
        public final boolean video;
        public final String fromName;
        public final long expiresAt;

        public CallInfo(String action, String callId, String conversationId, boolean video, String fromName, long expiresAt) {
            this.action = action;
            this.callId = callId;
            this.conversationId = conversationId;
            this.video = video;
            this.fromName = fromName;
            this.expiresAt = expiresAt;
        }

        public JSObject toJs() {
            JSObject obj = new JSObject();
            obj.put("action", action);
            if (!TextUtils.isEmpty(callId)) obj.put("callId", callId);
            if (!TextUtils.isEmpty(conversationId)) obj.put("conversationId", conversationId);
            obj.put("video", video);
            if (!TextUtils.isEmpty(fromName)) obj.put("fromName", fromName);
            return obj;
        }
    }

    // ------------------------------------------------------------------
    // Kênh + thông báo
    // ------------------------------------------------------------------

    /** Tạo kênh "call" (IMPORTANCE_HIGH, chuông hệ thống) và "call_ringing". An toàn khi gọi lại nhiều lần. */
    public static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        ensureRingingChannel(context, nm);
        if (nm.getNotificationChannel(CHANNEL_ID) != null) return;

        NotificationChannel channel = new NotificationChannel(
            CHANNEL_ID,
            context.getString(R.string.xt_call_channel_name),
            NotificationManager.IMPORTANCE_HIGH
        );
        channel.setDescription(context.getString(R.string.xt_call_channel_description));
        AudioAttributes attrs = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build();
        channel.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE), attrs);
        channel.enableVibration(true);
        channel.setVibrationPattern(VIBRATION_PATTERN);
        channel.setShowBadge(false);
        channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(channel);
    }

    private static void ensureRingingChannel(Context context, NotificationManager nm) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        if (nm.getNotificationChannel(RINGING_CHANNEL_ID) != null) return;
        NotificationChannel channel = new NotificationChannel(
            RINGING_CHANNEL_ID,
            context.getString(R.string.xt_call_ringing_channel_name),
            NotificationManager.IMPORTANCE_HIGH
        );
        channel.setDescription(context.getString(R.string.xt_call_ringing_channel_description));
        channel.setSound(null, null);
        channel.enableVibration(false);
        channel.setShowBadge(false);
        channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(channel);
    }

    public static int notificationId(String callId) {
        return callId == null ? 0 : callId.hashCode();
    }

    /**
     * Đăng thông báo cuộc gọi đến. Trả về false nếu bỏ qua (đã hết hạn / đã bị hủy trước đó / thiếu callId).
     * expiresAt là epoch ms; 0 = không rõ (mặc định 45 giây).
     */
    public static boolean showIncomingCall(
        Context context,
        String callId,
        String conversationId,
        boolean video,
        String fromName,
        long expiresAt,
        @Nullable String declineToken
    ) {
        if (TextUtils.isEmpty(callId)) return false;
        if (isRecentlyCancelled(context, callId)) {
            Log.i(TAG, "Bỏ qua cuộc gọi đã bị hủy trước khi push call tới: " + callId);
            return false;
        }

        long now = System.currentTimeMillis();
        long effectiveExpiresAt = expiresAt > 0 ? expiresAt : now + DEFAULT_RING_MS;
        long remaining = effectiveExpiresAt - now;
        if (remaining <= 0) {
            Log.i(TAG, "Bỏ qua cuộc gọi đã hết hạn: " + callId);
            return false;
        }
        if (remaining > MAX_RING_MS) {
            // Đồng hồ máy chậm hơn máy chủ quá nhiều: không để chuông reo vô hạn
            remaining = FALLBACK_RING_MS;
            effectiveExpiresAt = now + remaining;
        }

        ensureChannel(context);

        String name = TextUtils.isEmpty(fromName) ? context.getString(R.string.xt_call_unknown_caller) : fromName;
        CallInfo info = new CallInfo(ACTION_OPEN, callId, conversationId, video, name, effectiveExpiresAt);
        if (!CallRingService.start(context, info, declineToken)) {
            postInsistentNotification(context, info, declineToken);
        }
        return true;
    }

    /** Thông báo kiểu cũ (chuông gắn với thông báo, FLAG_INSISTENT): đường lùi khi không chạy được dịch vụ đổ chuông. */
    static void postInsistentNotification(Context context, CallInfo info, @Nullable String declineToken) {
        NotificationCompat.Builder builder = callBuilder(context, CHANNEL_ID, info, declineToken);
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            // Trước Android 8 chưa có kênh: âm thanh/rung đặt trực tiếp trên thông báo
            builder.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE), AudioManager.STREAM_RING);
            builder.setVibrate(VIBRATION_PATTERN);
        }
        Notification notification = builder.build();
        // Lặp chuông + rung đến khi thông báo bị gỡ / hết hạn
        notification.flags |= Notification.FLAG_INSISTENT;
        post(context, info.callId, notification);
    }

    /** Thông báo im lặng cho cuộc gọi thứ hai khi đang có cuộc khác đổ chuông. */
    static void postSilentNotification(Context context, CallInfo info, @Nullable String declineToken) {
        post(context, info.callId, callBuilder(context, RINGING_CHANNEL_ID, info, declineToken).build());
    }

    /** Thông báo của CallRingService; vuốt bỏ thì tắt chuông. */
    static Notification buildRingingNotification(Context context, CallInfo info, @Nullable String declineToken) {
        ensureChannel(context);
        PendingIntent silenceIntent = PendingIntent.getService(
            context, notificationId(info.callId), CallRingService.silenceIntent(context, info.callId), immutableUpdateFlags());
        return callBuilder(context, RINGING_CHANNEL_ID, info, declineToken)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setDeleteIntent(silenceIntent)
            .build();
    }

    private static void post(Context context, String callId, Notification notification) {
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify(NOTIFICATION_TAG, notificationId(callId), notification);
        }
    }

    private static NotificationCompat.Builder callBuilder(
        Context context, String channelId, CallInfo info, @Nullable String declineToken
    ) {
        String callId = info.callId;
        String conversationId = info.conversationId;
        boolean video = info.video;
        String name = info.fromName;
        long effectiveExpiresAt = info.expiresAt;
        long remaining = Math.max(1L, effectiveExpiresAt - System.currentTimeMillis());
        String text = context.getString(video ? R.string.xt_call_incoming_video : R.string.xt_call_incoming_voice);
        int id = notificationId(callId);

        // Bấm thân thông báo / toàn màn hình: mở màn hình cuộc gọi native (không mở app ERP)
        PendingIntent screenIntent = PendingIntent.getActivity(
            context, id * 3, buildScreenIntent(context, callId, conversationId, video, name, effectiveExpiresAt, declineToken), immutableUpdateFlags());
        PendingIntent answerIntent = PendingIntent.getActivity(
            context, id * 3 + 1, buildAnswerIntent(context, callId, conversationId, video, name, effectiveExpiresAt), immutableUpdateFlags());
        PendingIntent declineIntent = PendingIntent.getBroadcast(
            context, id * 3 + 2, buildDeclineIntent(context, callId, conversationId, video, name, effectiveExpiresAt, declineToken), immutableUpdateFlags());

        Person caller = new Person.Builder().setName(name).setImportant(true).build();

        return new NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_stat_notification)
            .setColor(ContextCompat.getColor(context, R.color.notification_accent))
            .setContentTitle(name)
            .setContentText(text)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setAutoCancel(false)
            .setOnlyAlertOnce(false)
            .setContentIntent(screenIntent)
            .setFullScreenIntent(screenIntent, true)
            .setTimeoutAfter(remaining)
            .setStyle(NotificationCompat.CallStyle.forIncomingCall(caller, declineIntent, answerIntent));
    }

    /**
     * Gỡ thông báo của một cuộc gọi, dừng CallRingService nếu đang reo đúng cuộc đó (thông báo kiểu cũ thì chuông
     * tắt theo thông báo) và báo màn hình cuộc gọi native (nếu đang mở) tự đóng. Mọi đường kết thúc cuộc gọi đều đi qua đây.
     */
    public static void cancelNotification(Context context, String callId) {
        if (TextUtils.isEmpty(callId)) return;
        // Chẩn đoán: stack trace cho biết đường nào trong app đã gỡ cuộc gọi
        Log.i(TAG, "cancelNotification callId=" + callId, new Throwable("nguồn gọi cancelNotification"));
        CallRingService.stop(callId);
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.cancel(NOTIFICATION_TAG, notificationId(callId));
            }
        } catch (Exception e) {
            Log.w(TAG, "Không gỡ được thông báo cuộc gọi " + callId, e);
        }
        try {
            Intent dismiss = new Intent(BROADCAST_CALL_DISMISS);
            dismiss.setPackage(context.getPackageName());
            dismiss.putExtra(EXTRA_CALL_ID, callId);
            context.sendBroadcast(dismiss);
        } catch (Exception e) {
            Log.w(TAG, "Không gửi được tín hiệu đóng màn hình cuộc gọi " + callId, e);
        }
    }

    /** Thông báo của cuộc gọi còn hiện không (còn đổ chuông). Dùng khi màn hình cuộc gọi vừa mở, phòng lỡ tín hiệu đóng. */
    public static boolean isNotificationActive(Context context, String callId) {
        if (TextUtils.isEmpty(callId)) return false;
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return true;
        try {
            int id = notificationId(callId);
            for (android.service.notification.StatusBarNotification sbn : nm.getActiveNotifications()) {
                if (sbn.getId() == id && NOTIFICATION_TAG.equals(sbn.getTag())) return true;
            }
            return false;
        } catch (Exception e) {
            // Không đọc được: cứ coi như còn, màn hình vẫn có hẹn giờ tự đóng
            return true;
        }
    }

    /** Push call_cancel: gỡ thông báo, nhớ callId đã hủy (phòng push call tới muộn hơn), xóa hành động chờ trùng callId. */
    public static void handleCancel(Context context, String callId) {
        if (TextUtils.isEmpty(callId)) return;
        cancelNotification(context, callId);
        clearPendingIfMatches(context, callId);
        prefs(context).edit()
            .putString(KEY_CANCELLED_CALL_ID, callId)
            .putLong(KEY_CANCELLED_AT, System.currentTimeMillis())
            .commit();
    }

    private static boolean isRecentlyCancelled(Context context, String callId) {
        SharedPreferences p = prefs(context);
        if (!callId.equals(p.getString(KEY_CANCELLED_CALL_ID, null))) return false;
        return System.currentTimeMillis() - p.getLong(KEY_CANCELLED_AT, 0L) < CANCELLED_MEMORY_MS;
    }

    // ------------------------------------------------------------------
    // Intent dùng chung cho thông báo và màn hình cuộc gọi native
    // ------------------------------------------------------------------

    private static int immutableUpdateFlags() {
        return PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
    }

    private static void putExtras(
        Intent intent,
        String action,
        String callId,
        String conversationId,
        boolean video,
        String fromName,
        long expiresAt
    ) {
        intent.putExtra(EXTRA_ACTION, action);
        intent.putExtra(EXTRA_CALL_ID, callId);
        intent.putExtra(EXTRA_CONVERSATION_ID, conversationId);
        intent.putExtra(EXTRA_VIDEO, video);
        intent.putExtra(EXTRA_FROM_NAME, fromName);
        intent.putExtra(EXTRA_EXPIRES_AT, expiresAt);
    }

    /**
     * Mở màn hình cuộc gọi native (IncomingCallActivity). Mang theo declineToken để nút "Từ chối" trên màn hình
     * gửi đúng broadcast như nút trên thông báo (Activity không export nên token không ra khỏi app).
     */
    public static Intent buildScreenIntent(
        Context context,
        String callId,
        String conversationId,
        boolean video,
        String fromName,
        long expiresAt,
        @Nullable String declineToken
    ) {
        Intent intent = new Intent(context, IncomingCallActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        putExtras(intent, ACTION_OPEN, callId, conversationId, video, fromName, expiresAt);
        if (!TextUtils.isEmpty(declineToken)) {
            intent.putExtra(EXTRA_DECLINE_TOKEN, declineToken);
        }
        return intent;
    }

    /** Mở app (MainActivity) với hành động "answer": JS trả lời cuộc gọi. */
    public static Intent buildAnswerIntent(
        Context context,
        String callId,
        String conversationId,
        boolean video,
        String fromName,
        long expiresAt
    ) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        putExtras(intent, ACTION_ANSWER, callId, conversationId, video, fromName, expiresAt);
        return intent;
    }

    /** Broadcast tới CallActionReceiver: tắt chuông + báo từ chối cho máy chủ, không mở app. */
    public static Intent buildDeclineIntent(
        Context context,
        String callId,
        String conversationId,
        boolean video,
        String fromName,
        long expiresAt,
        @Nullable String declineToken
    ) {
        Intent intent = new Intent(context, CallActionReceiver.class);
        putExtras(intent, ACTION_DECLINE, callId, conversationId, video, fromName, expiresAt);
        if (!TextUtils.isEmpty(declineToken)) {
            intent.putExtra(EXTRA_DECLINE_TOKEN, declineToken);
        }
        return intent;
    }

    // ------------------------------------------------------------------
    // Đọc Intent
    // ------------------------------------------------------------------

    /**
     * Đọc hành động cuộc gọi từ Intent. Trả null nếu không có xt_call_action, giá trị lạ,
     * hoặc Intent đã cũ (quá hạn expiresAt) — ví dụ Activity bị hệ thống dựng lại với Intent cũ.
     */
    @Nullable
    public static CallInfo fromIntent(@Nullable Intent intent) {
        if (intent == null) return null;
        String action = intent.getStringExtra(EXTRA_ACTION);
        if (!ACTION_ANSWER.equals(action) && !ACTION_DECLINE.equals(action) && !ACTION_OPEN.equals(action)) {
            return null;
        }
        long expiresAt = intent.getLongExtra(EXTRA_EXPIRES_AT, 0L);
        if (expiresAt > 0 && System.currentTimeMillis() > expiresAt + INTENT_STALE_GRACE_MS) {
            return null;
        }
        return new CallInfo(
            action,
            intent.getStringExtra(EXTRA_CALL_ID),
            intent.getStringExtra(EXTRA_CONVERSATION_ID),
            intent.getBooleanExtra(EXTRA_VIDEO, false),
            intent.getStringExtra(EXTRA_FROM_NAME),
            expiresAt
        );
    }

    /** Intent này có phải do cuộc gọi mở (còn hạn) không — dùng để quyết định hiện trên màn hình khóa. */
    public static boolean isCallLaunch(@Nullable Intent intent) {
        return fromIntent(intent) != null;
    }

    /** Xóa extras để cùng một Intent không bị xử lý hai lần. */
    public static void consumeIntent(@Nullable Intent intent) {
        if (intent == null) return;
        intent.removeExtra(EXTRA_ACTION);
    }

    // ------------------------------------------------------------------
    // Hành động chờ (SharedPreferences)
    // ------------------------------------------------------------------

    private static SharedPreferences prefs(Context context) {
        return context.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    public static void savePending(Context context, CallInfo info) {
        prefs(context).edit()
            .putString(KEY_PENDING_ACTION, info.action)
            .putString(KEY_PENDING_CALL_ID, info.callId)
            .putString(KEY_PENDING_CONVERSATION_ID, info.conversationId)
            .putBoolean(KEY_PENDING_VIDEO, info.video)
            .putString(KEY_PENDING_FROM_NAME, info.fromName)
            .putLong(KEY_PENDING_SAVED_AT, System.currentTimeMillis())
            .commit(); // commit: receiver có thể bị hệ thống thu hồi ngay sau onReceive
    }

    /** Đọc rồi xóa hành động chờ. Trả null nếu không có hoặc quá 60 giây. */
    @Nullable
    public static CallInfo readAndClearPending(Context context) {
        SharedPreferences p = prefs(context);
        String action = p.getString(KEY_PENDING_ACTION, null);
        if (action == null) return null;
        long savedAt = p.getLong(KEY_PENDING_SAVED_AT, 0L);
        CallInfo info = null;
        if (System.currentTimeMillis() - savedAt <= PENDING_TTL_MS) {
            info = new CallInfo(
                action,
                p.getString(KEY_PENDING_CALL_ID, null),
                p.getString(KEY_PENDING_CONVERSATION_ID, null),
                p.getBoolean(KEY_PENDING_VIDEO, false),
                p.getString(KEY_PENDING_FROM_NAME, null),
                0L
            );
        }
        clearPending(context);
        return info;
    }

    public static void clearPending(Context context) {
        prefs(context).edit()
            .remove(KEY_PENDING_ACTION)
            .remove(KEY_PENDING_CALL_ID)
            .remove(KEY_PENDING_CONVERSATION_ID)
            .remove(KEY_PENDING_VIDEO)
            .remove(KEY_PENDING_FROM_NAME)
            .remove(KEY_PENDING_SAVED_AT)
            .commit();
    }

    // ------------------------------------------------------------------
    // Địa chỉ API (JS đặt qua NativeCall.configure) - dùng cho nút "Từ chối" khi app tắt
    // ------------------------------------------------------------------

    /**
     * Chuẩn hóa địa chỉ API: chỉ nhận http:// hoặc https:// có host, không user-info/query/fragment,
     * không khoảng trắng, dài hợp lý; bỏ dấu "/" cuối. Trả null nếu không hợp lệ.
     */
    @Nullable
    public static String normalizeApiBase(@Nullable String raw) {
        if (raw == null) return null;
        String value = raw.trim();
        while (value.endsWith("/")) {
            value = value.substring(0, value.length() - 1);
        }
        if (value.isEmpty() || value.length() > MAX_API_BASE_LEN) return null;
        String lower = value.toLowerCase(java.util.Locale.ROOT);
        if (!lower.startsWith("https://") && !lower.startsWith("http://")) return null;
        for (int i = 0; i < value.length(); i++) {
            if (Character.isWhitespace(value.charAt(i))) return null;
        }
        try {
            java.net.URI uri = new java.net.URI(value);
            if (TextUtils.isEmpty(uri.getHost())) return null;
            if (uri.getUserInfo() != null || uri.getRawQuery() != null || uri.getRawFragment() != null) return null;
        } catch (java.net.URISyntaxException e) {
            return null;
        }
        return value;
    }

    /** Lưu địa chỉ API đã chuẩn hóa. Trả false nếu không hợp lệ (không ghi gì). */
    public static boolean saveApiBase(Context context, @Nullable String raw) {
        String normalized = normalizeApiBase(raw);
        if (normalized == null) return false;
        prefs(context).edit().putString(KEY_API_BASE_URL, normalized).commit();
        return true;
    }

    /** Địa chỉ API đã lưu (đã kiểm tra lại); null nếu chưa cấu hình hoặc không còn hợp lệ. */
    @Nullable
    public static String readApiBase(Context context) {
        return normalizeApiBase(prefs(context).getString(KEY_API_BASE_URL, null));
    }

    public static void clearPendingIfMatches(Context context, String callId) {
        if (TextUtils.isEmpty(callId)) return;
        if (callId.equals(prefs(context).getString(KEY_PENDING_CALL_ID, null))) {
            clearPending(context);
        }
    }
}
