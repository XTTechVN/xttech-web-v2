package com.xttech.app;

import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.text.TextUtils;
import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Cầu nối JS <-> thông báo cuộc gọi đến native.
 *
 * Quy tắc chuyển hành động (answer/open/decline) cho JS để KHÔNG trùng:
 *  - App đang chạy (Activity + plugin đã có sẵn): phát sự kiện "callAction" (retainUntilConsumed) và KHÔNG lưu.
 *  - Khởi động nguội (Intent đầu tiên của Activity) hoặc receiver chạy khi app chưa chạy: lưu SharedPreferences,
 *    JS lấy bằng getPendingAction() (đọc xong là xóa, hết hạn sau 60 giây).
 */
@CapacitorPlugin(name = "NativeCall")
public class NativeCallPlugin extends Plugin {
    private static final String TAG = "NativeCallPlugin";

    /** Plugin đang sống (Activity còn); để receiver "Từ chối" phát sự kiện khi app đang chạy ngầm. */
    private static volatile NativeCallPlugin liveInstance;

    /** Intent đầu tiên (BridgeActivity.load gọi onNewIntent(getIntent())) = khởi động nguội. */
    private boolean initialIntentSeen = false;

    @Override
    public void load() {
        liveInstance = this;
    }

    @Override
    protected void handleOnDestroy() {
        CallRinger.stop();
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
        CallRinger.stop();
        call.resolve();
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

    @PluginMethod
    public void canUseFullScreenIntent(PluginCall call) {
        boolean allowed = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            NotificationManager nm = (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
            allowed = nm == null || nm.canUseFullScreenIntent();
        }
        JSObject ret = new JSObject();
        ret.put("value", allowed);
        call.resolve(ret);
    }

    @PluginMethod
    public void openFullScreenIntentSettings(PluginCall call) {
        Context context = getContext();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                Intent intent = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT);
                intent.setData(Uri.parse("package:" + context.getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(intent);
            }
            call.resolve();
        } catch (Exception e) {
            Log.w(TAG, "Không mở được màn hình cấp quyền full-screen, mở thông tin ứng dụng", e);
            try {
                Intent fallback = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                fallback.setData(Uri.fromParts("package", context.getPackageName(), null));
                fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(fallback);
                call.resolve();
            } catch (Exception inner) {
                call.reject("Không mở được cài đặt: " + inner.getMessage());
            }
        }
    }
}
