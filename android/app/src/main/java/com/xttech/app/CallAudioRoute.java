package com.xttech.app;

import android.content.Context;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Build;
import android.util.Log;

/**
 * Chọn loa ngoài / loa trong (hoặc tai nghe, Bluetooth đang cắm) cho tiếng cuộc gọi.
 * WebView không có công tắc này nên JS gọi qua plugin NativeCall.setSpeaker.
 */
final class CallAudioRoute {
    private static final String TAG = "CallAudioRoute";

    /** true nếu chính ta đã đổi AudioManager mode (để trả lại khi hết cuộc gọi). */
    private static boolean modeChanged = false;

    private CallAudioRoute() {}

    /** Trả false nếu máy không đổi được. enabled = true: loa ngoài; false: loa trong / tai nghe. */
    static boolean setSpeaker(Context context, boolean enabled) {
        AudioManager audio = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
        if (audio == null) return false;
        try {
            if (audio.getMode() == AudioManager.MODE_NORMAL) {
                audio.setMode(AudioManager.MODE_IN_COMMUNICATION);
                modeChanged = true;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                return setCommunicationDevice(audio, enabled);
            }
            audio.setSpeakerphoneOn(enabled);
            return true;
        } catch (Exception e) {
            Log.w(TAG, "Không đổi được loa cuộc gọi", e);
            return false;
        }
    }

    /** Hết cuộc gọi: trả định tuyến về mặc định của hệ thống. */
    static void reset(Context context) {
        AudioManager audio = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
        if (audio == null) return;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                audio.clearCommunicationDevice();
            } else {
                audio.setSpeakerphoneOn(false);
            }
        } catch (Exception e) {
            Log.w(TAG, "Không trả được định tuyến âm thanh", e);
        }
        // Tách riêng để lỗi ở trên không làm máy kẹt ở MODE_IN_COMMUNICATION
        if (modeChanged) {
            try {
                audio.setMode(AudioManager.MODE_NORMAL);
            } catch (Exception e) {
                Log.w(TAG, "Không trả được AudioManager mode", e);
            }
            modeChanged = false;
        }
    }

    private static boolean setCommunicationDevice(AudioManager audio, boolean speaker) {
        AudioDeviceInfo target = null;
        int rank = Integer.MAX_VALUE;
        for (AudioDeviceInfo d : audio.getAvailableCommunicationDevices()) {
            int type = d.getType();
            int r;
            if (speaker) {
                r = type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER ? 0 : Integer.MAX_VALUE;
            } else if (type == AudioDeviceInfo.TYPE_WIRED_HEADSET || type == AudioDeviceInfo.TYPE_WIRED_HEADPHONES
                || type == AudioDeviceInfo.TYPE_USB_HEADSET) {
                r = 0;
            } else if (type == AudioDeviceInfo.TYPE_BLUETOOTH_SCO || type == AudioDeviceInfo.TYPE_BLE_HEADSET) {
                r = 1;
            } else if (type == AudioDeviceInfo.TYPE_BUILTIN_EARPIECE) {
                r = 2;
            } else {
                r = Integer.MAX_VALUE;
            }
            if (r < rank) {
                rank = r;
                target = d;
            }
        }
        return target != null && audio.setCommunicationDevice(target);
    }
}
