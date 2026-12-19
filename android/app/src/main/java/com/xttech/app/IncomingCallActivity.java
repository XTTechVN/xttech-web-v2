package com.xttech.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.TextUtils;
import android.util.Log;
import android.view.WindowManager;
import android.widget.ImageButton;
import android.widget.TextView;

import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;

import java.util.Locale;

/**
 * Màn hình cuộc gọi đến native (như Zalo/Messenger): đích của thông báo cuộc gọi (bấm thân + toàn màn hình).
 *
 * Chỉ là lớp giao diện, không có logic riêng:
 *  - "Từ chối": gửi đúng broadcast của nút trên thông báo tới CallActionReceiver (tắt chuông, báo máy chủ), rồi đóng.
 *    App ERP KHÔNG mở, người dùng về chỗ cũ (màn hình khóa / app khác).
 *  - "Nghe": mở MainActivity với hành động answer (đúng intent của nút "Nghe" trên thông báo), rồi đóng.
 *  - Back: chỉ ẩn màn hình, thông báo + chuông vẫn còn.
 *  - Cuộc gọi kết thúc ở đâu đó (CallNotificationHelper.cancelNotification) hoặc hết giờ: tự đóng.
 *
 * Chạy ở task riêng (manifest: taskAffinity="", excludeFromRecents) để không kéo app ERP lên.
 * Hiện trên màn hình khóa (manifest showWhenLocked/turnScreenOn): màn hình chỉ có tên người gọi, giống nội dung
 * thông báo vốn đã hiện công khai trên màn hình khóa, không có dữ liệu ERP.
 */
public class IncomingCallActivity extends AppCompatActivity {
    private static final String TAG = "IncomingCallActivity";

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable expireTask = this::finish;

    @Nullable
    private CallNotificationHelper.CallInfo info;
    @Nullable
    private String declineToken;
    private boolean receiverRegistered = false;

    private final BroadcastReceiver dismissReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            String callId = intent.getStringExtra(CallNotificationHelper.EXTRA_CALL_ID);
            if (info != null && TextUtils.equals(callId, info.callId)) {
                finish();
            }
        }
    };

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        applyLockScreenFlags();
        setContentView(R.layout.activity_incoming_call);

        findViewById(R.id.xt_call_decline).setOnClickListener(v -> decline());
        findViewById(R.id.xt_call_answer).setOnClickListener(v -> answer());

        ContextCompat.registerReceiver(
            this,
            dismissReceiver,
            new IntentFilter(CallNotificationHelper.BROADCAST_CALL_DISMISS),
            ContextCompat.RECEIVER_NOT_EXPORTED
        );
        receiverRegistered = true;

        bind(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        bind(intent);
    }

    /** Hiển thị cuộc gọi trong Intent; Intent hỏng / hết hạn / cuộc gọi đã kết thúc thì đóng ngay. */
    private void bind(@Nullable Intent intent) {
        CallNotificationHelper.CallInfo next = CallNotificationHelper.fromIntent(intent);
        // Gắn sau khi đã đăng ký receiver: kiểm tra còn reo/còn thông báo không để bắt trường hợp lỡ tín hiệu đóng
        if (next == null || !(CallRingService.isRinging(next.callId)
            || CallNotificationHelper.isNotificationActive(this, next.callId))) {
            finish();
            return;
        }
        info = next;
        declineToken = intent.getStringExtra(CallNotificationHelper.EXTRA_DECLINE_TOKEN);

        String name = TextUtils.isEmpty(next.fromName) ? getString(R.string.xt_call_unknown_caller) : next.fromName;
        ((TextView) findViewById(R.id.xt_call_name)).setText(name);
        ((TextView) findViewById(R.id.xt_call_initial)).setText(initialOf(name));
        ((TextView) findViewById(R.id.xt_call_kind)).setText(
            next.video ? R.string.xt_call_incoming_video : R.string.xt_call_incoming_voice);
        ImageButton answerButton = findViewById(R.id.xt_call_answer);
        answerButton.setImageResource(next.video ? R.drawable.ic_xt_call_video : R.drawable.ic_xt_call);

        handler.removeCallbacks(expireTask);
        long remaining = next.expiresAt - System.currentTimeMillis();
        if (next.expiresAt > 0 && remaining > 0) {
            handler.postDelayed(expireTask, remaining);
        }
    }

    private void decline() {
        CallNotificationHelper.CallInfo call = info;
        if (call == null) {
            finish();
            return;
        }
        try {
            sendBroadcast(CallNotificationHelper.buildDeclineIntent(
                this, call.callId, call.conversationId, call.video, call.fromName, call.expiresAt, declineToken));
        } catch (Exception e) {
            Log.e(TAG, "Không gửi được hành động từ chối: " + e.getClass().getSimpleName());
        }
        finish();
    }

    private void answer() {
        CallNotificationHelper.CallInfo call = info;
        if (call == null) {
            finish();
            return;
        }
        try {
            startActivity(CallNotificationHelper.buildAnswerIntent(
                this, call.callId, call.conversationId, call.video, call.fromName, call.expiresAt));
        } catch (Exception e) {
            Log.e(TAG, "Không mở được app để nghe máy: " + e.getClass().getSimpleName());
        }
        finish();
    }

    /** Android < 8.1 không có setShowWhenLocked/thuộc tính manifest: dùng cờ cửa sổ. Luôn giữ màn hình sáng khi đổ chuông. */
    private void applyLockScreenFlags() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O_MR1) {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    /** Chữ cái đầu của tên gọi (từ cuối, kiểu tên Việt: "Nguyễn Văn An" -> "A"). */
    static String initialOf(String name) {
        String trimmed = name == null ? "" : name.trim();
        if (trimmed.isEmpty()) return "";
        String last = trimmed.substring(trimmed.lastIndexOf(' ') + 1);
        int end = last.offsetByCodePoints(0, 1);
        return last.substring(0, end).toUpperCase(new Locale("vi"));
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacks(expireTask);
        if (receiverRegistered) {
            try {
                unregisterReceiver(dismissReceiver);
            } catch (Exception ignored) {
                // Đã gỡ
            }
            receiverRegistered = false;
        }
        super.onDestroy();
    }
}
