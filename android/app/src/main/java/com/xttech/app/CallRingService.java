package com.xttech.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.Log;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;

import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;

/**
 * Dịch vụ nền đổ chuông cuộc gọi đến khi app không mở: tự phát chuông + rung (CallRinger) nên chuông không mất
 * khi ROM gỡ thông báo. Thông báo của dịch vụ nằm ở kênh không tiếng "call_ringing".
 *
 * Chỉ có MỘT cuộc đang reo ({@link #active}); cuộc thứ hai chỉ có thông báo im lặng. Trạng thái tĩnh
 * được bảo vệ bằng {@link #LOCK} vì start/stop đến từ luồng FCM, luồng plugin và luồng chính.
 */
public class CallRingService extends Service {
    private static final String TAG = "CallRingService";

    private static final int NOTIFICATION_ID = 7422;
    private static final String ACTION_SILENCE = "com.xttech.app.CALL_RING_SILENCE";
    private static final long ENDED_MEMORY_MS = 120_000L;

    private static final Object LOCK = new Object();
    private static final Handler handler = new Handler(Looper.getMainLooper());
    /** callId đã kết thúc gần đây (chỉ giữ trong RAM): không reo lại, kể cả khi stop tới trước onStartCommand. */
    private static final Map<String, Long> ended = new HashMap<>();

    @Nullable
    private static Call active;
    @Nullable
    private static CallRingService instance;

    /** Cuộc gọi instance này đang đổ chuông. */
    @Nullable
    private String ringingCallId;
    @Nullable
    private Runnable expireTask;
    @Nullable
    private PowerManager.WakeLock wakeLock;

    private static final class Call {
        final CallNotificationHelper.CallInfo info;
        @Nullable
        final String declineToken;

        Call(CallNotificationHelper.CallInfo info, @Nullable String declineToken) {
            this.info = info;
            this.declineToken = declineToken;
        }

        boolean isLive() {
            return info.expiresAt > System.currentTimeMillis();
        }
    }

    /**
     * Nhận cuộc gọi đến. Trả false nếu không dùng được dịch vụ (người gọi đăng thông báo kiểu cũ).
     */
    static boolean start(Context context, CallNotificationHelper.CallInfo info, @Nullable String declineToken) {
        Context app = context.getApplicationContext();
        synchronized (LOCK) {
            if (wasEnded(info.callId)) return true;
            if (!canShowNotification(app)) return false;
            if (active != null && active.isLive()) {
                // Trùng callId: bỏ qua. Cuộc thứ hai: chỉ thông báo im lặng, không đụng chuông đang reo
                if (!active.info.callId.equals(info.callId)) {
                    CallNotificationHelper.postSilentNotification(app, info, declineToken);
                }
                return true;
            }
            active = new Call(info, declineToken);
            try {
                ContextCompat.startForegroundService(app, new Intent(app, CallRingService.class));
                return true;
            } catch (Exception e) {
                Log.w(TAG, "Không bật được dịch vụ đổ chuông, dùng thông báo kiểu cũ", e);
                active = null;
                return false;
            }
        }
    }

    /**
     * Dừng đúng cuộc callId. Không gọi stopService: dịch vụ chưa startForeground mà bị dừng sẽ làm crash app,
     * instance tự dừng sau khi đã startForeground.
     */
    static void stop(String callId) {
        synchronized (LOCK) {
            ended.put(callId, System.currentTimeMillis());
            if (active == null || !active.info.callId.equals(callId)) return;
            active = null;
            CallRinger.stop(CallRinger.Owner.SERVICE);
            final CallRingService service = instance;
            if (service != null) {
                handler.post(service::finishIfIdle);
            }
        }
    }

    /** Cuộc gọi này còn do dịch vụ giữ (đang đổ chuông) không. */
    static boolean isRinging(String callId) {
        synchronized (LOCK) {
            return active != null && active.info.callId.equals(callId) && active.isLive();
        }
    }

