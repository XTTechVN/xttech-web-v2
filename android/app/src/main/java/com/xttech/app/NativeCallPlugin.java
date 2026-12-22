package com.xttech.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.media.AudioDeviceCallback;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;
import android.text.TextUtils;
import android.util.Log;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * Cầu nối JS <-> thông báo cuộc gọi đến native.
 *
 * Quy tắc chuyển hành động (answer/open/decline) cho JS để KHÔNG trùng:
 *  - App đang chạy (Activity + plugin đã có sẵn): phát sự kiện "callAction" (retainUntilConsumed) và KHÔNG lưu.
 *  - Khởi động nguội (Intent đầu tiên của Activity) hoặc receiver chạy khi app chưa chạy: lưu SharedPreferences,
 *    JS lấy bằng getPendingAction() (đọc xong là xóa, hết hạn sau 60 giây).
 */
@CapacitorPlugin(
    name = "NativeCall",
    // Android 12+: cần để thấy và chọn tai nghe Bluetooth trong cuộc gọi
    permissions = { @Permission(alias = "bluetooth", strings = { "android.permission.BLUETOOTH_CONNECT" }) }
)
public class NativeCallPlugin extends Plugin {
    private static final String TAG = "NativeCallPlugin";

    /** Plugin đang sống (Activity còn); để receiver "Từ chối" phát sự kiện khi app đang chạy ngầm. */
    private static volatile NativeCallPlugin liveInstance;

    /** Hỏi quyền Bluetooth tối đa một lần mỗi lần mở app (hỏi liên tục sẽ bị hệ thống chặn hẳn). */
    private static boolean bluetoothAsked = false;

    /** Cắm / rút tai nghe, Bluetooth kết nối / ngắt: báo JS danh sách thiết bị phát mới. */
    private AudioDeviceCallback deviceCallback;

    /** Intent đầu tiên (BridgeActivity.load gọi onNewIntent(getIntent())) = khởi động nguội. */
    private boolean initialIntentSeen = false;

    @Override
    public void load() {
        liveInstance = this;
    }

    /** Cả khi vừa đóng hộp thoại hệ thống (WebView không phát visibilitychange): JS đọc lại trạng thái quyền. */
    @Override
    protected void handleOnResume() {
        notifyListeners("appResume", new JSObject());
    }

    @Override
    protected void handleOnDestroy() {
        CallRinger.stop(CallRinger.Owner.APP);
        CallForegroundService.stop(getContext());
        unwatchAudioDevices();
        CallAudioRoute.reset(getContext());
        if (liveInstance == this) {
            liveInstance = null;
        }
    }

    /** App đang mở có cuộc gọi đến: chuông hệ thống + rung theo chế độ của máy (thay tiếng bíp của web). */
    @PluginMethod
    public void startRinging(PluginCall call) {
        CallRinger.start(getContext());
        call.resolve();
    }

    @PluginMethod
    public void stopRinging(PluginCall call) {
        CallRinger.stop(CallRinger.Owner.APP);
        call.resolve();
    }

    /** Cuộc gọi bắt đầu (micro đã mở): bật dịch vụ nền giữ micro để tắt màn hình vẫn nói được. */
    @PluginMethod
    public void startCallService(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("started", CallForegroundService.start(getContext()));
        call.resolve(ret);
    }

    @PluginMethod
    public void stopCallService(PluginCall call) {
        CallForegroundService.stop(getContext());
        unwatchAudioDevices();
        CallAudioRoute.reset(getContext());
        call.resolve();
    }

    /** Loa ngoài (enabled = true) hoặc loa trong / tai nghe (false) cho tiếng cuộc gọi. */
    @PluginMethod
    public void setSpeaker(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", true));
        JSObject ret = new JSObject();
        ret.put("applied", CallAudioRoute.setSpeaker(getContext(), enabled));
        call.resolve(ret);
    }

    private JSObject outputsPayload() {
        JSObject ret = new JSObject();
        ret.put("outputs", CallAudioRoute.listOutputs(getContext()));
        return ret;
    }

