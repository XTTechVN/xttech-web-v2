package com.xttech.app;

import android.content.Context;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Build;
import android.util.Log;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;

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

    // ------------------------------------------------------------------
    // Danh sách thiết bị phát: loa ngoài, loa trong, tai nghe có dây, tai nghe Bluetooth
    // Mã: "d:<id thiết bị>" (Android 12+), "k:speaker" / "k:earpiece" / "k:wired" (máy cũ chỉ đổi được loa ngoài / loa trong)
    // ------------------------------------------------------------------

    /** speaker | earpiece | wired | bluetooth; null = không dùng cho cuộc gọi. */
    private static String kindOf(int type) {
        switch (type) {
            case AudioDeviceInfo.TYPE_BUILTIN_SPEAKER:
                return "speaker";
            case AudioDeviceInfo.TYPE_BUILTIN_EARPIECE:
                return "earpiece";
            case AudioDeviceInfo.TYPE_WIRED_HEADSET:
            case AudioDeviceInfo.TYPE_WIRED_HEADPHONES:
            case AudioDeviceInfo.TYPE_USB_HEADSET:
                return "wired";
            case AudioDeviceInfo.TYPE_BLUETOOTH_SCO:
            case AudioDeviceInfo.TYPE_BLE_HEADSET:
            case AudioDeviceInfo.TYPE_HEARING_AID:
                return "bluetooth";
            default:
                return null;
        }
    }

    private static JSObject item(String id, String kind, String name, boolean selected) {
        JSObject o = new JSObject();
        o.put("id", id);
        o.put("kind", kind);
        o.put("name", name == null ? "" : name);
        o.put("selected", selected);
        return o;
    }

    /** Các thiết bị phát hiện có; thiết bị đang dùng đánh dấu `selected`. */
    static JSArray listOutputs(Context context) {
        JSArray out = new JSArray();
        AudioManager audio = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
        if (audio == null) return out;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                AudioDeviceInfo current = audio.getCommunicationDevice();
                boolean hasWired = false;
                for (AudioDeviceInfo d : audio.getAvailableCommunicationDevices()) {
                    String kind = kindOf(d.getType());
                    if (kind == null) continue;
                    if (kind.equals("wired")) {
                        if (hasWired) continue; // cắm cả hai kiểu có dây: chỉ hiện một dòng
                        hasWired = true;
                    }
                    boolean named = kind.equals("bluetooth");
                    out.put(item("d:" + d.getId(), kind, named && d.getProductName() != null ? d.getProductName().toString() : "",
                        current != null && current.getId() == d.getId()));
                }
            } else {
                boolean wired = false;
                boolean earpiece = false;
                for (AudioDeviceInfo d : audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
                    String kind = kindOf(d.getType());
                    if ("wired".equals(kind)) wired = true;
                    if ("earpiece".equals(kind)) earpiece = true;
                }
                boolean speaker = audio.isSpeakerphoneOn();
                if (earpiece) out.put(item("k:earpiece", "earpiece", "", !speaker && !wired));
                out.put(item("k:speaker", "speaker", "", speaker));
                if (wired) out.put(item("k:wired", "wired", "", !speaker));
            }
        } catch (Exception e) {
            Log.w(TAG, "Không liệt kê được thiết bị phát", e);
        }
        return out;
    }

    /** Chuyển tiếng cuộc gọi sang thiết bị có mã `id`; false nếu không chuyển được. */
    static boolean selectOutput(Context context, String id) {
        AudioManager audio = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
        if (audio == null || id == null) return false;
        try {
            if (audio.getMode() == AudioManager.MODE_NORMAL) {
                audio.setMode(AudioManager.MODE_IN_COMMUNICATION);
                modeChanged = true;
            }
            if (id.startsWith("k:")) {
                audio.setSpeakerphoneOn(id.equals("k:speaker"));
                return true;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && id.startsWith("d:")) {
                int deviceId = Integer.parseInt(id.substring(2));
                for (AudioDeviceInfo d : audio.getAvailableCommunicationDevices()) {
                    if (d.getId() == deviceId) return audio.setCommunicationDevice(d);
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "Không chuyển được thiết bị phát", e);
        }
        return false;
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
