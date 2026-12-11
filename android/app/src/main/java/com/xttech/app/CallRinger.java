package com.xttech.app;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.util.Log;

/**
 * Chuông + rung cuộc gọi đến khi app ĐANG MỞ (lúc đó không có thông báo native, JS gọi NativeCall.startRinging).
 * Làm giống thông báo cuộc gọi khi app tắt: chuông hệ thống, nhịp rung chung, theo chế độ Chuông / Rung / Im lặng của máy.
 *
 * Luôn tự dừng sau MAX_RING_MS phòng JS không gọi stop (WebView treo, trang bị tải lại).
 */
final class CallRinger {
    private static final String TAG = "CallRinger";
    private static final long MAX_RING_MS = 60_000L;

    private static final Handler handler = new Handler(Looper.getMainLooper());
    private static final Runnable autoStop = CallRinger::stop;

    private static MediaPlayer player;
    private static Vibrator vibrator;

    private CallRinger() {}

    /** Bắt đầu đổ chuông (dừng lượt trước nếu có). Không bao giờ ném lỗi. */
    static synchronized void start(Context context) {
        stop();
        Context app = context.getApplicationContext();
        AudioManager audio = (AudioManager) app.getSystemService(Context.AUDIO_SERVICE);
        int mode = audio != null ? audio.getRingerMode() : AudioManager.RINGER_MODE_NORMAL;
        if (mode == AudioManager.RINGER_MODE_SILENT) return;

        startVibration(app);
        if (mode == AudioManager.RINGER_MODE_NORMAL) {
            startSound(app);
        }
        handler.postDelayed(autoStop, MAX_RING_MS);
    }

    /** Dừng chuông + rung. An toàn khi gọi nhiều lần. */
    static synchronized void stop() {
        handler.removeCallbacks(autoStop);
        if (player != null) {
            try {
                player.stop();
            } catch (Exception ignored) {
                // Chưa phát / đã dừng
            }
            player.release();
            player = null;
        }
        if (vibrator != null) {
            try {
                vibrator.cancel();
            } catch (Exception ignored) {
                // Bỏ qua
            }
            vibrator = null;
        }
    }

    private static void startVibration(Context context) {
        try {
            Vibrator v;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vm = (VibratorManager) context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                v = vm != null ? vm.getDefaultVibrator() : null;
            } else {
                v = (Vibrator) context.getSystemService(Context.VIBRATOR_SERVICE);
            }
            if (v == null || !v.hasVibrator()) return;

            long[] pattern = CallNotificationHelper.VIBRATION_PATTERN;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                v.vibrate(
                    VibrationEffect.createWaveform(pattern, 0),
                    VibrationAttributes.createForUsage(VibrationAttributes.USAGE_RINGTONE)
                );
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                v.vibrate(VibrationEffect.createWaveform(pattern, 0), ringtoneAttributes());
            } else {
                v.vibrate(pattern, 0, ringtoneAttributes());
            }
            vibrator = v;
        } catch (Exception e) {
            Log.w(TAG, "Không rung được: " + e.getClass().getSimpleName());
        }
    }

    private static void startSound(Context context) {
        Uri uri = RingtoneManager.getActualDefaultRingtoneUri(context, RingtoneManager.TYPE_RINGTONE);
        if (uri == null) uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
        if (uri == null) return;
        MediaPlayer mp = new MediaPlayer();
        try {
            mp.setAudioAttributes(ringtoneAttributes());
            mp.setDataSource(context, uri);
            mp.setLooping(true);
            mp.prepare();
            mp.start();
            player = mp;
        } catch (Exception e) {
            Log.w(TAG, "Không phát được chuông: " + e.getClass().getSimpleName());
            mp.release();
        }
    }

    private static AudioAttributes ringtoneAttributes() {
        return new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build();
    }
}