    /** Intent cho deleteIntent: người dùng vuốt bỏ thông báo thì tắt chuông (không tính là từ chối). */
    static Intent silenceIntent(Context context, String callId) {
        Intent intent = new Intent(context, CallRingService.class);
        intent.setAction(ACTION_SILENCE);
        intent.putExtra(CallNotificationHelper.EXTRA_CALL_ID, callId);
        return intent;
    }

    private static boolean wasEnded(String callId) {
        long now = System.currentTimeMillis();
        for (Iterator<Long> it = ended.values().iterator(); it.hasNext(); ) {
            if (now - it.next() >= ENDED_MEMORY_MS) it.remove();
        }
        return ended.containsKey(callId);
    }

    /** Người dùng tắt thông báo app hoặc tắt kênh cuộc gọi thì không chạy dịch vụ. */
    private static boolean canShowNotification(Context context) {
        if (!NotificationManagerCompat.from(context).areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return true;
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return false;
        NotificationChannel channel = nm.getNotificationChannel(CallNotificationHelper.CHANNEL_ID);
        return channel == null || channel.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        synchronized (LOCK) {
            instance = this;
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        synchronized (LOCK) {
            if (intent != null && ACTION_SILENCE.equals(intent.getAction())) {
                // Đến bằng startService nên không bắt buộc startForeground (gọi lại sẽ hiện lại thông báo vừa vuốt)
                String callId = intent.getStringExtra(CallNotificationHelper.EXTRA_CALL_ID);
                if (callId != null) stop(callId);
                if (active == null && ringingCallId == null) stopSelf(startId);
                return START_NOT_STICKY;
            }

            Call call = active;
            if (call == null || !call.isLive()) {
                // Cuộc đã hủy/hết hạn trước khi dịch vụ kịp chạy: vẫn phải startForeground rồi mới dừng
                active = null;
                releaseRinging();
                startThenRemove(phoneCallType());
                stopSelf(startId);
                return START_NOT_STICKY;
            }

            try {
                ServiceCompat.startForeground(this, NOTIFICATION_ID,
                    CallNotificationHelper.buildRingingNotification(this, call.info, call.declineToken), phoneCallType());
            } catch (Exception e) {
                Log.w(TAG, "startForeground kiểu phoneCall thất bại, dùng thông báo kiểu cũ", e);
                active = null;
                releaseRinging();
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                    startThenRemove(ServiceInfo.FOREGROUND_SERVICE_TYPE_SHORT_SERVICE);
                }
                CallNotificationHelper.postInsistentNotification(this, call.info, call.declineToken);
                stopSelf(startId);
                return START_NOT_STICKY;
            }

            if (!call.info.callId.equals(ringingCallId)) {
                ring(call);
            }
        }
        return START_NOT_STICKY;
    }

    private static int phoneCallType() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q ? ServiceInfo.FOREGROUND_SERVICE_TYPE_PHONE_CALL : 0;
    }

    /** Đáp ứng yêu cầu startForeground của hệ thống bằng thông báo tạm rồi gỡ ngay. */
    private void startThenRemove(int type) {
        try {
            CallNotificationHelper.ensureChannel(this);
            Notification placeholder = new NotificationCompat.Builder(this, CallNotificationHelper.RINGING_CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_notification)
                .setContentTitle(getString(R.string.xt_call_unknown_caller))
                .build();
            ServiceCompat.startForeground(this, NOTIFICATION_ID, placeholder, type);
            ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        } catch (Exception e) {
            Log.e(TAG, "startForeground tạm thất bại (type=" + type + ")", e);
        }
    }