    /** Danh sách thiết bị phát (loa ngoài, loa trong, tai nghe…) và thiết bị đang dùng; bắt đầu theo dõi cắm / rút thiết bị. */
    @PluginMethod
    public void getAudioOutputs(PluginCall call) {
        watchAudioDevices();
        call.resolve(outputsPayload());
    }

    @PluginMethod
    public void setAudioOutput(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("applied", CallAudioRoute.selectOutput(getContext(), call.getString("id", "")));
        call.resolve(ret);
    }

    /** Android 12+: xin quyền BLUETOOTH_CONNECT (một lần mỗi lần mở app); máy cũ hơn không cần. */
    @PluginMethod
    public void requestBluetoothAccess(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || getPermissionState("bluetooth") == PermissionState.GRANTED || bluetoothAsked) {
            resolveBluetooth(call);
            return;
        }
        bluetoothAsked = true;
        requestPermissionForAlias("bluetooth", call, "onBluetoothResult");
    }

    @PermissionCallback
    private void onBluetoothResult(PluginCall call) {
        resolveBluetooth(call);
    }

    private void resolveBluetooth(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", Build.VERSION.SDK_INT < Build.VERSION_CODES.S || getPermissionState("bluetooth") == PermissionState.GRANTED);
        call.resolve(ret);
    }

    private void watchAudioDevices() {
        if (deviceCallback != null) return;
        AudioManager audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        if (audio == null) return;
        deviceCallback = new AudioDeviceCallback() {
            @Override
            public void onAudioDevicesAdded(AudioDeviceInfo[] added) {
                notifyListeners("audioOutputsChanged", outputsPayload());
            }

            @Override
            public void onAudioDevicesRemoved(AudioDeviceInfo[] removed) {
                notifyListeners("audioOutputsChanged", outputsPayload());
            }
        };
        audio.registerAudioDeviceCallback(deviceCallback, new Handler(Looper.getMainLooper()));
    }

    private void unwatchAudioDevices() {
        if (deviceCallback == null) return;
        AudioManager audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        if (audio != null) audio.unregisterAudioDeviceCallback(deviceCallback);
        deviceCallback = null;
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        boolean coldStart = !initialIntentSeen;
        initialIntentSeen = true;

        CallNotificationHelper.CallInfo info = CallNotificationHelper.fromIntent(intent);
        if (info == null) return;
        CallNotificationHelper.consumeIntent(intent);

        Context context = getContext();
        // Activity lên foreground vì cuộc gọi: JS lo giao diện và chuông, tắt chuông/thông báo native
        CallNotificationHelper.cancelNotification(context, info.callId);

        if (coldStart) {
            CallNotificationHelper.savePending(context, info);
        } else {
            notifyListeners("callAction", info.toJs(), true);
        }
    }

    /**
     * Dùng từ CallActionReceiver: app đang chạy -> phát sự kiện, ngược lại -> lưu chờ JS đọc.
     */
    public static void dispatchOrStore(Context context, CallNotificationHelper.CallInfo info) {
        NativeCallPlugin plugin = liveInstance;
        if (plugin != null) {
            try {
                plugin.notifyListeners("callAction", info.toJs(), true);
                return;
            } catch (Exception e) {
                Log.w(TAG, "Không phát được sự kiện callAction, chuyển sang lưu chờ", e);
            }
        }
        CallNotificationHelper.savePending(context, info);
    }

    @PluginMethod
    public void getPendingAction(PluginCall call) {
        CallNotificationHelper.CallInfo info = CallNotificationHelper.readAndClearPending(getContext());
        if (info == null) {
            JSObject none = new JSObject();
            none.put("action", CallNotificationHelper.ACTION_NONE);
            call.resolve(none);
            return;
        }
        call.resolve(info.toJs());
    }

    /**
     * JS truyền địa chỉ API (BASE_API_URL, không gồm /api/v1) để nút "Từ chối" báo được cho người gọi khi app tắt.
     * Chỉ nhận http:// hoặc https://; không hợp lệ thì reject và không ghi gì.
     */
    @PluginMethod
    public void configure(PluginCall call) {
        String apiBaseUrl = call.getString("apiBaseUrl");
        if (!CallNotificationHelper.saveApiBase(getContext(), apiBaseUrl)) {
            call.reject("apiBaseUrl không hợp lệ");
            return;
        }
        call.resolve();
    }

    @PluginMethod
    public void cancelCall(PluginCall call) {
        String callId = call.getString("callId");
        if (!TextUtils.isEmpty(callId)) {
            CallNotificationHelper.cancelNotification(getContext(), callId);
            CallNotificationHelper.clearPendingIfMatches(getContext(), callId);
        }
        call.resolve();
    }

    /** Trạng thái các quyền quyết định cuộc gọi đến có hiện được khi app không mở hay không. */
    @PluginMethod
    public void getCallReadiness(PluginCall call) {
        Context context = getContext();
        JSObject ret = new JSObject();
        ret.put("notifications", NotificationManagerCompat.from(context).areNotificationsEnabled());
        ret.put("callChannel", isCallChannelReady(context));
        ret.put("fullScreenIntent", canUseFullScreenIntent(context));
        ret.put("batteryUnrestricted", isBatteryUnrestricted(context));
        ret.put("overlay", Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(context));
        ret.put("manufacturer", Build.MANUFACTURER != null ? Build.MANUFACTURER : "");
        call.resolve(ret);
    }

    /** Mở màn cài đặt ứng với một mục của getCallReadiness; không mở được thì mở thông tin ứng dụng. */
    @PluginMethod
    public void openCallSettings(PluginCall call) {
        Context context = getContext();
        String target = call.getString("target", "");
        boolean opened;
        try {
            if ("autoStart".equals(target)) {
                opened = OemSettings.openAutoStart(context);
            } else {
                Intent intent = callSettingsIntent(context, target);
                if (intent == null) {
                    opened = OemSettings.openAppDetails(context);
                } else {
                    OemSettings.start(context, intent);
                    opened = true;
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "Không mở được màn cài đặt " + target + ", mở thông tin ứng dụng", e);
            opened = OemSettings.openAppDetails(context);
        }
        if (opened) {
            call.resolve();
        } else {
            call.reject("Không mở được cài đặt");
        }
    }

    /** null = máy không có màn riêng cho mục này. */
    @Nullable
    private static Intent callSettingsIntent(Context context, String target) {
        String packageName = context.getPackageName();
        Uri packageUri = Uri.parse("package:" + packageName);
        switch (target) {
            case "notifications":
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return null;
                return new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, packageName);
            case "callChannel":
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return null;
                CallNotificationHelper.ensureChannel(context);
                return new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
                    .putExtra(Settings.EXTRA_CHANNEL_ID, CallNotificationHelper.CHANNEL_ID);
            case "fullScreenIntent":
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) return null;
                return new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, packageUri);
            case "overlay":
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return null;
                // Android 11+ bỏ qua Uri và mở danh sách ứng dụng
                return new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, packageUri);
            case "battery":
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return null;
                // Đã được miễn thì hộp thoại xin quyền không hiện gì: mở danh sách tối ưu pin
                return isBatteryUnrestricted(context)
                    ? new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
                    : new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, packageUri);
            default:
                return null;
        }
    }

    private static boolean isCallChannelReady(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return true;
        CallNotificationHelper.ensureChannel(context);
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return true;
        NotificationChannel channel = nm.getNotificationChannel(CallNotificationHelper.CHANNEL_ID);
        return channel != null && channel.getImportance() >= NotificationManager.IMPORTANCE_HIGH;
    }

    private static boolean canUseFullScreenIntent(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) return true;
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        return nm == null || nm.canUseFullScreenIntent();
    }

    private static boolean isBatteryUnrestricted(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return true;
        PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        return pm == null || pm.isIgnoringBatteryOptimizations(context.getPackageName());
    }
}
