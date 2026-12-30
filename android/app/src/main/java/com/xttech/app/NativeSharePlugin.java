package com.xttech.app;

import android.content.Intent;
import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONException;
import org.json.JSONObject;

/**
 * Cầu nối tệp chia sẻ vào app (xem ShareReceiverActivity / ShareInbox). Web hỏi `getPending`, đọc tệp qua
 * `convertFileSrc(path)` rồi gọi `clear`.
 */
@CapacitorPlugin(name = "NativeShare")
public class NativeSharePlugin extends Plugin {
    private static final String TAG = "NativeSharePlugin";
    private static final String EVENT = "shareReceived";

    @Override
    public void load() {
        super.load();
        ShareInbox.prune(getContext());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        notifyPending();
    }

    /** Người dùng tự chuyển về app sau khi tệp chép xong: không có intent mới nên báo ở đây (web bỏ qua lô đã biết). */
    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        notifyPending();
    }

    private void notifyPending() {
        if (ShareInbox.pending(getContext()) != null) notifyListeners(EVENT, new JSObject(), true);
    }

    @PluginMethod
    public void getPending(PluginCall call) {
        JSObject ret = new JSObject();
        JSONObject batch = ShareInbox.pending(getContext());
        try {
            ret.put("batch", batch == null ? JSONObject.NULL : JSObject.fromJSONObject(batch));
        } catch (JSONException e) {
            Log.w(TAG, "Danh sách chờ hỏng", e);
            call.reject("Không đọc được tệp chia sẻ");
            return;
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void clear(PluginCall call) {
        ShareInbox.clear(getContext(), call.getString("id"));
        call.resolve();
    }
}
