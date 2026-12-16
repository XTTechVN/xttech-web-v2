package com.xttech.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.util.Log;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;

/**
 * Giữ micro (và CPU) hoạt động trong lúc đang gọi, kể cả khi tắt màn hình / chuyển app.
 *
 * Android 11+ im lặng micro của app ở nền nếu không có foreground service kiểu "microphone".
 * Dịch vụ này CHỈ bật khi cuộc gọi bắt đầu (lúc app còn ở phía trước, Android 14 không cho bật từ nền)
 * và tắt ngay khi cuộc gọi kết thúc (JS gọi stopCallService, hoặc Activity bị hủy).
 */
public class CallForegroundService extends Service {
    private static final String TAG = "CallForegroundService";

    private static final String CHANNEL_ID = "call_ongoing";
    private static final int NOTIFICATION_ID = 7421;
    /** Chốt an toàn: dù JS quên báo kết thúc thì giữ CPU tối đa bấy nhiêu. */
    private static final long WAKELOCK_MAX_MS = 4L * 60L * 60L * 1000L;

    private PowerManager.WakeLock wakeLock;

    /** Bật dịch vụ. Trả false nếu hệ thống từ chối (thiếu quyền micro, app ở nền...). */
    public static boolean start(Context context) {
        try {
            ContextCompat.startForegroundService(context, new Intent(context, CallForegroundService.class));
            return true;
        } catch (Exception e) {
            Log.w(TAG, "Không bật được dịch vụ giữ micro cuộc gọi", e);
            return false;
        }
    }

    public static void stop(Context context) {
        try {
            context.stopService(new Intent(context, CallForegroundService.class));
        } catch (Exception e) {
            Log.w(TAG, "Không tắt được dịch vụ giữ micro cuộc gọi", e);
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        try {
            ensureChannel(this);
            Notification notification = buildNotification();
            int type = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
                : 0;
            ServiceCompat.startForeground(this, NOTIFICATION_ID, notification, type);
            acquireWakeLock();
        } catch (Exception e) {
            // Thiếu quyền RECORD_AUDIO hoặc bị chặn chạy từ nền: tự tắt, cuộc gọi vẫn chạy như cũ
            Log.w(TAG, "startForeground thất bại", e);
            stopSelf();
            return START_NOT_STICKY;
        }
        // Hệ thống giết dịch vụ thì không tự dựng lại (cuộc gọi cũng đã mất)
        return START_NOT_STICKY;
    }

    private Notification buildNotification() {
        Intent open = new Intent(this, MainActivity.class);
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(
            this, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_notification)
            .setColor(ContextCompat.getColor(this, R.color.notification_accent))
            .setContentTitle(getString(R.string.xt_call_ongoing_title))
            .setContentText(getString(R.string.xt_call_ongoing_text))
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setUsesChronometer(true)
            .setContentIntent(contentIntent)
            .build();
    }

    private static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || nm.getNotificationChannel(CHANNEL_ID) != null) return;
        NotificationChannel channel = new NotificationChannel(
            CHANNEL_ID,
            context.getString(R.string.xt_call_ongoing_channel_name),
            NotificationManager.IMPORTANCE_LOW
        );
        channel.setShowBadge(false);
        channel.setSound(null, null);
        channel.enableVibration(false);
        nm.createNotificationChannel(channel);
    }

    private void acquireWakeLock() {
        if (wakeLock != null && wakeLock.isHeld()) return;
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm == null) return;
        wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "XTTech::CallWakeLock");
        wakeLock.setReferenceCounted(false);
        wakeLock.acquire(WAKELOCK_MAX_MS);
    }

    @Override
    public void onDestroy() {
        if (wakeLock != null && wakeLock.isHeld()) {
            try {
                wakeLock.release();
            } catch (Exception ignored) {
                // Đã hết hạn tự nhả: bỏ qua
            }
        }
        wakeLock = null;
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
