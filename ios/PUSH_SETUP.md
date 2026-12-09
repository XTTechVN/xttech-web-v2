# Thông báo đẩy trên iOS (build bằng GitHub Actions, gửi thẳng APNs)

iOS **không dùng Firebase**. App chỉ lấy token APNs thô (chuỗi hex) qua plugin `@capacitor/push-notifications` rồi gửi lên backend; backend gửi thẳng tới APNs. Android vẫn dùng FCM (không liên quan tài liệu này).

Phần code đã sẵn:
- `ios/App/App/AppDelegate.swift`: chuyển token APNs cho plugin.
- `ios/App/App/App.entitlements`: khóa `aps-environment = production`. Workflow `.github/workflows/build-ios-signed.yml` truyền file này bằng `CODE_SIGN_ENTITLEMENTS="App/App.entitlements"` (không tham chiếu trong `project.pbxproj`).

Không sửa tay `ios/App/CapApp-SPM/Package.swift` (bị `cap sync` ghi đè mỗi lần CI chạy) và `project.pbxproj`. Không cần Xcode.

## 1. Bật Push Notifications cho App ID

developer.apple.com → Certificates, Identifiers & Profiles → Identifiers → `com.xttech.app2` → tick **Push Notifications** → Save.

## 2. Tạo lại Provisioning Profile `XTTech_AppStore`

Profile cũ (tạo trước bước 1) không có entitlement `aps-environment`, build archive sẽ lỗi. Phải tạo lại:

1. Profiles → **+** → loại **App Store Connect** (App Store) → chọn App ID `com.xttech.app2` → chọn đúng chứng chỉ Apple Distribution đang dùng trong CI (`ios_distribution.p12`) → đặt tên **`XTTech_AppStore`** (tên phải đúng vì workflow dùng `PROVISIONING_PROFILE_SPECIFIER="XTTech_AppStore"` và `ExportOptions.plist`) → tải về `.mobileprovision`.
2. Đưa vào CI, theo thứ tự ưu tiên của bước "4. Install Provisioning Profile":
   - Nếu repo có file `XTTech_AppStore.mobileprovision` ở thư mục gốc thì workflow **dùng file này**, bỏ qua secret. Thay file này bằng bản mới; hoặc
   - Xóa file đó khỏi repo và cập nhật secret `BUILD_PROVISION_PROFILE_BASE64` bằng `base64 -w0 XTTech_AppStore.mobileprovision` (Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("XTTech_AppStore.mobileprovision"))`).
   - Không để file cũ trong repo mà chỉ đổi secret: file cũ vẫn thắng.

## 3. Tạo khóa APNs (.p8)

1. Apple Developer → Keys → **+** → tick **Apple Push Notifications service (APNs)** → Configure: Environment **Sandbox & Production**, Key Restriction **Team Scoped (All Topics)** → Continue → Register.
2. Tải file `.p8` (**chỉ tải được một lần**), ghi lại **Key ID**.
3. Team ID: `GPCFYP2K8W`.

## 4. Biến môi trường trên Railway (backend)

| Biến | Giá trị |
|---|---|
| `APNS_KEY_P8` | Nội dung file `.p8` |
| `APNS_KEY_ID` | Key ID ở bước 3 |
| `APNS_TEAM_ID` | `GPCFYP2K8W` |
| `APNS_BUNDLE_ID` | `com.xttech.app2` (mặc định) |
| `APNS_ENVIRONMENT` | `production` |

Khóa `.p8` không phải khóa App Store Connect API (`AuthKey_62SF2X98X4.p8`, dùng upload TestFlight); đây là khóa riêng.

## 5. Chỉ bản ký số mới nhận push

Chỉ IPA ký bằng workflow **Build Signed iOS App Store IPA** (TestFlight/App Store) có entitlement `aps-environment` nên nhận được push. IPA của `build-ios-unsigned.yml` không ký, không có entitlement, không nhận push.

## 6. Thử trên iPhone thật (TestFlight)

Simulator không nhận push thật.

1. Chạy workflow `build-ios-signed.yml` (tự upload lên TestFlight), cài bản mới từ TestFlight.
2. Đăng nhập, cho phép thông báo khi app hỏi (iOS chỉ hỏi một lần; từ chối thì phải bật lại trong Cài đặt).
3. Tắt hẳn app → người khác nhắn tin → thấy thông báo; chạm vào mở đúng cuộc trò chuyện (`/chat?c=...`); kiểm tra thêm badge và việc gom thông báo theo cuộc.
4. Đăng xuất rồi nhắn tin: máy này không còn nhận thông báo.

## Lỗi thường gặp

- **Build archive lỗi** kiểu `Provisioning profile "XTTech_AppStore" doesn't include the aps-environment entitlement`: profile chưa có Push Notifications. Làm lại bước 1 rồi bước 2 (nhớ thay đúng file/secret mà workflow đang đọc).
- **`BadDeviceToken` (APNs)**: lẫn môi trường. Token sinh từ bản TestFlight/App Store là production, phải gửi tới `api.push.apple.com` (`APNS_ENVIRONMENT=production`). Token từ bản build Debug chạy từ Xcode là sandbox, không dùng được với production. Cũng gặp khi token thuộc bundle ID khác `APNS_BUNDLE_ID`.
- **`InvalidProviderToken` / `403`**: sai `APNS_KEY_ID`, `APNS_TEAM_ID` hoặc nội dung `APNS_KEY_P8` (mất xuống dòng, thiếu dòng `BEGIN/END`).
- **`Unregistered` / `410`**: app đã gỡ hoặc token hết hạn; backend nên xóa token đó.
- **Token gửi lên là chuỗi hex 64 ký tự chữ HOA** (đúng định dạng). Backend nên chuẩn hóa (ví dụ chữ thường) khi so sánh/lưu và khi gọi APNs.
- Không có thông báo dù không lỗi: kiểm tra iPhone đã cho phép thông báo, không bật Focus/Không làm phiền, và app đã đăng nhập, có quyền `chat:read`.
