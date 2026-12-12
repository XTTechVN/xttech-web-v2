package com.xttech.app;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;

import androidx.annotation.Nullable;

/**
 * Màn cài đặt riêng của hãng máy, dùng chung cho MainActivity, NativeTrackingPlugin và NativeCallPlugin.
 */
final class OemSettings {
    private static final String TAG = "OemSettings";

    private OemSettings() {}

    /**
     * Mở màn "Tự khởi chạy" theo hãng; hãng khác hoặc máy không có màn đó thì mở thông tin ứng dụng.
     * Trả false khi cả hai đều không mở được.
     */
    static boolean openAutoStart(Context context) {
        ComponentName component = autoStartComponent();
        if (component != null) {
            try {
                // Không dò bằng resolveActivity: Android 11+ ẩn gói khác nên luôn trả null
                start(context, new Intent().setComponent(component));
                return true;
            } catch (Exception e) {
                Log.w(TAG, "Không mở được màn Tự khởi chạy của hãng, mở thông tin ứng dụng", e);
            }
        }
        return openAppDetails(context);
    }

    /** Màn "Thông tin ứng dụng" của hệ thống. */
    static boolean openAppDetails(Context context) {
        try {
            Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            intent.setData(Uri.fromParts("package", context.getPackageName(), null));
            start(context, intent);
            return true;
        } catch (Exception e) {
            Log.e(TAG, "Không mở được thông tin ứng dụng", e);
            return false;
        }
    }

    /** Mở một màn cài đặt; context không phải Activity thì cần task mới. */
    static void start(Context context, Intent intent) {
        if (!(context instanceof Activity)) {
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        }
        context.startActivity(intent);
    }

    @Nullable
    private static ComponentName autoStartComponent() {
        String m = Build.MANUFACTURER != null ? Build.MANUFACTURER.toLowerCase(java.util.Locale.ROOT) : "";
        if (m.contains("xiaomi") || m.contains("redmi") || m.contains("poco")) {
            return new ComponentName("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity");
        }
        if (m.contains("oppo") || m.contains("realme") || m.contains("oneplus")) {
            return new ComponentName("com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity");
        }
        if (m.contains("vivo") || m.contains("iqoo")) {
            return new ComponentName("com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.PurviewTabActivity");
        }
        if (m.contains("huawei") || m.contains("honor")) {
            return new ComponentName("com.huawei.systemmanager", "com.huawei.systemmanager.optimize.process.ProtectActivity");
        }
        if (m.contains("samsung")) {
            return new ComponentName("com.samsung.android.lool", "com.samsung.android.sm.ui.battery.BatteryActivity");
        }
        return null;
    }
}