    private void ring(Call call) {
        releaseRinging();
        ringingCallId = call.info.callId;
        long remaining = Math.max(1L, call.info.expiresAt - System.currentTimeMillis());

        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "XTTech::CallRingWakeLock");
            wakeLock.setReferenceCounted(false);
            wakeLock.acquire(remaining);
        }

        startRinger(remaining);
        showCallScreen(call);

        final String callId = call.info.callId;
        expireTask = () -> stop(callId);
        handler.postDelayed(expireTask, remaining);
    }

    /**
     * Tự mở màn hình cuộc gọi: có ROM gỡ luôn thông báo cuộc gọi nên không trông được vào fullScreenIntent.
     * Android 10+ chỉ cho mở từ nền khi người dùng bật "Hiển thị trên ứng dụng khác"; bị chặn thì hệ thống lờ đi.
     */
    private void showCallScreen(Call call) {
        CallNotificationHelper.CallInfo info = call.info;
        try {
            Log.i(TAG, "Mở màn hình cuộc gọi: canDrawOverlays="
                + (Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(this)));
            startActivity(CallNotificationHelper.buildScreenIntent(this, info.callId, info.conversationId, info.video,
                info.fromName, info.expiresAt, call.declineToken));
        } catch (Exception e) {
            Log.w(TAG, "Không mở được màn hình cuộc gọi", e);
        }
    }

    /**
     * Im lặng/rung do CallRinger xử lý theo chế độ máy. Ở đây chặn thêm: Không làm phiền (trừ khi kênh được vượt),
     * kênh cuộc gọi bị hạ mức im lặng, và đang có cuộc gọi khác (chỉ rung).
     */
    private void startRinger(long durationMs) {
        boolean alert = true;
        boolean sound = true;
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = nm.getNotificationChannel(CallNotificationHelper.CHANNEL_ID);
            boolean bypassDnd = channel != null && channel.canBypassDnd();
            if (channel != null) {
                alert = channel.getImportance() >= NotificationManager.IMPORTANCE_DEFAULT;
                sound = channel.getSound() != null;
            }
            int filter = nm.getCurrentInterruptionFilter();
            boolean dnd = filter != NotificationManager.INTERRUPTION_FILTER_ALL
                && filter != NotificationManager.INTERRUPTION_FILTER_UNKNOWN;
            if (dnd && !bypassDnd) alert = false;
        }
        AudioManager audio = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (audio != null) {
            int mode = audio.getMode();
            if (mode == AudioManager.MODE_IN_CALL || mode == AudioManager.MODE_IN_COMMUNICATION) sound = false;
        }
        Log.i(TAG, "Đổ chuông: alert=" + alert + ", sound=" + sound
            + ", ringerMode=" + (audio != null ? audio.getRingerMode() : -1) + ", durationMs=" + durationMs);
        if (alert) {
            CallRinger.startForService(this, durationMs, sound);
        }
    }

    /** Dừng dịch vụ khi không còn cuộc nào; còn cuộc khác đang chờ onStartCommand thì giữ nguyên. */
    private void finishIfIdle() {
        synchronized (LOCK) {
            if (active != null) return;
            releaseRinging();
            ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
            stopSelf();
        }
    }

    /** Nhả hẹn giờ + wake lock của lượt chuông hiện tại và tắt chuông của dịch vụ. */
    private void releaseRinging() {
        if (expireTask != null) {
            handler.removeCallbacks(expireTask);
            expireTask = null;
        }
        if (wakeLock != null && wakeLock.isHeld()) {
            try {
                wakeLock.release();
            } catch (Exception ignored) {
                // Đã hết hạn tự nhả
            }
        }
        wakeLock = null;
        if (ringingCallId != null) {
            ringingCallId = null;
            CallRinger.stop(CallRinger.Owner.SERVICE);
        }
    }

    @Override
    public void onDestroy() {
        synchronized (LOCK) {
            // Bị hệ thống hủy giữa chừng: bỏ cuộc đang reo; cuộc mới đang chờ instance khác thì giữ
            if (active != null && active.info.callId.equals(ringingCallId)) {
                active = null;
            }
            releaseRinging();
            if (instance == this) {
                instance = null;
            }
        }
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
