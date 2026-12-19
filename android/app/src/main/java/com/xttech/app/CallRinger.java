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
 * Chuông + rung cuộc gọi đến, dùng chung cho hai chủ sở hữu:
 *  - APP: app đang mở, JS gọi NativeCall.startRinging;
 *  - SERVICE: CallRingService khi app không mở.
 * Chuông hệ thống, nhịp rung chung, theo chế độ Chuông / Rung / Im lặng của máy. Mỗi chủ chỉ tắt được chuông của mình.
 *
 * Luôn tự dừng sau thời hạn phòng không ai gọi stop (WebView treo, trang bị tải lại).
 */
final class CallRinger {
    private static final String TAG = "CallRinger";
    private static final long MAX_RING_MS = 60_000L;

    enum Owner { APP, SERVICE }

    private static final Handler handler = new Handler(Looper.getMainLooper());
    private static final Runnable autoStop = CallRinger::release;

    private static Owner owner;

    private static MediaPlayer player;
    private static Vibrator vibrator;

    private CallRinger() {}

    /** App đang mở: bắt đầu đổ chuông; dịch vụ đang reo thì giữ nguyên. Không bao giờ ném lỗi. */
    static synchronized void start(Context context) {
        if (owner == Owner.SERVICE) return;
        play(context, Owner.APP, MAX_RING_MS, true);
    }

    /** Dịch vụ nền đổ chuông trong durationMs; withSound = false thì chỉ rung. */
    static synchronized void startForService(Context context, long durationMs, boolean withSound) {
        play(context, Owner.SERVICE, durationMs, withSound);
    }

    private static void play(Context context, Owner who, long durationMs, boolean withSound) {
        release();
        owner = who;
        Context app = context.getApplicationContext();
        AudioManager audio = (AudioManager) app.getSystemService(Context.AUDIO_SERVICE);
        int mode = audio != null ? audio.getRingerMode() : AudioManager.RINGER_MODE_NORMAL;
        if (mode == AudioManager.RINGER_MODE_SILENT) return;

        startVibration(app);
        if (withSound && mode == AudioManager.RINGER_MODE_NORMAL) {
            startSound(app);
        }
        handler.postDelayed(autoStop, durationMs);
    }

    /** Dừng chuông + rung nếu đang thuộc chủ who. An toàn khi gọi nhiều lần. */
    static synchronized void stop(Owner who) {
        if (owner == who) release();
    }

    private static synchronized void release() {
        owner = null;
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
        Uri custom = RingtoneManager.getActualDefaultRingtoneUri(context, RingtoneManager.TYPE_RINGTONE);
        // Nhạc chuông tùy chọn không đọc được thì lùi về chuông mặc định
        if (custom != null && playSound(context, custom)) return;
        Uri fallback = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
        if (fallback != null) playSound(context, fallback);
    }

    private static boolean playSound(Context context, Uri uri) {
        MediaPlayer mp = new MediaPlayer();
        try {
            mp.setAudioAttributes(ringtoneAttributes());
            mp.setDataSource(context, uri);
            mp.setLooping(true);
            mp.prepare();
            mp.start();
            player = mp;
            return true;
        } catch (Exception e) {
            Log.w(TAG, "Không phát được chuông: " + e.getClass().getSimpleName());
            mp.release();
            return false;
        }
    }

    private static AudioAttributes ringtoneAttributes() {
        return new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build();
    }
}
