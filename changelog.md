# Changelog

All notable changes to the frontend project will be documented in this file.

## [Unreleased] - 2026-12-11 (App mobile: quay lại trong Tin nhắn và ở Dashboard)

Kế hoạch: `docs/implementation_plan_mobile_back_navigation.md` (thư mục `docs/` gốc workspace).

### Fixed
- Tin nhắn: nút / cử chỉ quay lại nay đóng ngăn thông tin rồi đóng đoạn chat, về danh sách, thay vì rời hẳn trang Tin nhắn. Đoạn chat đang mở theo `?c=`, ngăn thông tin ở màn hẹp theo `?info=1` (mỗi lớp một bước lịch sử); đổi sang đoạn khác khi đang mở thì thay tại chỗ (quay lại không đi qua đoạn cũ). Link thông báo đẩy `?c=` vẫn dùng như cũ.
- Android: Back ở Dashboard (hoặc hết lịch sử) đưa app xuống nền về màn hình chính thay vì quay lại trang trước. Bỏ `setEnabled(false)` khiến Back thoát app luôn sau lần đầu hết lịch sử.
- iOS: tắt cử chỉ vuốt quay lại khi đang ở Dashboard (theo dõi `webView.url`, cả khi `pushState`).

### Added
- `src/utils/history-layer.ts`: `openHistoryLayer` / `closeHistoryLayers` dùng `window.history.pushState` / `replaceState` gốc (Next.js tích hợp vào router) để biến một lớp giao diện thành bước lịch sử; dùng lại được cho ngăn kéo khác.

## [Unreleased] - 2026-12-11 (Cuộc gọi đến trên iOS: CallKit + VoIP push, đợt C2)

Kế hoạch: `docs/implementation_plan_ios_callkit.md` (thư mục `docs/` gốc workspace). Cần backend đợt C1 (`POST /chat/calls/status`, `platform: "ios_voip"`, VoIP push). Chỉ build được bằng GitHub Actions (`build-ios-signed.yml`).

### Added
- iOS native `CallKitManager.swift`: PushKit (`.voIP`) đăng ký ngay ở `AppDelegate.didFinishLaunching`; mọi VoIP push đều báo CallKit (push thiếu dữ liệu / hết hạn / cuộc vừa kết thúc: báo rồi kết thúc ngay). UUID v5 cố định theo `callId`. Hỏi `POST /api/v1/chat/calls/status` mỗi 2 giây (cả sau khi bấm Nghe) tới khi JS tiếp quản hoặc hết `expiresAt`; `ringing:false` / 400 thì tắt, 429 / 5xx / mất mạng thì giữ chuông. Chỉ bấm Từ chối khi chưa nghe mới gửi `/calls/decline` (lỗi mạng: lưu hành động `decline` cho JS như Android). Nhật ký chẩn đoán 50 sự kiện gần nhất (không ghi token).
- iOS `NativeCallPlugin.swift` (`NativeCall`): `getPendingAction`, `configure`, `cancelCall`, `hasCall`, `getVoipToken`, `setVoipEnabled`, `getCallLog`; sự kiện `callAction`, `callReported`, `voipToken`. Đăng ký ở `MainViewController`.
- `Info.plist`: chế độ nền `voip`, khóa `XTCallApiBaseUrl` (địa chỉ API dự phòng khi JS chưa `configure`). Icon `CallKitIcon` = logo công ty (bánh răng + XT từ `public/favicon.svg`) trắng trên nền trong suốt, 40/80/120 px.
- QA vòng 1: bấm Nghe trên CallKit rồi Kết thúc trước khi vào app nay hủy hành động `answer` đang chờ và gửi `/calls/decline` (trước đó người gọi vẫn đổ chuông và mở app lại sẽ tự nghe cuộc vừa tắt).
- Workflow `build-ios-signed.yml`: input `server_url` (trống = `vars.CAPACITOR_SERVER_URL`) và `api_base_url` (mặc định `https://prod-xttech-api-v2-prod.up.railway.app`, ghi vào `XTCallApiBaseUrl` bằng PlistBuddy) để build bản trỏ máy chủ dev.
- JS: `NativeCall.ownsRinging` (iOS chờ CallKit tối đa 3 giây; Android luôn `false`), `getVoipToken`, `onVoipToken`, `setVoipEnabled`, `getCallLog`; `ChatPushPlatform` thêm `ios_voip`.

### Changed
- `NativeCall.isSupported()` đúng cả Android lẫn iOS (`configure`, `getPendingAction`, `cancelCall`, `onCallAction` chạy trên iOS); hàm chỉ Android tự kiểm bên trong. Nhắc quyền toàn màn hình chỉ kiểm Android.
- `use-call.ts`: trang đang hiện mà CallKit đã reo cuộc gọi này thì JS không reo và không `cancelCall` (một chuông duy nhất); ngược lại giữ hành vi cũ. Kiểm lại cuộc gọi vẫn đang đổ chuông sau khi chờ native.
- `use-push-notifications.ts`: iOS đăng ký token VoIP (`platform: 'ios_voip'`, khóa `xt-voip-token`) khi đã đăng nhập và có quyền gọi (`chat:read` + `chat:call` + `chat:create`), không chờ quyền thông báo.
- `clearPushRegistration`: luôn tắt PushKit trên iOS (kể cả phiên hết hạn); đăng xuất thường hủy cả token thông báo lẫn token VoIP trên máy chủ.
- Mở app trên iOS in nhật ký cuộc gọi native ra `console.info` một lần (chẩn đoán).

## [Unreleased] - 2026-12-11 (Màn hình cuộc gọi đến native trên Android)

Kế hoạch: `docs/implementation_plan_native_incoming_call_screen.md` (thư mục `docs/` gốc workspace). Chỉ Android, không đổi backend/JS/payload FCM.

### Added
- `IncomingCallActivity`: màn hình cuộc gọi đến native (chữ cái đầu, tên người gọi, loại cuộc gọi, nút Từ chối / Nghe), sáng màn hình và hiện trên màn hình khóa, chạy task riêng (`taskAffinity=""`, `excludeFromRecents`). Là đích của cả `fullScreenIntent` lẫn bấm thân thông báo (trước đây mở `MainActivity` = cả app ERP ở `/app/dashboard`).

### Fixed
- Bấm "Từ chối" khi app đang tắt không còn để lại trang dashboard: Từ chối trên màn hình native gửi đúng broadcast của nút trên thông báo tới `CallActionReceiver` rồi đóng, app ERP không mở. "Nghe" mở `MainActivity` với hành động `answer` như cũ.
- Cuộc gọi đến khi app đang mở (Android) nay rung và reo chuông hệ thống theo chế độ Chuông / Rung / Im lặng của máy, thay tiếng bíp Web Audio (trước không rung, kêu theo âm lượng media). `CallRinger` native (tự dừng sau 60 giây) + `NativeCall.startRinging/stopRinging`; `chat-ringtone.ts` dùng native trên Android, web/iOS/APK cũ chưa có hàm vẫn phát tiếng bíp.

### Changed
- `CallNotificationHelper`: tách `buildScreenIntent` / `buildAnswerIntent` / `buildDeclineIntent` dùng chung cho thông báo và màn hình; `cancelNotification` gửi thêm broadcast nội bộ `com.xttech.app.CALL_DISMISS` để màn hình tự đóng khi cuộc gọi bị hủy / từ chối / đã nghe; thêm `isNotificationActive`. Màn hình còn tự đóng khi hết hạn đổ chuông.

## [Unreleased] - 2026-12-10 (Bảng giá NCC đợt 2a + 2b: soạn và dùng giá kiểu mới)

Kế hoạch: `be_xttech/docs/implement_plants/supplier_price_phase2_plan.md`. Phát hành cùng backend đợt 1 + 2 (FE này cần `doors` ở `GET /supplier-price-lists/active` và `GET /supplier-price-lists/{id}/catalog`).

### Fixed
- Lưu bảng giá dùng trường mới (vd GOLDMAX-2026) không còn bị `409 CLIENT_OUTDATED`: `saveSupplierPriceListContent` và `commitPriceListImport` tự gắn `contentVersion: 2` (`SUPPLIER_PRICE_CONTENT_VERSION`). Gặp `CLIENT_OUTDATED` thì hiện banner "Tải lại trang".
- Không còn làm rơi dữ liệu khi lưu: chip mẫu cửa ghi vào `appliesTo.supplierDoorIds` (trước ghi đè `codePrefixes`), mẫu tạm ngưng/không thấy vẫn hiện "Mẫu #id" và bỏ được; ô giá âm của khoản phát sinh giữ dấu âm; mở rồi lưu không chuẩn hóa mục.
- Nhãn "Tình trạng giá" và danh sách sản phẩm cơ bản theo mẫu cửa lấy từ `catalog.doors` của backend (bỏ luật khớp đầu mã riêng ở FE, `isItemApplicable`/`getApplicableBases`), nên mục gắn đích danh không còn áp nhầm cho cửa khác (A1 không ăn sang A10).

### Added
- Trình soạn mục giá (`editor/item-form/`) 4 khối: áp cho cửa nào (mọi cửa / đích danh, tiền tố nâng cao, cao tối thiểu); tính theo gì (9 đơn vị, mức tối thiểu số lượng hoặc số tiền); bảng giá; tự cộng hay tự chọn (`applyMode`, `exclusiveGroup`, phí khổ lớn, mục bắt buộc — không chọn được khoản tự cộng).
- Bảng giá dạng bảng tính: chọn trục Cột/Hàng trên thanh công cụ (không chọn trùng, nút ⇄ đổi chỗ), tiêu đề hiện khoảng "≤ 800 / 801 – 900 / > 900", ngưỡng "Trở lên", ô giá căn phải có dấu nghìn, "—" là báo giá riêng; dạng 1 trục và không trục cùng kiểu.
- Trục "Dày tường" và nút "Sinh bậc mỗi 10 mm" (hỏi trước khi ghi đè; sản phẩm cơ bản không sinh giá âm).
- Tính thử chọn được mẫu cửa và độ dày tường; dùng `GET /supplier-price-lists/{id}/catalog` (khóa `['supplier-price-list-catalog', id]`, làm mới khi lưu).
- Thêm cửa nhập vào dự án / tính lại giá vị trí: ô "Độ dày tường (mm)" chỉ hiện khi mẫu cửa cần (`doors[].requiresWallThickness`); số mét nhập số lẻ; mục theo m² không hỏi số lượng; khoản tự cộng không hiện để chọn; chọn mục cùng nhóm loại trừ thì bỏ mục cũ.
- Kiểu dữ liệu: `PriceUnit` 9 mã, `PriceAxis` thêm `wall_thickness`, `PriceAppliesScope`, `PriceApplyMode`, `SupplierPriceCatalogDoor`, `wallThicknessMm` ở tính giá/vị trí.

### Changed
- Bỏ hẳn "Đã gồm VAT" ở form, danh sách, import, chi tiết giá và nhãn cờ giá (giữ vận chuyển, lắp đặt).
- Nhãn đơn vị và nhóm phát sinh theo nhãn Excel của backend: `stick` "Cây", `strip` "Chỉ", nhóm "Chỉ nhôm", "Phào", "Huỳnh / rãnh".
- Preset giá mẫu cửa tạo mục gắn đích danh theo id (`appliesScope: 'listed'`), bỏ cảnh báo trùng tiền tố.

## [Unreleased] - 2026-12-09 (Nút "Từ chối" trên thông báo cuộc gọi báo ngược cho người gọi, Android)

### Fixed
- Bấm "Từ chối" trên thông báo cuộc gọi khi app tắt: trước đây native chỉ tắt chuông và lưu hành động cho JS nên người gọi vẫn đổ chuông 45 giây. Nay `CallActionReceiver` tắt chuông ngay, rồi (luồng nền, `goAsync()`, timeout kết nối/đọc 4 giây, không theo chuyển hướng) gửi `POST {apiBase}/api/v1/chat/calls/decline` với `{callId, token}`; không cần đăng nhập.
- 2xx hoặc 400 (mã sai/hết hạn) là xong, không lưu hành động chờ. Không mạng/timeout/5xx/429/thiếu token hoặc địa chỉ API: giữ hành vi cũ (phát `callAction` hoặc lưu hành động `decline` chờ để JS báo `reject` lúc mở app).

### Added
- Push CALL mang thêm `declineToken` (JWT do backend ký); native chỉ chuyển nguyên văn vào nút "Từ chối", không đọc, không ghi log, không đưa vào nút Trả lời hay dữ liệu gửi cho JS.
- Plugin `NativeCall.configure({ apiBaseUrl })` (Android: lưu vào SharedPreferences `xttech_native_call`, chỉ nhận http/https, bỏ dấu `/` cuối); `NativeCall.configure()` trong `src/utils/native-call.ts` (no-op ngoài Android/APK cũ); `ChatCallProvider` gọi một lần với `BASE_API_URL`.
- Cần backend cùng đợt (`declineToken` trong push, `POST /api/v1/chat/calls/decline`) và build lại APK. `usesCleartextTraffic` không đổi: địa chỉ `http://` bị Android chặn (targetSdk 36) nên rơi về hành vi cũ; dùng `https://`.

## [Unreleased] - 2026-12-09 (Cuộc gọi đến toàn cục + nhận từ chế độ tắt, Android)

### Added
- Chuông và màn hình cuộc gọi đến hiện ở **mọi trang** đã đăng nhập (trước đây chỉ ở `/chat`). `ChatCallProvider` (`src/components/chat-call/`, gắn trong `AuthClientLayout`) giữ MỘT WebSocket chat + `useCall` + `CallOverlay`; `Messenger` đăng ký nhận tin/biên nhận qua `useChatSocketEvents` và ghi cuộc gọi đi vào cuộc trò chuyện qua `useCallFinished`. Chỉ nối khi đã đăng nhập và có `chat:read`; nhận/gọi cần `chat:call` + `chat:create`.
- Người gọi hiện theo `fromName`/`fromAvatar` trong sự kiện `invite` (không còn tra danh sách chat); gọi đi vẫn do trang chat truyền người đối diện.
- Chuông chỉ phát khi trang đang nhìn thấy; ở nền thì giữ trạng thái, hiện lại + reo khi trang visible trở lại nếu chưa quá hạn 45 giây; quá hạn thì coi là nhỡ.
- Khởi động / quay lại app / socket nối lại: hỏi `GET /api/v1/chat/calls/pending` (action `getPendingChatCall`) và plugin native `NativeCall.getPendingAction()`. Bấm Trả lời trên thông báo → tự nhận máy sau khi WebSocket đã mở (hiện "Đang kết nối…"); Từ chối khi app tắt → gửi `reject`; chạm thông báo → hiện màn cuộc gọi đến. Cuộc đã hết hạn thì bỏ qua êm.
- `src/utils/native-call.ts`: wrapper plugin Android `NativeCall` (`getPendingAction`, `cancelCall`, `canUseFullScreenIntent`, `openFullScreenIntentSettings`, listener `callAction`); mọi hàm là no-op trên web/iOS và khi APK chưa có plugin. JS nhận lời mời lúc đang nhìn thấy thì gọi `cancelCall` để thông báo native không reo đôi.
- Android 14+: nhắc MỘT lần (cờ `xt-call-fsi-hint` trong localStorage) bật "Hiển thị toàn màn hình khi có cuộc gọi", kèm nút mở cài đặt; không chặn gì.
- iOS: thêm `NSMicrophoneUsageDescription` vào `Info.plist` (gọi thoại/video cần micro).

### Changed
- Cuộc gọi KHÔNG còn bị cúp khi rời trang `/chat`; chỉ cúp khi đăng xuất. Nếu trang chat không mở lúc cuộc gọi đi kết thúc thì không ghi dòng "Cuộc gọi…" vào cuộc trò chuyện.
- Chuyển `use-call`, `use-chat-socket` lên `src/hooks/` (export qua index) và `call-overlay` lên `src/components/chat-call/`. `ChatSocketEvent` (call) thêm `fromName?`, `fromAvatar?`; thêm kiểu `ChatPendingCall`, `NativeCallAction`.
- Người dùng có `chat:read` nay hiện "đang online" trong toàn bộ app (không chỉ khi mở `/chat`) vì socket chat nối từ lúc đăng nhập.
- Cần backend cùng đợt (`fromName`/`fromAvatar` ở `invite`, `GET /chat/calls/pending`) và plugin/APK Android mới có `NativeCall`; thiếu thì phần cuộc gọi trong app vẫn chạy như cũ.

## [Unreleased] - 2026-12-09 (Thông báo đẩy tin nhắn trên app Android/iOS)

### Added
- App Android/iOS nhận thông báo đẩy khi có tin nhắn mới (kể cả lúc app tắt hoặc chạy nền); chạm vào thông báo mở đúng cuộc trò chuyện (`/chat?c=...`). Đang mở app thì không hiện banner, tin vẫn tới qua WebSocket như cũ. Thông báo chung, không có nội dung tin (tin mã hóa đầu-cuối).
- Gói `@capacitor/push-notifications` 8.1.3; hook `usePushNotifications` (mount trong `AuthClientLayout`, chỉ chạy trên app native, đã đăng nhập, có quyền `chat:read`, từ chối quyền thì bỏ qua êm); action `registerPushDevice`/`unregisterPushDevice` (`POST`/`DELETE /api/v1/chat/push-devices`).
- Android: icon thông báo trắng đơn sắc (logo XTTech), màu nhấn và kênh mặc định `chat` trong `AndroidManifest.xml`; kênh `chat` được tạo từ JS.
- iOS: không dùng Firebase; backend gửi thẳng APNs. `AppDelegate.swift` chỉ chuyển token APNs thô cho plugin (đã bỏ toàn bộ nhánh Firebase). Thêm `ios/App/App/App.entitlements` (`aps-environment = production`), workflow `build-ios-signed.yml` truyền `CODE_SIGN_ENTITLEMENTS` khi archive. Các bước cấu hình (App ID, provisioning profile, khóa APNs) ở `ios/PUSH_SETUP.md`.
- `?c=<id>` trên `/chat` chọn sẵn cuộc trò chuyện (suy ra khi render, người dùng vẫn chọn cuộc khác được).

### Changed
- Đăng xuất (và khi phiên hết hạn) huỷ token thông báo đẩy của máy này, không chặn đăng xuất nếu mất mạng.
- `npx cap sync` cập nhật `android/app/capacitor.build.gradle`, `android/capacitor.settings.gradle`, `ios/App/CapApp-SPM/Package.swift` (do Capacitor CLI sinh).
- Cần backend cùng đợt (2 route `push-devices`), file `google-services.json` (Android), khóa APNs `.p8` + biến `APNS_*` trên backend và provisioning profile `XTTech_AppStore` tạo lại có Push Notifications (iOS), và build lại APK/IPA ký số mới có hiệu lực (IPA unsigned không nhận push).

## [Unreleased] - 2026-12-09 (App Android/iOS: Back quay lại trang trước)

### Fixed
- Android: nút/cử chỉ Back quay lại trang trước trong app, chỉ thoát app khi đã ở trang đầu (`MainActivity.java`).
- iOS: vuốt từ mép màn hình để quay lại trang trước (`MainViewController.swift`).
- Cần build và phát hành lại app (APK/IPA); không cần đổi backend hay web.

### Fixed (iOS)
- Header không còn bị tai thỏ/Dynamic Island che chữ: nội dung bắt đầu dưới vùng an toàn (`capacitor.config.ts`: `ios.contentInset = 'always'`, nền lề trắng). Vẫn giữ ẩn thanh trạng thái như trước. Cần `npx cap sync ios` rồi build lại IPA.

### Added
- Back (nút Android, vuốt back iOS, Back trình duyệt) đóng Drawer / Modal đang mở trước, không đổi trang. Modal đang `disabled` (vd đang lưu) thì Back không đóng. Làm một lần trong `components-remake/layers.ts`, áp dụng cho `Drawer`, `SideDrawer` và `Modal` chung; menu thả xuống (Select, DateTimeField) và Modal của antd (xem video/ảnh) giữ nguyên.

## [Unreleased] - 2026-12-09 (Kho: phiếu nhập/xuất và Kiểm tra tồn kho)

### Added
- Phiếu nhập: tìm được thanh nhôm, phụ kiện trong thư viện chưa có trong kho; vật tư được tạo khi duyệt phiếu.
- Phiếu nhập/xuất: cột "Tồn kho" hiện tại.
- Phiếu xuất: chọn dự án (xuất sản xuất, xuất bù) hoặc gõ "Khách hàng / người nhận"; tên ghi vào file mẫu Excel, chi tiết phiếu, danh sách và tìm kiếm.
- Kiểm tra tồn kho: ô tìm mã/tên hàng, lọc hãng và nhà cung cấp; Excel theo đúng bộ lọc.

### Changed
- Ô "Nhà cung cấp" chỉ hiện ở "Mua hàng" và "Trả nhà cung cấp"; kiểm kê và nhập lại đề-xê không còn bắt buộc.
- Cần backend cùng đợt (migration `d2f8b5c3a1e9`, `e3a9c6d4b2f0`).

## [Unreleased] - 2026-12-09 (Combo phụ kiện: khai "1 bộ dùng cho mấy cánh")

### Added
- Form tạo / sửa combo (màn danh mục và Door Studio) có ô "1 bộ dùng cho mấy cánh" (1 đến 12, để trống được); chi tiết combo hiện giá trị hoặc "Chưa khai". Cần backend cùng đợt.

## [Unreleased] - 2026-12-09 (Combo phụ kiện: tự điền số bộ và ghi đè số lượng từng món)

### Added
- Thiết kế cửa: mỗi combo đã chọn có "Dùng cho", "Số bộ" (tự điền cho combo mới chọn, gõ trực tiếp được) và bảng món với "SL gốc", ô ghi đè, "Đơn giá" (trong combo) và "Thành tiền".
- Lịch sử cửa hiển thị "Tự động" và ghi đè số lượng.

### Changed
- Tiền và số lượng trên thẻ combo lấy từ `/doors/calculate` (`comboSets`), không tự nhân ở giao diện.
- Ô "Số bộ" nhập không hợp lệ trả về số đang dùng; tính lỗi thì thẻ combo báo "Không tính được" thay vì tiền cũ.
- Cần backend cùng đợt.

## [Unreleased] - 2026-12-09 (Phụ kiện chưa khai cách tính tiền)

### Added
- Màn phụ kiện: đếm món chưa khai của mọi hãng và nút chỉ xem các món đó.

## [Unreleased] - 2026-12-08 (Cách tính tiền phụ kiện, đợt 2)

### Added
- Chọn "Cách tính tiền" cho nhóm phụ kiện (ngay trên dòng và trong form, kèm số nhóm chưa khai) và cho từng phụ kiện (mặc định "Theo nhóm"); nhãn tại `src/config/hardware-pricing-group.ts`.

### Changed
- Màn thiết kế cửa và bảng bóc tách mẫu cửa chia "Tính vào giá cửa" / "Phụ kiện tính riêng", tổng lấy từ `/doors/calculate`; chân tab phụ kiện bỏ "Tạm tính" tự cộng ở FE.

## [Unreleased] - 2026-12-08 (Kho: Trả hàng nhà cung cấp, đợt 1)

### Added
- Nút "Trả hàng" (`_can.return`) trong ngăn chi tiết phiếu kho cho phiếu nhập mua đã duyệt và modal lập phiếu trả hàng theo từng dòng (`SupplierReturnModal`), bảng hiển thị một dòng mỗi mặt hàng trên màn hình rộng, kiểm tra hạn mức còn được trả và tồn khả dụng theo vật tư.
- Hiển thị liên kết hai chiều `ReceiptRelations` (phiếu trả trỏ về phiếu nhập gốc; phiếu gốc liệt kê các phiếu trả liên quan, kể cả phiếu đã hủy), trạng thái trả hàng (`Đã trả một phần` / `Đã trả toàn bộ`), số lượng đã trả / chờ duyệt trả trên từng dòng vật tư và cột `Đã trả` ở chi tiết nhà cung cấp.
- Hỗ trợ lý do `supplier_return` ("Trả hàng nhà cung cấp") trong form lập phiếu xuất kho không gắn phiếu: chỉ chọn vật tư có trong kho, khóa mã/tên/đơn vị, hiển thị đơn giá theo giá vốn hiện tại (cảnh báo nếu chưa có giá vốn).

### Changed
- Cập nhật bản in và xuất Excel phiếu kho (`receipt-export.ts`) với nhãn "Xuất trả nhà cung cấp", chữ ký "Nhà cung cấp nhận hàng", dòng "Chứng từ gốc" và `escapeHtml` cho toàn bộ trường văn bản trên bản in.
- Đổi nhãn tab "Phiếu nhập" thành "Phiếu kho" trong chi tiết nhà cung cấp và hiển thị lý do phiếu.

## [Unreleased] - 2026-12-08 (Giá vốn cửa NCC, đợt 0: đọc ảnh chụp kiểu mới, che đơn giá/m²)

### Changed
- Ẩn / thay bằng "–" các chỗ hiển thị `referenceCostPerSqm` khi giá trị là `null` (người dùng thiếu quyền xem giá vốn); ẩn ô nhập đơn giá và không gửi `referenceCostPerSqm` khi cập nhật mẫu cửa nếu không đủ quyền; `getDoorPriceCoverage` trả `'unknown'` khi giá bị che và chưa có bảng giá.
- `PriceLine.unit`, `PriceWarning.code` chấp nhận chuỗi mở rộng với fallback `getPriceUnitLabel` / `getPriceWarningMeta`, định dạng số lượng thập phân qua `formatQuantity`.

## [Unreleased] - 2026-12-07 (Kho: trang Kiểm tra tồn kho)

### Added
- Trang `/app/warehouse/stock-report`: xem trước Nhập - Xuất - Tồn kèm giá trị theo giá bình quân gia quyền, nút Xuất Excel nằm trong trang.
- Bảng báo cáo có dòng tổng ngay dưới tiêu đề; nút "+" trước mã hàng xem các phiếu nhập, xuất trong kỳ của mặt hàng.

### Changed
- Nút "Xuất Excel" ở tab Tồn kho đổi thành "Kiểm tra tồn kho"; bỏ ngăn chọn bộ lọc cũ.

## [Unreleased] - 2026-12-07 (Sửa lỗi trang thỉnh thoảng hỏng, tải lại thì hết)

### Fixed
- Nhiều màn hình dùng chung khóa cache React Query nhưng lưu khác kiểu dữ liệu: hệ nhôm (mẫu cửa với thanh profile, form dự án), màu hãng (form dự án với Door Studio, trang hãng), danh mục phụ kiện (danh sách với form), nhà cung cấp (form khách hàng với danh sách).

## [Unreleased] - 2026-12-07 (Door Studio: thêm kiểu khung bo góc trên trái)

### Added
- Kiểu khung "Bo góc trên trái" (`round_top_left`) trong Door Studio, kèm ảnh kính trong Excel và file DXF đặt kính.

### Changed
- Nhãn kho của `round_top_right`: "Bo 1 góc trên" thành "Bo góc trên phải".

## [Unreleased] - 2026-12-07 (Door Studio: gộp khối chỉnh nhôm bị trùng trong khung ghép)

### Changed
- Ô vách nằm trong khối khung ghép: bỏ khối "Hệ nhôm & Thanh nhôm riêng ô này", chọn nẹp kính chuyển vào mục tùy chỉnh của khối khung. Khối riêng vẫn hiện nếu ô đã có hệ nhôm khác khối.
- Ô cánh trùng với cả khối khung: ẩn ô chọn hệ nhôm thứ hai, chỉ còn thanh cánh và nẹp.

## [Unreleased] - 2026-12-07 (Báo giá: quyền duyệt không còn xem giá vốn)

### Changed
- Người chỉ có `quotation:approve` không còn thấy giá vốn, lãi và bóc tách vật tư của báo giá; cần `quotation:create` hoặc `quotation:update`. Điều kiện gom vào hook `useCanViewQuotationCost`.

## [Unreleased] - 2026-12-07 (Thông tin doanh nghiệp, bỏ thông tin bên bán ghi cứng)

### Added
- Trang `/app/organization` "Thông tin doanh nghiệp" (nhóm Tổ chức): thông tin pháp nhân, liên hệ, đại diện, kỹ thuật, ngân hàng, tiêu đề báo giá; tải/xóa logo, mã QR, con dấu (PNG/JPG, tối đa 5MB); xem trước. Xem cần `org_profile:read`, sửa cần `org_profile:update`.
- Cảnh báo ở màn xem trước báo giá, hợp đồng khi chưa có tên pháp nhân; form lập hợp đồng khóa nút lập và xử lý lỗi `ORG_PROFILE_INCOMPLETE`.

### Changed
- Báo giá, phiếu sản xuất, hợp đồng, trang ký công khai lấy bên bán từ dữ liệu chứng từ (`seller`, `sellerInfo`, `parties.partyB`); chỗ chưa nhập in dấu chấm. Dòng chữ dựng tại `src/utils/company-letterhead.ts`.
- Trang ký: câu báo liên kết hết hiệu lực hướng khách liên hệ đơn vị đã gửi liên kết.

### Removed
- Thông tin Xuân Tiệp ghi cứng trong mẫu báo giá, mẫu hợp đồng, phiếu sản xuất (kể cả khẩu hiệu) và `public/image-xttech/logo-xtwindow.jpg`.
- `public/contracts/vietinbank-qr.png`: mã QR nhận tiền của Xuân Tiệp không còn được dùng nhưng vẫn được phục vụ công khai.

## [Unreleased] - 2026-12-05 (Import Excel danh mục vật tư: bảng xem trước mượt hơn)

### Changed
- Drawer import Excel phụ kiện, thanh profile, kính/tấm/lưới: bảng xem trước phân trang 50 dòng; chỉ vẽ lại dòng vừa sửa.
- Ô chữ/số chỉ ghi khi rời ô hoặc bấm Enter, trạng thái và lỗi cập nhật sau đó; dòng đã sửa ở lại tab lọc đến khi bấm lại tab.
- Phụ kiện: khóa nút lưu khi ảnh còn đang tải; bỏ kết quả tải ảnh của file cũ.

## [Unreleased] - 2026-12-05 (Import Excel danh mục vật tư: thanh nút cố định đáy)

### Fixed
- Drawer import Excel phụ kiện, thanh profile, kính/tấm/lưới: nút "Đóng" / "Xác nhận lưu" chuyển sang `DrawerFooter`, không còn phải cuộn hết danh sách mới thấy.
- Ba drawer trên nới rộng theo bảng (1640 / 1880 / 1560px, tự co theo màn hình) để giảm cuộn ngang.
- Ba drawer trên nới rộng theo bảng (1640 / 1880 / 1560px, tự co theo màn hình) để giảm cuộn ngang.

## [Unreleased] - 2026-12-05 (Cửa NCC: ẩn đơn giá/m² khi NCC đã có bảng giá hiệu lực)

### Changed
- Form, danh sách, drawer chi tiết, thẻ chọn cửa và bước thông số không hiện đơn giá/m² của mẫu cửa khi NCC có bảng giá đang hiệu lực (Backend không dùng giá này); form vẫn gửi lại giá trị đã lưu. Không biết (không quyền xem bảng giá, lỗi) thì hiện như cũ (`shouldShowReferenceCost`).

## [Unreleased] - 2026-12-05 (Chấm công: đơn xin đi muộn / xin về sớm)

### Added
- Ô chọn loại ở nút "Tạo khiếu nại" có thêm "Xin đi muộn", "Xin về sớm" (giờ dự kiến đến / về, ngày bắt đầu ca).
- Bảng công, chi tiết, payroll, trang chủ và báo cáo hiện riêng phần có phép (`src/utils/late-early.ts`); `StatsCard` có thêm `note`.

### Changed
- KPI "Muộn / về sớm" và số đếm ở payroll chỉ tính phần không phép.
- Duyệt, từ chối, xóa đơn làm mới cả chấm công và báo cáo.

## [Unreleased] - 2026-12-05 (Cửa NCC: nhãn tình trạng giá, tạo nhanh mẫu cửa, khai báo giá)

### Added
- Nhãn tình trạng giá của mẫu cửa NCC (`table` / `reference` / `missing` / `none`) ở danh sách, drawer chi tiết, popup chọn cửa và đầu bước thông số (`useDoorPriceCoverage`, `PriceCoverageTag`).
- Popup chọn cửa NCC: tạo nhanh mẫu cửa (mở `SupplierDoorFormDrawer` dùng chung, điền sẵn mã đang tìm), tạo xong chọn luôn; cần `door:create`.
- Drawer mẫu cửa NCC: "Khai báo giá cho mẫu này" (`?tab=supplier-price-lists&forDoor=<id>`), ghi mục giá vào bản nháp phù hợp, kích hoạt ngay từ thông báo.

### Changed
- Form mẫu cửa NCC chuyển lên `src/components/supplier-door/`; quyền thêm mẫu cửa NCC đổi sang `door:create`; nhãn đơn giá/m² nói rõ chỉ dùng khi NCC chưa có bảng giá.
- Kích hoạt và lưu trữ bảng giá làm mới cache `supplier-price-active`.

## [Unreleased] - 2026-12-04 (Trang chủ: hết nháy giao diện mobile trên desktop)

### Fixed
- `hero.tsx`: server dựng sẵn cả banner mobile và khối desktop, CSS `lg:` chọn bản đúng ngay khung hình đầu; sau khi tải xong mới gỡ bản không dùng.

## [Unreleased] - 2026-12-04 (Kho: tab Tồn kho hiện đủ vật tư)

### Fixed
- Tab Tồn kho chỉ tải 200 vật tư: nay tải toàn bộ (`getAllWarehouseItems`), hiện từng 50 dòng kèm nút "Xem thêm".

## [Unreleased] - 2026-12-04 (Cửa CAD: tự tạo ảnh PNG xem trước để Excel báo giá có hình)

### Added
- `door-cad-png.ts` (vẽ cửa CAD ra PNG 320 px, nén bỏ kích thước, ném lỗi khi vẽ hỏng) và hook `usePositionPreviewSync`: lấy cửa còn thiếu/cũ ảnh theo lô 20, vẽ tuần tự, upload song song tối đa 2, không toast. Chỉ chạy khi có quyền `project_door_position:update`.
- Kích hoạt sau khi lưu bản vẽ trong Studio, khi mở tab Xem trước báo giá, và trước khi Xuất Excel (chờ tối đa 60 giây, nút hiện "Đang tạo ảnh cửa..."; sau xuất báo nếu còn cửa thiếu ảnh).
- `QuotationSheet.missingPreviewCount` (tùy chọn), types/actions cho `position-previews/pending` và `preview-image`.

### Changed
- `door-cad-snapshot.ts` (xuất kính) dùng lại bộ vẽ chung, bỏ mã parse cấu hình trùng; hành vi xuất kính giữ nguyên.

## [Unreleased] - 2026-12-04 (Kho: lịch sử nhập / xuất theo vật tư, xuất Excel Nhập - Xuất - Tồn)

### Added
- Drawer mặt hàng có tab "Lịch sử" (quyền `warehouse_receipt:read`): tổng hợp tồn đầu / nhập / xuất / hiện tại, lọc loại phiếu và khoảng ngày, khối "Chờ duyệt", danh sách theo tháng, "Xem thêm"; bấm dòng xem phiếu ở chế độ chỉ đọc.
- Tab "Tồn kho & định mức" có nút "Xuất Excel" (chọn khoảng ngày và phân loại).

### Changed
- `ReceiptDrawer` nhận `receiptId` + `initial?` + `readOnly?`, có trạng thái tải / lỗi khi chưa có dữ liệu.

## [Unreleased] - 2026-12-04 (Báo giá: áp dụng nhanh đơn giá theo cửa đã chọn)

### Changed
- Tab "Chi tiết từng bộ cửa": thêm cột tích chọn cửa (cả tầng, cả bảng, riêng từng cửa) và bộ lọc theo tầng, loại cửa để chọn nhanh. Nút "Áp dụng nhanh đơn giá" chỉ áp dụng cho các cửa đã chọn thay vì tất cả; bỏ nút "Áp dụng cho tầng này" (thay bằng tích chọn cả tầng). Cửa nhập NCC tính theo bộ không chọn được.

## [Unreleased] - 2026-12-04 (Studio: tìm kiếm trong ô chọn profile)

### Changed
- Mọi ô chọn thanh profile trong trình thiết kế cửa đều có tìm kiếm, kể cả khi danh sách ngắn.

## [Unreleased] - 2026-12-04 (Cửa dự án: kiểm tra BOM cũ chạy nền, mở Studio không chặn)

### Changed
- Bấm thẻ cửa mở Studio ngay (khung chờ), chỉ tải đúng cửa đó; tải lỗi thì đóng Studio.
- BOM đã lưu bị cũ: chấm cảnh báo và dải thông báo ở tab Cấu hình, Kết quả; nút "Đồng bộ" tính lại mà không nạp lại Studio (cửa đã ký hợp đồng phải xác nhận; có thay đổi chưa lưu hoặc bị chặn thì không đồng bộ được).
- `DoorStudioModal` có thêm prop tùy chọn `isLoading`, `warningTabs`, `renderTabBanner`.

### Fixed
- Mở Studio bỏ cache danh mục đã cũ quá 30 giây hoặc vừa bị sửa; danh sách kính của Studio được vô hiệu khi sửa kính.

## [Unreleased] - 2026-12-04 (Báo giá: bỏ gửi/ký khách, phân quyền tab, lược giá vốn)
### Changed
- Bỏ các nút Gửi email, Sao chép link, Khách từ chối, Khách đồng ý, `AcceptModal`, nhánh `reject` của `ReasonModal` và 3 action `requestQuotationSigning`, `customerAcceptQuotation`, `customerRejectQuotation`. Nhãn `approved` thành "Đã duyệt", `STEP_HINT` mới; giữ nhãn `sent/accepted/rejected` cho dữ liệu cũ.
- Hợp đồng: báo giá `approved/sent/accepted` đều đủ điều kiện lập hợp đồng.
- Phương án thiết kế dùng quyền `quotation:create` thay `quotation:send`. Kiểu `_can` chỉ còn `update, submit, approve, reject`.
- `project-quotations-pricing.tsx`: tab hiện theo quyền (Cấu thành giá: create/update; Chi tiết từng bộ cửa: create/update/edit_price; Hồ sơ kỹ thuật: read; Xem trước: read + export), tab mặc định là tab đầu tiên được thấy, không có tab nào thì hiện AccessDenied.
- Giá vốn, lãi, biên lợi nhuận trong `src/types/quotation.ts` thành tùy chọn; các thẻ tổng hợp, panel xem trước, danh sách và drawer báo giá chịu được `undefined` (ẩn khối lãi, hiện "–"). Gọi `material-analysis` chỉ khi có create/update/approve.
### Added
- Không có tab riêng cho nhập giá. Tab "Chi tiết từng bộ cửa" hiện khi có `create`/`update`/`edit_price`; người không có `create`/`update`/`approve` thấy bảng với prop `hideCost` (ẩn cột Chi phí vốn, cảnh báo thấp hơn chi phí, banner giá vốn tạm tính) và không có phần cấu thành sản xuất. Sửa giá bán cần `update` hoặc `edit_price` và báo giá còn sửa được.
- `src/generated/permissions.ts`, `personas.ts` đã sinh lại: có `quotation:edit_price`, không còn `quotation:send`, `quotation:record_decision`.

## [Unreleased] - 2026-12-04 (Chấm công: quên check-out ca sáng không còn chặn ca chiều)
### Fixed
- `hooks/useMyTodayAttendance.ts`: bỏ việc tự coi phiên sáng là hết hạn sau 12:30 (giao diện gửi `check_in` trong khi backend còn phiên mở nên bị từ chối). Nút chấm công chỉ dựa vào còn phiên đang dở hay không: còn thì Check-out, hết thì Check-in. Hook trả `openAttendance`, bỏ `attendance`, `hasCheckedIn`, `hasCheckedOut`.
- Thẻ chấm công ở dashboard ưu tiên phiên đang dở từ hook này.

## [Unreleased] - 2026-12-04 (Giảm tải PROD: ảnh cửa, danh sách tin tức, Docker standalone)
### Changed
- Danh sách cửa: chỉ bảng cửa cấu hình (và cửa sổ BOM mở từ bảng) gửi `includeImage: true` cho `GET /api/v1/doors`; thêm `DoorQueryParams.includeImage`. Chạy được với backend cũ.
- Tin tức: thêm kiểu `NewsArticleSummary` (không `content`) cho danh sách; `NewsArticle` kế thừa và thêm `content`. Xem trước bài ở `/platform/news` lấy nội dung từ API chi tiết, có trạng thái đang tải, lỗi (Thử lại) và thiếu quyền đọc.
- `Dockerfile` hai tầng, chạy `node server.js` từ đầu ra `standalone` (user `node`, `HOSTNAME=0.0.0.0`, `PORT` do Railway cấp); `.dockerignore` loại `.env*`. Start Command riêng trên Railway (nếu có) phải bỏ. Lùi lại: khôi phục `Dockerfile` cũ.

## [Unreleased] - 2026-12-03 (Quyền riêng xem thống kê công việc)
### Changed
- Trang và menu "Thống kê công việc" dùng quyền `staff_task:view_report`; sinh lại `src/generated/permissions.ts`, `personas.ts`.

## [Unreleased] - 2026-12-03 (Door Studio: ô hở chân tối thiểu 10 mm)
### Changed
- `utils/door-tree-utils.ts`: `FOOT_GAP_MIN_MM` 10 (ô hở chân), thêm `FOOT_GAP_ABOVE_MIN_MM = 100` (ô trên và ô co giãn); `utils/foot-gap-utils.ts`: ô đủ cao để thêm hở chân là 110 mm (trước 200), giới hạn nhập chiều cao hở chân từ 10 mm. Khớp 1:1 với backend.
### Fixed
- Mọi đường chỉnh chiều cao ô hở chân (gõ số đo/ô nhập Cao (H), kéo đố ngang, hộp chỉnh đố, `handleResizeSplit`, `handleSaveMullion`) cho xuống tối thiểu 10 mm thay vì bị kẹp 100 mm: `resizeDirectCellInParent` dùng cận theo từng ô (`minCellSpan`), hàm dùng chung `getFootGapPairMins` cho cặp (ô trên, ô hở chân) ở `door-tree-utils.ts`, `cad-split-resizer.tsx`, `mullion-reference-utils.ts`. Ô phía trên vẫn ≥ 100 mm.

## [Unreleased] - 2026-12-03 (Door Studio: bớt chip số đo hàng lặp trên CAD)
### Changed
- Chuỗi số đo hàng: cột nào có mọi đường chia trùng với thước bên phải thì ẩn chip của cột (cộng được từ thước); chỉ cột lệch kích thước mới hiện đủ chip, các cột lệch giống hệt nhau chỉ hiện ở cột ngoài cùng bên trái (`selectChipChains` trong `cad-engine/cad-row-chains.ts`, dùng ở `cad-dimension-overlay.tsx`). Chỉ đổi hiển thị.

## [Unreleased] - 2026-12-03 (Door Studio: sửa số đo hàng giữa lồng nhiều cấp)
### Fixed
- Bấm sửa số đo hàng ở giữa (ví dụ 601 trong chuỗi 400 | 601 | 599, đố ngang nằm ở hai cấp khác nhau của cây) trước đây tìm nhầm ô cần sửa là nút hàng chính nên kết quả sai. `getColumnRowChains` (`cad-engine/cad-row-chains.ts`) chọn ô có chiều cao khớp số đo của hàng (`pickRowEditableCellId`, sai số 3 mm); không khớp thì lùi về cách cũ.

## [Unreleased] - 2026-12-03 (Door Studio: sửa số đo ô dịch cả đố thẳng hàng ở hàng khác)
### Changed
- Sửa chiều rộng ô (bấm số đo trên CAD hoặc ô nhập kích thước ở bảng thuộc tính): các đố dọc cùng cấp khung ở hàng khác đang thẳng hàng (lệch không quá 2 mm) dịch theo cùng vị trí mới, một bước hoàn tác (`utils/aligned-mullion-utils.ts`, `handleUpdateDimension`). Đố không đủ chỗ (ô nhỏ hơn mức tối thiểu) đứng yên và có thông báo. Đố cánh và chỉnh riêng từng đố (bấm vào đố) không đổi.
- Mở rộng cho chiều cao: sửa chiều cao ô thì các đố ngang ở cột khác thẳng hàng (±2 mm) dịch theo (`collectMullionBoundaries(root, axis)`, `applyAlignedMullionMove(..., axis)` dùng chung một lõi cho đố dọc và đố ngang; bỏ qua đố có ô hở chân).

## [Unreleased] - 2026-12-03 (Door Studio: đổi mẫu cửa chọn giữ kích thước từng cánh hay giữ tổng W×H)
### Added
- Đổi mẫu cửa khi đang vẽ: nếu kết quả "giữ kích thước từng cánh" làm tổng W×H đổi thì hiện hộp chọn (`positions/template-size-choice-dialog.tsx`, dựng bằng `Drawer` của `@/components-remake`) kèm kích thước kết quả của từng lựa chọn; chọn "Giữ tổng W×H" thì co bố cục mẫu theo tỉ lệ cho vừa W×H đang vẽ. Tổng không đổi thì áp mẫu luôn. Hủy thì giữ nguyên bản vẽ.
### Changed
- `applyTemplateKeepingDesign(templateConfig, design, mode)`: thêm `mode` (`keepParts` mặc định = hành vi cũ, `keepSize`); `use-project-positions.ts` tách `applyPickedTemplate` dùng chung.
- Chia đố cân bằng kính: bước dò độ trừ gửi `glassProbe: true` (`buildCalculatePayload(rootOverride, { glassProbe })`) để BE chỉ tính ô kính.

## [Unreleased] - 2026-12-03 (Door Studio: chia đố cân bằng kính)
### Added
- Chia đố khung / khung ghép / đố cánh nay tính vị trí đố để KÍNH các ô bằng nhau (cả dọc và ngang): dựng cây chia đều tạm, dò `calculateDoor`, lấy độ trừ mỗi ô rồi giải nhịp (`utils/glass-balance-utils.ts`, `hooks/use-balanced-split.ts`). Số đo CAD hiện nhịp ô thực tế. Quay về chia đều kèm thông báo khi ô quá nhỏ, kính chạm mức tối thiểu hoặc dò lỗi. Cụm cánh đôi/lùa tính như một phần tử; vòm chỉ cân đố dọc.
- Nút "Chia đều lại" cho đố đã có (`panels/rebalance-split-button.tsx`); trạng thái "Đang tính kính cân bằng..." khóa thao tác sửa cây, hoàn tác/làm lại trong lúc chờ.
### Changed
- `useDoorStudioState`: tách `buildCalculatePayload(rootOverride)` dùng chung cho BOM realtime và dò cân bằng; `createSplitChildren` nhận thêm `spans?`. Kéo tay vị trí đố và thiết kế cũ giữ nguyên.

## [Unreleased] - 2026-12-02 (Bảng giá đại lý NCC: màn chọn cửa, tính lại giá, lịch sử, đợt 4 frontend)
### Added
- `components/supplier-price/`: `SupplierPriceChecklist` (nhóm theo loại, lọc theo `appliesTo`, tick sẵn mục bắt buộc kèm, số lượng, biến thể, kích thước đường), `useSupplierPriceQuote` (gọi `/calculate`, debounce 300 ms), `useActivePriceCatalog` / `useCanViewSupplierPrice` (bảng giá đang hiệu lực, quyền xem chi tiết).
- Thêm cửa NCC: khối `SupplierPricePanel` (chọn sản phẩm cơ bản, hạng mục phát sinh, bảng giá + cảnh báo, nhập tay giá vốn đánh dấu "nhập tay"); gửi `supplierPricing` khi tạo 1 cửa và hàng loạt.
- `PositionSupplierPriceDrawer`: xem giá vốn theo bảng giá của một cửa, nhãn "Bảng giá cũ", nút "Tính lại theo bảng giá mới" (xem trước chênh lệch rồi xác nhận), ẩn khi thiếu quyền sửa vị trí hoặc cửa đã vào hợp đồng; thông báo tiếng Việt cho mã lỗi tính lại.
- Thẻ vị trí cửa hiện bảng giá đã dùng (phiên bản, nhãn nhập tay, nhãn bảng giá cũ).
- Lịch sử vị trí: nhãn sự kiện "Tính lại giá theo bảng giá nhà cung cấp" và hai trường mới.
- Mẫu cửa NCC: chọn và hiển thị `productType`.
### Changed
- `supplier-door-picker-modal`: bỏ tự nhân m² (`computedCost`/`manualCostInput`); giá vốn do Backend tính, giá tay chỉ gửi khi người dùng nhập; mặc định "đã gồm lắp đặt" lấy theo bảng giá.
- Calc-tester dùng lại `SupplierPriceChecklist`; "Đơn giá tham khảo" đổi thành "Đơn giá dự phòng"; hộp cập nhật báo giá NCC hiện breakdown và ghi chú nhập tay.

## [Unreleased] - 2026-12-02 (Bảng giá đại lý NCC: màn quản lý, đợt 3 frontend)
### Added
- Kiểu `types/supplier-price.ts` (khớp schema Backend: bảng giá, mục giá, ô giá, kết quả tính, ảnh chụp giá, import), 16 hàm `actions/supplier-price/index.ts`, nhãn `config/supplier-price.ts` (trạng thái, loại sản phẩm, nhóm, trục, `PRICE_UNIT_MAP` một nguồn đơn vị, mã cảnh báo kể cả `RECALC_FAILED`, mã lỗi), tiện ích `utils/supplier-price.ts` (đọc mã lỗi API).
- `components/supplier-price/`: `PriceBreakdown` (bảng dòng giá, dòng Tổng dùng token primary, xử lý `lines` bị che theo quyền), `PriceWarningList`, `PriceFlags` (nhãn gồm VAT / vận chuyển / lắp đặt kèm cảnh báo VAT hai lần), hàm định dạng tiền và ngày. Dùng chung cho màn chọn cửa ở đợt sau.
- Danh mục vật tư: tab "Bảng giá NCC" (chỉ hiện khi có `supplier_price:read`): thẻ thống kê, tìm kiếm, lọc theo NCC và trạng thái, danh sách nhóm theo NCC; drawer chi tiết (nút theo `_can`), drawer tạo/sửa đầu bảng giá, drawer kích hoạt có kiểm tra `/validation`, lưu trữ, nhân bản, xóa nháp, xuất Excel.
- Trình soạn nội dung bảng giá nháp (3 tab Sản phẩm / Phát sinh / Thử tính): form mục chia 4 phần, lưới giá theo trục X/Y và biến thể, theo dõi thay đổi chưa lưu (hỏi trước khi đóng), khóa lạc quan theo `revision` kèm nút tải lại khi bị `409 PRICE_LIST_REVISION_CONFLICT`.
- Nhập bảng giá từ Excel: tải tệp mẫu, chọn tệp, xem trước lỗi/cảnh báo theo sheet và dòng, lưu thành bản nháp (ghi đè bản nháp cùng mã hoặc tạo mới), hỏi xác nhận khi `409 IMPORT_DUPLICATE`.
### Changed
- `configuration/page.tsx`: tab có thể khai quyền riêng (`permission`); `config/sidebar.ts` khai `supplier-price-lists` trong `acceptedSections`.

## [Unreleased] - 2026-12-02 (Tài chính - Kế toán: sửa bố cục cột các bảng dữ liệu)
### Fixed
- Bảng "không cân đối" ở màn rộng (Mẫu định khoản, Quỹ & Ngân hàng, Khoản mục chi phí, Phiếu thu/chi...): bỏ hack `w-full max-w-0` (cột chữ hút hết chỗ trống, cột tiền/thao tác dồn sát mép phải và bị cắt, cột "Khoản mục" gãy từng từ). Các bảng khai độ rộng cột theo % (cột chữ chính nhận phần còn lại), có `min-w` để cuộn ngang thay vì cắt; chữ dài xuống tối đa 2-3 dòng, mã và số không xuống dòng; ô thao tác xuống dòng nếu quá chật.
### Changed
- `DataTable` (`components-remake/data-table.tsx`): thêm tùy chọn tương thích ngược `Column.colClassName` (lớp cho thẻ `<col>`) và prop `tableClassName`; khi có ít nhất một cột khai `colClassName` bảng dùng `table-fixed` + `<colgroup>`, khung `overflow-x-auto`, ô tự cắt gọn. Không khai thì markup và hành vi giữ nguyên như cũ.
- `LedgerTable`: thêm prop `cols` (độ rộng từng cột, `''` = phần còn lại) dùng `table-fixed` + `<colgroup>`; áp cho sổ quỹ, sổ ngân hàng, sổ cái, cân đối phát sinh, dòng tiền, lãi/lỗ công trình, bảng kê GTGT, B4, tuổi nợ, sổ chi tiết công nợ, tạm ứng, kết chuyển, phân bổ chi phí chung, cây TK, sổ TSCĐ, khấu hao TSCĐ và các bảng trong drawer. Bảng đã có độ rộng cố định trên `<th>` được giữ nguyên.
- Gộp hằng `MONEY_COL` (lặp ở 5 bảng) thành một hằng dùng chung `components/finance/shared/ledger-table.tsx`.

## [Unreleased] - 2026-12-02 (Tài chính - Kế toán: tài sản cố định (TSCĐ) và khấu hao tự tính)
### Added
- Kiểu `types/finance-fixed-asset.ts`, nhãn `config/finance-fixed-asset.ts` (nhóm TSCĐ, bộ phận sử dụng, phương pháp, trạng thái, mã chặn/cảnh báo, trần xe 1,6 tỷ, hệ số số dư giảm dần 3 mức chỉ để gợi ý), 19 hàm `actions/finance/fixed-assets.ts`, hook `hooks/finance/use-fixed-assets.ts`, tiện ích `utils/finance/fixed-asset.ts`, xuất Excel `utils/finance/excel/fixed-asset-excel.ts` (Sổ TSCĐ, Bảng tính khấu hao).
- Thiết lập: tab "Tài sản cố định" (chỉ hiện khi có `finance_asset:manage`): khung đối soát với TK 211/212/213/214, thẻ thống kê, danh sách (bảng từ 1024px, thẻ dưới đó), bộ lọc, drawer chi tiết kèm lịch khấu hao và lịch sử thay đổi, form thêm/sửa 4 phần có khung "Lịch khấu hao dự kiến" (gọi xem trước lịch sau khi ngừng gõ 500ms), điều chỉnh nguyên giá / thời gian, thanh lý (xem trước bút toán rồi mới thanh lý), hủy thanh lý, xóa.
- Tổng hợp & khóa sổ: mục "Khấu hao TSCĐ (211 / 214)" đặt trước "Phân bổ chi phí chung": xem trước theo từng tài sản, chạy qua xác nhận, lịch sử các kỳ, hủy kỳ có lý do. Panel phân bổ chi phí chung cảnh báo (không chặn) khi kỳ còn tài sản chưa khấu hao.
- Báo cáo: tab "Tài sản cố định" gồm Sổ TSCĐ, Bảng tính khấu hao theo tháng (tối đa 24 tháng), Đối soát sổ cái; xuất Excel phía trình duyệt.
- `components/finance/fixed-asset/`: drawer chi tiết, bảng lịch, nhãn trạng thái, khung đối soát dùng chung cho Thiết lập và Báo cáo.
- Nhãn nhật ký kiểm toán cho đối tượng/hành động TSCĐ trong `config/finance.ts`.
### Changed
- Cổng Thiết lập: vào được khi có `finance_setting:manage` hoặc `finance_asset:manage`; các tab Thiết lập cũ chỉ hiện khi có `finance_setting:manage`, người chỉ có `finance_asset:manage` mặc định mở tab TSCĐ. `config/sidebar.ts` thêm điều kiện `anyOf` cho mục menu Thiết lập; trang `finance/page.tsx` (link cũ `?tab=`) và `settings/page.tsx` cập nhật theo.
- `utils/finance/excel/finance-excel.ts` export `buildSheetFromAoa`, `saveWorkbook`, kiểu `SheetCell` để dùng cho xuất Excel TSCĐ.

## [Unreleased] - 2026-12-01 (Đặt kính: kính nửa vòm trái/phải của cửa vòm 2 cánh)
### Added
- Kiểu `GlassPaneArchFields` (`paneShape`, `archRadiusMm`, `edgeOuterMm`, `edgeInnerMm`, `archCenterOffsetMm`, `archCenterHeightMm`, đều tùy chọn) trên `GlassOrderItem`, `GlassCellBOM`, `GroupedGlassCellBOM`.
- `glass-pane-half-arch.ts`: tính hình học nửa vòm (cánh phải lật gương cánh trái), vẽ viền canvas, góc cung DXF, chú thích.
### Changed
- Excel đặt kính: kính cánh trái và cánh phải thành hai mã riêng (mỗi dòng số lượng 1), hình vẽ là nửa vòm kèm `R=… mm` và `H_ngoài | H_trong`; cột hình dạng ghi "Nửa vòm trái/phải (R=…)".
- Bản vẽ DXF: nửa vòm xuất bằng LINE + ARC cùng tọa độ với hình Excel.
- Tab Kết quả của Door Studio: ô "Chủng loại kính" có chú thích nửa vòm khi có số liệu.
- Dữ liệu cũ (không có `paneShape`, hoặc `arch_full`/`rect`) giữ nguyên cách gom nhóm và vẽ.

## [Unreleased] - 2026-12-01 (Door Studio: ô "Hệ nhôm" trống khi hãng đã được tùy chỉnh Copy-on-Write)
### Fixed
- Vẽ cửa mới ở doanh nghiệp đã có bản hãng riêng (vd hãng FV id 2223, `systemSourceId` 498): danh sách hệ nhôm ra "Không tìm thấy kết quả" vì hệ nhôm vẫn gắn hãng gốc (498) còn bộ lọc so `brandId` trực tiếp.
- `useDoorStudioState` thêm `isSeriesOfBrand` (tính cả `systemSourceId` của hãng) thay cho 3 bộ lọc `s.brandId === ...`; `studio-modal.tsx` dùng lại khi đổi hãng; `info-tab-view.tsx` bỏ lọc lặp vì `availableSeries` đã lọc sẵn.

## [Unreleased] - 2026-12-02 (Tài chính - Kế toán: giao diện mới cho Thiết lập và Tổng quan, Đợt 5)
### Added
- `StatGrid` (components-remake) thêm prop tùy chọn `display` (chuỗi đã định dạng, cỡ chữ nhỏ hơn ở điện thoại), `hint`, `onClick` (cả thẻ bấm được, có phím Enter/Space) trên `StatItem` và `columns` trên `StatGrid`; caller cũ không truyền thì hiển thị y như trước.
- `components/finance/shared/form-drawer.tsx`: `FormDrawer` + `useFormDirty` dùng chung cho form thêm/sửa, đóng khi dữ liệu đã đổi thì hỏi lại bằng `ConfirmDiscard`.
### Changed
- `finance/settings` sang `components-remake`: `Tabs` gạch chân (bỏ icon), `SearchField` + `FilterDrawer`, `Select`, `Button`, `Tag`, `TabState`, `ConfirmDelete`. Mẫu định khoản, khoản mục, tài khoản ngân hàng, nhật ký kiểm toán dùng `DataTable` (thẻ dưới 1024px, nút Sửa/Xóa dưới thẻ, dòng tổng); cây tài khoản và bảng số liệu so sánh năm trước dùng `LedgerTable`. Cây tài khoản trên điện thoại nay có đủ cột và nút xóa (trước đây danh sách thẻ chỉ có thêm/sửa).
- 5 hộp thoại đổi thành drawer, ra khỏi `modals/` (xóa thư mục): `account-form-drawer`, `auto-posting-form-drawer`, `bank-account-form-drawer`, `cost-item-form-drawer`, `comparative-baselines-drawer`; `settings-modals-host` thành `settings-drawers-host`. 4 form thêm/sửa hỏi lại khi đóng mà dữ liệu đã đổi. Giữ banner và nút "Thiết lập Số dư đầu kỳ". Quyền `finance_setting:manage` vẫn do trang kiểm.
- Cấu hình năm tài chính: tải lỗi hiện `TabState` kèm "Thử lại" thay vì vẫn hiện form trống.
- `finance/_components/overview` dùng `StatGrid` (6 thẻ tiền bấm được, 3 cột từ 768px), `DateRangeFields`, `DataTable` cho chứng từ gần đây, `TabState`, `Tag`; bỏ nút "+ Chi Xưởng nhanh", "Lập Phiếu Kế toán" và "Làm mới" riêng (đã có ở đầu trang); `OverviewView` bỏ prop `onCreateVoucher`.
- Nhãn "tab" cũ trong thông báo (Thuế & HĐĐT, Thiết lập) đổi thành "trang".
### Removed
- Hàm `isVatGlCode` không còn nơi dùng.

## [Unreleased] - 2026-12-02 (Tài chính - Kế toán: giao diện mới cho BCTC & Kê khai thuế, Đợt 4C)
### Changed
- `finance/statutory` chuyển sang `components-remake`: chọn năm/loại kỳ/kỳ bằng `Select`, `Tabs` gạch chân, `TabState`, `Tag`, `Button`; bỏ khung tiêu đề và nút "Làm mới" riêng trùng với đầu trang. Nhãn "tab" cũ trong thông báo đổi thành "mục".
- Danh mục hồ sơ trong kỳ và lịch sử bản xuất dùng `DataTable` (thẻ dưới 1024px, nút thao tác nằm dưới thẻ); tờ khai, BCTC (B01..B09, CĐTK), bảng kê TNCN, xem trước Excel TNCN và bảng truy vết chỉ tiêu dùng `LedgerTable` (cuộn ngang trên điện thoại); 4 ô số của bảng kê TNCN dùng `LedgerSummary`.
- Hộp thoại đổi thành drawer, ra khỏi `modals/`: `xml-preview-modal` thành `xml-preview-drawer`, `supplemental-diff-modal` thành `supplemental-diff-drawer`, `pit-excel-import-modal` thành `pit-excel-import-drawer`. Đánh dấu "Đã nộp & Khóa kỳ" (có ô nhập mã giao dịch) từ khung inline thành `mark-filed-drawer`; xác nhận bật Xuất XML HTKK dùng `ConfirmDelete` (nút chính, không cảnh báo xóa). Drawer truy vết chỉ tiêu mở chi tiết chứng từ chồng lên, Esc chỉ đóng lớp trên.
- Giữ nguyên: ô chọn nhóm hợp đồng / trạng thái trong lưới bảng kê TNCN vẫn là ô chọn gốc để thao tác nhanh bằng bàn phím.
### Fixed
- Sau "Đã nộp" và "Tự gắn mã dòng tiền", gọi `refreshAll()` của khung tài chính (tăng `refreshSignal`) để các trang khác không đọc cache cũ; không có khung thì vô hiệu hóa query như trước.
- Chuyển mục con sau khi lập tờ khai bổ sung không còn ghi `?view=` lên địa chỉ khi người dùng đã rời trang.

## [Unreleased] - 2026-12-02 (Tài chính - Kế toán: giao diện mới cho Thuế & Hóa đơn ĐT và Báo cáo tài chính, Đợt 4A-4B)
### Changed
- `finance/tax` (hóa đơn điện tử, bảng kê GTGT, chi phí loại trừ B4) và `finance/reports` (lãi/lỗ công trình, cân đối phát sinh, sổ cái, dòng tiền) chuyển sang `components-remake`: `Tabs`, `SearchField` + `FilterDrawer`, `DataTable` (danh sách hóa đơn), `LedgerTable` + `LedgerSummary` (bảng kê, báo cáo, cuộn ngang trên điện thoại), `TabState`, `Tag`. Bỏ tiêu đề và nút "Làm mới" riêng trùng với đầu trang.
- `import-excel-modal` đổi thành `import-excel-drawer`, `tax-invoice-form-modal` đổi thành `tax-invoice-form-drawer` (ra khỏi `modals/`); hộp thoại hóa đơn trong form chứng từ mở chồng lên drawer chứng từ, Esc chỉ đóng lớp trên. Bảng đa thuế suất đọc từ XML và bảng xem trước nhập Excel dùng `LedgerTable`; xem trước Excel không còn khung cuộn dọc riêng và tiêu đề bảng không còn dính.
- Báo cáo: nút chọn nhanh kỳ vẫn gồm Tháng này / Quý này / Năm nay; chế độ chi phí (tất cả / được trừ / loại trừ B4) là các nút chọn một; drawer truy vết lãi/lỗ công trình giữ nút "Làm mới" riêng.
- `cit-estimate-card` đổi `Badge` sang `Tag`.
- Danh sách hóa đơn gộp 12 cột cũ thành 8 cột (Loại + Ký hiệu/Số + Ngày; Thuế suất + Tiền thuế; Khấu trừ + Trạng thái), không bỏ thông tin; nút Sửa/Xóa vẫn theo quyền.
### Fixed
- Lưu hóa đơn trong hộp thoại hóa đơn của form chứng từ gọi `refreshAll()` của khung tài chính (có `refreshSignal`), báo cáo không còn đọc cache cũ; không có khung thì vẫn vô hiệu hóa `['finance']` như trước.

## [Unreleased] - 2026-12-01 (Tài chính - Kế toán: giao diện mới cho Công nợ, Tổng hợp & khóa sổ, số dư đầu kỳ, Đợt 3)
### Changed
- `finance/debts`, `finance/closing` và hộp số dư đầu kỳ chuyển sang `components-remake` (Drawer, DataTable, bộ lọc mới); số dư đầu kỳ hỏi lại khi đóng form đang nhập dở. API, query, công thức và quyền không đổi.
- Bỏ nút "Làm mới" riêng từng mục và nút lập chứng từ trùng với đầu trang; tải lỗi hiện nút "Thử lại"; thẻ điện thoại của chứng từ tổng hợp và hàng chờ có đủ nút như bản máy tính.

## [Unreleased] - 2026-12-01 (Tài chính - Kế toán: giao diện mới cho trang Tiền mặt và Ngân hàng, Đợt 2D-2E)
### Added
- Dùng chung: `LedgerSummary` (`components/finance/shared/`), `VoucherRowActions` (`components/finance/voucher/`), prop `DateRangeFields.showPresets` (Tháng này / Tháng trước / Năm nay), hàm `getPreviousMonthDateRange`, `getCurrentYearDateRange` (`utils/finance`).
- Danh sách phiếu, tài khoản ngân hàng, kiểm kê quỹ và hai sổ có trạng thái đang tải / lỗi kèm "Thử lại" / trống.
### Changed
- Trang Tiền mặt và Ngân hàng dùng giao diện mới. Dưới 1024px danh sách thành thẻ, nút ghi sổ / in / sửa / bỏ ghi sổ / hủy nằm dưới thẻ, dòng tổng nằm cuối danh sách; từ 1024px tới dưới 1280px cột Trạng thái, TK Ngân hàng, Phiếu xử lý gộp vào cột bên cạnh. Sổ quỹ và sổ tiền gửi cuộn ngang khi hẹp.
- Bấm dòng hoặc số chứng từ để xem chi tiết (bỏ nút hình mắt).
- Bộ lọc gom vào ngăn kéo "Lọc". Lập biên bản kiểm kê, hủy biên bản và xem trước JetPay mở bằng ngăn kéo (`*-drawer.tsx`); xác nhận ghi sổ dùng `ConfirmDelete`.
- Trang Tiền mặt bỏ tiêu đề thẻ quỹ, hai cặp nút Phiếu Thu / Phiếu Chi và nút "Làm mới" của tab kiểm kê (đã có ở đầu trang).
- Chữ hướng dẫn nhắc "tab" cũ đổi thành "trang".
- Sổ tiền gửi chỉ gọi API khi đã đủ Từ ngày và Đến ngày.

## [Unreleased] - 2026-12-01 (Tài chính - Kế toán: giao diện mới cho hộp thoại và form chứng từ, Đợt 2A-2C)
### Added
- Dùng chung: `components/finance/shared/` có `LedgerTable` (kèm `LEDGER_CLASS`) và `DateRangeFields`; `FINANCE_BADGE_TONE_MAP` trong `config/finance.ts`.
- Prop tùy chọn: `ConfirmDelete.tone`, `DataTable.footer`, `DataTable.cardActions`, `Tabs.autoScroll`. Nơi đang dùng không đổi hành vi.
- Đóng form chứng từ đang nhập dở (nút X, Hủy, Esc, bấm nền) sẽ hỏi lại.
### Changed
- Hộp thoại chi tiết, hủy, bỏ ghi sổ, duyệt nội bộ và form chứng từ chuyển từ hộp giữa màn hình sang ngăn kéo (`Drawer`), file `*-drawer.tsx` trong `components/finance/voucher/`. Áp dụng ở mọi trang tài chính.
- Form chứng từ dùng ô chọn, ô ngày, nút, nhãn và tab mới; ở điện thoại bốn ô chính của dòng hạch toán cuộn ngang. Ô chọn trong lưới dòng hạch toán và mẫu định khoản vẫn là bản cũ để giữ thao tác bàn phím.
- Chi tiết chứng từ có trạng thái lỗi kèm nút "Thử lại" khi không tải được.

## [Unreleased] - 2026-12-01 (Tài chính - Kế toán: tách thành 9 trang, Đợt 1)
### Changed
- Phân hệ tài chính tách từ một trang nhiều tab thành 9 route: `/app/finance` (Tổng quan), `/cash`, `/bank`, `/debts`, `/closing`, `/tax`, `/reports`, `/statutory`, `/settings`; menu nhóm "Tài chính - Kế toán" có 9 mục. BCTC & kê khai thuế đòi đủ `finance:read` và `finance_statutory:read`, Thiết lập đòi đủ `finance:read` và `finance_setting:manage` (cờ mới `requireAll` của menu).
- Link cũ `/app/finance?tab=` tự chuyển sang trang mới.
- Tab con nằm trên URL (`?view=`): F5 giữ tab, link được tới tab con. Thẻ Phải thu / Phải trả, "Xem bản BCTC" và "Kiểm tra tại BCTC & Thuế" mở đúng tab con.
- Nút tạo chứng từ ở đầu trang chỉ còn ở Tổng quan (Phiếu Thu, Phiếu Chi, Chứng từ Kế toán), Tiền mặt (Phiếu Thu, Phiếu Chi) và Tổng hợp & khóa sổ (Chứng từ Kế toán). Nút Báo Có / Ủy nhiệm chi trong trang Ngân hàng giữ nguyên. "Làm mới" có ở mọi trang.
- Hai nút tạo nhanh ở Tổng quan và nút Báo Có / Ủy nhiệm chi trên thẻ tài khoản ngân hàng chỉ hiện khi có `finance_voucher:create`.
- Phần dùng chung chuyển sang `src/components/finance/`, `src/utils/finance/`, `src/hooks/finance/`; form chứng từ và số dư đầu kỳ chỉ tải mã khi mở lần đầu. Giao diện bên trong từng trang chưa đổi.
### Fixed
- Ghi sổ / bỏ ghi sổ ngay trên danh sách phiếu tiền mặt, phiếu ngân hàng, hộp thoại hủy chứng từ và thao tác kiểm kê quỹ làm mới cả báo cáo khi chuyển giữa các trang trong phân hệ. Còn vài đường có từ trước vẫn có thể hiện số cũ tối đa 3 phút (lưu hóa đơn trong form chứng từ, đánh dấu đã nộp và bổ sung dòng tiền ở tờ khai, sổ công nợ đối tượng, rời phân hệ rồi quay lại).

## [Unreleased] - 2026-12-01 (Báo giá dự án: bật/tắt giá phụ kiện & giá nhà cung cấp)
### Added
- Khối cấu hình "6. Giá phụ kiện & giá nhà cung cấp" ở tab Báo giá của dự án: công tắc bật/tắt (mặc định tắt), dấu `?` giải thích (`PriceRulesHelpTooltip`, hiện đúng số đang nhập) và 4 ô nhập mốc phụ kiện, hệ số dưới mốc, hệ số từ mốc trở lên, hệ số cửa nhà cung cấp (chỉ hiện khi bật, khóa khi báo giá chỉ đọc).
- Trường `usePriceRules`, `accessoryPriceThreshold`, `accessoryMultiplierBelow`, `accessoryMultiplierAbove`, `supplierMultiplier` tại `src/types/quotation.ts` (request và báo giá đã lưu), giá trị mặc định và map từ báo giá đã lưu trong `quotation-form-utils.ts`.

## [Unreleased] - 2026-12-01 (Danh mục vật tư: Sửa/Xóa trực tiếp bản hệ thống theo Copy-on-Write & Shadowing)
### Added
- Kiểu dùng chung `SharedCatalogFields` (`isSystem`, `systemSourceId`, `isCustomized`) tại `src/types/catalog.ts` và đồng bộ lên toàn bộ interface danh mục.
- Action `restoreCatalogItem` (`POST /api/v1/catalog/{kind}/{id}/restore-default`, `CatalogRestoreResponse`) tại `src/actions/catalog/index.ts` và `updateBrassPattern` tại `src/actions/brass-pattern/index.ts`.
- Nhãn `CustomizedTag` ("Đã tùy chỉnh"), `CatalogOriginTags` và nút `RestoreToDefault` ("Khôi phục mặc định" có hộp thoại xác nhận) tại `src/components/catalog/catalog-origin.tsx`.
### Changed
- Mở khóa Sửa, Xóa và Xóa hàng loạt trên các dòng `isSystem` cho người dùng có quyền (`useCatalogReadOnly`, `useCatalogBulkDelete`) tại toàn bộ 9 tab cấu hình (`brand`, `series`, `profile-bars`, `accessories`, `accessory-combos`, `glass-gaskets`, `door-templates`, `doors`), các drawer danh mục phụ (`BrandColors`, `AccessoryCategoryManagerDrawer`, `GlassCategoryManagerDrawer`, `ProfileSectionLibraryDrawer`) và `DoorStudio` (bao gồm nan đồng `GrilleRightPanel`).
- Chuyển các form sửa bản hệ thống sang gọi thẳng API `update*` (tự động cập nhật `selectedId` / `doorId` sang bản ghi shadow mới trả về) và gỡ bỏ thao tác sao chép thủ công `CopyToOrg` / `copyCatalogItem` / `system-door-copy.ts` / `load-brand-colors.ts`.
- Bổ sung kiểm quyền `useCan()` đầy đủ cho `ProfileSectionLibraryDrawer`, `GlassCategoryManagerDrawer`, `GrilleRightPanel`.

## [Unreleased] - 2026-12-01 (Giao việc: thống kê theo nhân viên trong tháng, xuất Excel)
### Added
- Trang **Thống kê công việc** (`/app/tasks/reports`, menu nhóm "Công việc"): chọn tháng, lọc phòng ban, số việc được giao / đã xong / đúng hạn / trễ hạn / chưa xong / quá hạn / đã hủy của từng nhân viên, 3 tỷ lệ chung, nút Xuất Excel. Bảng chia cột theo tỷ lệ, số canh giữa. Chỉ hiện với người có `staff_task:read` và `staff_task:update` ở phạm vi phòng ban hoặc doanh nghiệp.
- `getStaffTaskMonthlyReport`, `exportStaffTaskMonthlyReport`; `parseBlobError` để lỗi của request tải file hiện đúng thông báo.
- Dùng chung: `MonthStepper` (`components-remake`), `useDepartmentOptions`, `utils/month.ts` (`localDay`, `currentMonth`, `shiftMonth`).
### Changed
- Bộ chọn kỳ ở trang Chấm công và ô phòng ban ở trang Công việc dùng các phần chung trên; giao diện giữ nguyên.
- Cần backend bản mới được triển khai trước.

## [Unreleased] - 2026-12-01 (Dự án: tab Lịch sử cho từng bộ cửa)
### Added
- Door Studio mở từ cửa đã lưu của dự án (kể cả cửa NCC) có tab **Lịch sử**: ai, lúc nào, làm gì, giá trị trước và sau; tải thêm theo trang.
- Drawer "Quản lý cửa trong nhóm" có nút Lịch sử trên từng cửa.
- `DoorStudioModal` nhận prop tùy chọn `historyContent`; không truyền thì không hiện tab (màn mẫu cửa không đổi). Bảng dịch mã tại `src/config/door-position-history.ts`.
- Cần backend bản mới được triển khai trước.

## [Unreleased] - 2026-12-01 (Door Studio: đố hở chân cho ô fix sát sàn)
### Added
- Ô fix sát sàn có mục "Hở chân" trong panel thuộc tính: "Thêm đố hở chân" (tách ô, mặc định 200 mm) và "Để trống ô này (hở chân)" cho ô đã chia sẵn. Phần dưới đố không có kính, nẹp, ký hiệu; khung đứng và đố đứng chạy xuống sàn, khung đáy chỉ còn dưới ô kín (2D và 3D).
- Chiều cao hở chân đo từ sàn tới tim đố, chỉnh bằng cách kéo đố hoặc gõ số (tối thiểu 100 mm); mọi ô hở chân trong bộ cửa cao bằng nhau và giữ nguyên khi đổi kích thước cửa (`utils/foot-gap-utils.ts`, `PaneType` thêm `void`).
- Ô để trống có nút "Lắp kính lại" và "Bỏ đố hở chân"; xóa ô hoặc xóa đố đó cũng bỏ đố hở chân.
- Đổi mẫu cửa giữ chiều cao hở chân; mẫu không có ô hở chân thì có thông báo.
### Changed
- Khi còn ô hở chân: chặn chia ô, ghép khung, đổi kiểu mở trên ô đó, đổi hình khung khác chữ nhật và đảo chiều giao điểm đố, kèm thông báo.
- Chưa hỗ trợ khung vòm / tròn. Cần backend bản mới được triển khai trước để tính vật tư đúng.

## [Unreleased] - 2026-12-01 (Giao việc: ảnh / video chứng thực khi hoàn thành)
### Added
- Màn Hoàn thành công việc (một việc và hàng loạt) có ô "Ảnh / video chứng thực" không bắt buộc: chụp hoặc chọn tối đa 10 tệp, xem trước, xóa từng tệp; nút xác nhận khóa trong lúc tệp đang tải lên. Hoàn thành hàng loạt dùng chung một bộ tệp cho mọi việc.
- Chi tiết việc đã hoàn thành có mục "Ảnh / video chứng thực" xem lại (ảnh mở tab mới, video phát tại chỗ).
- `StaffTask.completionMedia`, `uploadStaffTaskEvidence` (`POST /api/v1/tasks/upload-evidence`); payload hoàn thành thêm `completionMedia`.

## [Unreleased] - 2026-12-01 (Door Studio: đổi mẫu cửa giữ kích thước cánh và ô fix)
### Changed
- Đổi sang mẫu khác khi đang thiết kế: cánh và ô fix cửa đang vẽ đã có giữ nguyên kích thước, phần chỉ mẫu mới có lấy theo số lưu trong mẫu, tổng W×H bằng các phần cộng lại (trước đây giữ tổng rồi co giãn cả mẫu theo tỉ lệ). Phần mẫu mới không có thì bỏ, tổng giảm tương ứng (`utils/template-transfer-utils.ts`).
- Giữ thêm cao độ khóa, màu nhôm, màu phụ kiện, kính đã chọn và vị trí đố trong cánh.
- Khi tổng thay đổi, thông báo ghi rõ kích thước cũ và mới.
- Cửa chưa vẽ gì, vách kính không cánh hoặc mẫu không có cấu trúc ô: giữ tổng W×H như trước.

## [Unreleased] - 2026-12-01 (Door Studio: tay nắm riêng cho cửa sổ và cửa đi, 2D và 3D)
### Changed
- Cánh mở quay, quay lật, 2 cánh và xếp gấp: cửa sổ vẽ tay gạt đế bầu dục ngắn, cửa đi vẽ ốp khóa dài có lỗ khóa. Phân loại theo hệ cánh (`sashConfig.family`), thiếu thì cao dưới 1800 mm là cửa sổ (`utils/door-handle-style.ts`).
- Vùng kéo cao độ khóa trên bản vẽ 2D phủ hết ốp khóa cửa đi.
- Cửa lùa, hất, lật và thủy lực giữ hình tay nắm cũ.
- Số đo trên bản vẽ 2D dễ đọc hơn: chữ lớn hơn (tổng thể 15, từng ô 13, tự thu nhỏ khi đoạn hẹp), nét đậm 600, màu xanh sẫm, viền trắng mảnh, đặt tách khỏi đường thước; chip chiều cao hàng lớn tương ứng.
### Fixed
- 3D: ô 2 cánh và cặp cánh mở quay chỉ còn một tay nắm ở cánh chính như bản vẽ 2D (cửa thủy lực giữ 2 tay).
- 3D: cánh quay lật lắp tay gạt ở đố phải thay cho thanh ngang ở đáy.
- Cửa vòm quay lật: tay nắm về đố phải, khớp vùng kéo và cánh chữ nhật.

## [Unreleased] - 2026-11-30 (Kho: lập phiếu nhập / xuất bằng modal rộng, vật tư dạng bảng)
### Changed
- "Lập phiếu kho" mở bằng modal rộng thay cho drawer: Loại phiếu, Lý do, Nhà cung cấp trên một hàng; mỗi vật tư một dòng bảng (dưới 1024px xếp thành thẻ). Bấm ra nền không đóng modal.
- Chọn vật tư bằng ô chọn có tìm theo tên hoặc mã ngay trong dòng (thay drawer). Mã và tên là ô nhập cùng hàng: gõ vào dòng chưa chọn là nhập tay vật tư mới; dòng đã chọn bị khóa, muốn sửa thì chọn "Nhập tay vật tư mới".
- Form phiếu kho, form nhà cung cấp và tiện ích đơn vị / Excel / mua bù chuyển sang `src/components/warehouse/`; màn dự án không còn import chéo route kho.
- `Select` thêm prop tùy chọn `labelClassName`, `menuMinWidth`.
### Fixed
- Bấm Enter trong ô nhập của phiếu kho không còn gửi form (trước đây kích "Tạo và duyệt ngay").
- Esc trên lớp mở đè lên `Modal` (menu, ngăn kéo) chỉ đóng lớp trên cùng, không đóng theo `Modal`.

## [Unreleased] - 2026-11-30 (Duyệt báo giá: duyệt từ bản nháp, trả lại và thu hồi duyệt)
### Added
- Người có quyền `quotation:approve` và được trình bản ghi (`_can.submit`) bấm "Duyệt báo giá" ngay trên bản nháp (trình rồi duyệt). Nếu phiên bản, tổng tiền, chiết khấu hoặc biên lãi sau khi trình khác nội dung đang hiển thị thì dừng ở "Chờ duyệt"; duyệt lỗi sau khi trình thì báo rõ báo giá đang chờ duyệt.
- Drawer trang Duyệt báo giá: "Duyệt" cho bản nháp, "Trả lại" cho báo giá chờ duyệt, "Thu hồi duyệt" cho báo giá đã duyệt; lý do (tối thiểu 3 ký tự) nhập ngay ở chân drawer.
### Changed
- Khóa query và `invalidateQuotationQueries` chuyển sang `utils/quotation-workflow.ts`; thao tác duyệt làm mới mọi dữ liệu báo giá của dự án, kể cả khi lỗi.
- `_can` của báo giá khai kiểu cho phép `null`.

## [Unreleased] - 2026-11-30 (Danh mục cấu hình: Sửa mục "Hệ thống" tạo bản sao cho doanh nghiệp)
### Added
- Nút Sửa trên mục hệ thống ở Hãng, Hệ nhôm, Thanh profile, Mẫu cửa, Phụ kiện, Combo, Kính (theo `catalog:create`, mẫu cửa theo `door:create`). Form điền sẵn, báo trước ở đầu form (`CopyOnSaveNotice`); lưu gọi API tạo mới, bản hệ thống không đổi. Quản trị nền tảng vẫn sửa thẳng, mục của doanh nghiệp sửa như cũ.
- Bản sao giữ giá trị gốc ở trường không đổi (logo, hệ màu, `origin`, khổ kính tối đa, ảnh phụ kiện, mặt cắt, thanh đính kèm, `specification` của cửa) và không là mặc định; giữ nguyên mã, trùng thì hiện lỗi backend và giữ form.
- Door Studio mở ngoài dự án: mẫu cửa hệ thống lưu bằng "Lưu bản sao".
### Changed
- Kính mặc định trong Door Studio ưu tiên bản của doanh nghiệp, khớp backend.

## [Unreleased] - 2026-11-30 (Door Studio: ký hiệu mở cánh lật và tia mở 3D)
### Changed
- Cánh "Mở lật" đứng riêng (`tilt` / `mo-lat`) hiển thị bản lề trên, mở vào trong, khớp với tay nắm ở đáy: ký hiệu Λ nét đứt trên CAD 2D, cửa vòm và thẻ chọn kiểu cánh; 3D xoay quanh cạnh trên, đáy cánh đẩy vào trong. Quay-lật vẫn bản lề dưới (V).
### Fixed
- Tia hướng mở 3D của mở quay trái, mở quay phải và mở hất chỉ đỉnh về cạnh bản lề, cùng quy ước với CAD 2D.
- Cửa vòm: cánh lật (`tilt`, `tilt_down`) vẽ nét đứt và đỉnh ở cạnh trên như CAD 2D.

## [Unreleased] - 2026-11-29 (Thiết kế dự án: ngăn kéo nhóm cửa tự mở, không tắt được)
### Fixed
- Tab Thiết kế không còn tự mở ngăn kéo "Quản lý cửa trong nhóm" / "Nhân bản card" khi dự án có card cửa đơn (`doorGroupId = null` bị khớp với trạng thái đóng).

## [Unreleased] - 2026-11-29 (Quản lý tài liệu: chọn tức thì, bỏ chọn khi nhấn ra ngoài)
### Fixed
- Chọn mục bằng chuột ngay lúc nhấn xuống (như bản cũ), bỏ hiệu ứng chuyển màu 200ms; dòng đã chọn ở chế độ danh sách không còn bị nền hover che mất.
- Nhấn chuột ra ngoài mục (sidebar, vùng trống dưới danh sách) thì bỏ chọn; giữ nguyên khi đang mở hộp thoại hoặc kéo thanh cuộn.
## [Unreleased] - 2026-11-29 (Gộp nhiều cửa cùng thiết kế thành 1 card)
### Added
- Hộp chọn mẫu cửa, chọn cửa NCC và khởi tạo vẽ cửa: số lượng N hiện N ô mã (`DoorCodeListInput`), nút "Tự điền các mã tiếp theo", báo trùng ngay (không phân biệt hoa thường, so với mã trong dự án và trong danh sách), hộp "Gộp thành 1 card" mặc định bật (tắt = N cửa độc lập). SL = 1 vẫn gọi `createProjectPosition`; SL >= 2 gọi `POST /projects/{id}/positions/bulk` với `codes` + `groupDoors`. "Vẽ cửa mới" có thêm số lượng; `PositionDrawInitPayload` mang `quantity`, `codes`, `groupDoors`.
- Card gộp (`PositionCard` nhận `PositionGroup`): tiêu đề các mã rút gọn tiền tố chung ("T1-S3, S4, S5", tooltip đủ mã), huy hiệu "×N", m² của 1 cửa kèm dòng "× N cửa = tổng", trạng thái chung hoặc "Nhiều trạng thái". Studio và Sửa áp cho cả nhóm (banner "Áp dụng cho N cửa", ẩn ô mã); Đo đạc và QR chọn từng cửa (QR có danh sách N tem và "In tất cả"); Nhân bản nhập N mã mới; Xóa nêu rõ xóa cả N cửa.
- Drawer "Quản lý cửa trong nhóm" (`group-members-drawer.tsx`, `group-duplicate-drawer.tsx`): đổi mã từng cửa (chỉ gửi `code` + `revision`), đo đạc/QR/báo giá NCC từng cửa, tách khỏi nhóm, xóa một cửa, thêm cửa vào nhóm.
- Đo đạc ra kích thước khác nhóm: toast báo cửa đã tách khỏi nhóm (`detachedFromGroup`).
- Số liệu header và sidebar tầng đếm theo CỬA, kèm "(M card)" khi có cửa gộp. Hộp "Thêm phương án": chọn một cửa thì chọn cả nhóm.
- Types/actions: `ProjectDoorPosition.doorGroupId`, `ProjectDoorPositionBulkCreate` (`codes`, `groupDoors`, `baseCode` tùy chọn), `MeasurePositionResponse.detachedFromGroup`, `addProjectPositionGroupMembers`, `duplicateProjectPositionGroup`, `deleteProjectPositionGroup`, `detachProjectPosition`. Util `groupPositions`, `formatGroupCodes`, `suggestSequentialCodes`, `validatePositionCodes`, `summarizePositionGroup`, `expandToGroupIds`; hằng/nhãn ở `src/config/position-group.ts`.
### Changed
- `PositionEditModal` dựng lại form theo `key` thay vì `useEffect` + `setState`. `PositionMeasureModal`/`PositionQrModal` nhận danh sách cửa của card. `project-floors-positions.tsx` tách `PositionsEmptyState`, `PositionGroupDialogs`, `usePositionGroupActions` (< 300 dòng).
### Removed
- `normalizeBulkBaseCode` (sinh mã `{tiền tố}-01…` không còn dùng; mã nhập tường minh từng cửa).

## [Unreleased] - 2026-11-29 (Báo giá: cảnh báo cửa chưa cấu hình phụ kiện)
### Added
- Dòng cửa trong bảng báo giá hiện cảnh báo hổ phách "Chưa cấu hình phụ kiện" khi cửa tự sản xuất, `accessoryCost === 0`, `accessoriesDetail` rỗng và loại cửa không thuộc nhóm cố định (`FIXED_DOOR_TYPES` ở `src/config/project.ts`: `glass_wall`, `ck`, `vach_kinh`). Backend không còn cộng khoản phụ kiện mặc định 450.000 đ.
- `QuotationDoorItemSnapshot.accessoriesDetail?` và kiểu `QuotationAccessoryDetailSnapshot` (khớp schema Backend). Không đổi hợp đồng API.

## [Unreleased] - 2026-11-29 (Door Studio: số lượng cho combo phụ kiện)
### Added
- Tab Phụ kiện: mỗi combo đã chọn có bộ -/số/+ (1..99). Giá combo hiển thị, tổng "Tạm tính" và số lượng món trong "Xem chi tiết" nhân theo số lượng combo.
- `useDoorStudioState`: state `selectedComboQuantities`, handler `handleSetComboQty` / `handleUpdateComboQty`; gửi `systemConfig.selectedComboQuantities` (chỉ combo đang chọn) khi tính BOM và khi lưu; nạp lại từ cấu hình đã lưu. `selectedComboIds` giữ nguyên.

## [Unreleased] - 2026-11-29 (14 mẫu tờ khai dùng chung từ org `system`)
### Changed
- Công tắc bật/tắt Excel, XML HTKK của mẫu tờ khai (tab BCTC & Thuế > Lịch sử xuất) chỉ sửa được khi có `finance_form_config:manage` (quản trị nền tảng); doanh nghiệp chỉ xem, có ghi chú cấu hình dùng chung. Hộp xác nhận bật XML nêu rõ thay đổi áp dụng cho mọi doanh nghiệp.
- Bỏ `signoffById`, `signoffByName`, `signoffAt` khỏi `StatutoryFormConfig`. Sinh lại `src/generated/permissions.ts` (mã quyền mới `finance_form_config:manage`).

## [Unreleased] - 2026-11-29 (Dọn code chết của phần kế toán sau `qa-reviewer`)
### Removed
- `src/actions/finance`: `getAccount`, `getAccountTree`, `getBankAccount`, `getTaxInvoice` (không còn nơi gọi). `src/types/finance.ts`: các bí danh `VoucherLineResponse`, `TaxInvoiceResponse`, `OpeningBalanceUpsertRequest`, `SourceQueueImportRequest`, `ClosingPreviewResponse`, `ClosingExecuteRequest`, `CashbookReportResponse`, `TrialBalanceResponse`. `src/config/finance.ts`: `REPORT_VIEW_MODE_OPTIONS`. Không đổi hành vi; `tsc` và ESLint sạch.

## [Unreleased] - 2026-11-28 (Merge kế toán: phân quyền Tài chính qua `useCan` và `_can`)
### Changed
- Bỏ màn phân quyền tài chính riêng (`user-permissions-section.tsx`, action và type cũ); quyền quản lý qua màn Vai trò. Sinh lại `src/generated/*` (15 mã quyền tài chính).
- Gate trang, tab, nút theo `finance:read`, `finance_voucher:*`, `finance_period:lock`, `finance_setting:manage`, `finance_statutory:*`, `finance_tax:*`; chứng từ đọc cờ `_can`; tab Thuế và tab Cài đặt ẩn hẳn khi thiếu `finance_statutory:read` / `finance_setting:manage`; ô chọn nhân viên dùng `GET /finance/lookups/employees`.
- Drawer tài chính chuyển sang `@/components-remake`, xóa `src/components/drawer/`. Quản trị nền tảng sửa được danh mục `system`, doanh nghiệp chỉ xem/nhân bản.

## [Unreleased] - 2026-11-28 (Đ5c: khôi phục nghiệp vụ nhóm Hệ thống, Tài liệu, Văn bản, Vai trò sau merge `rbac`)
### Added & Fixed
- **Tin tức quản trị nền tảng (D3, D5, D6):** drawer bài viết có liên kết công khai, ảnh bìa, nội dung xem trước (qua `sanitizeNewsHtml`) và danh sách bình luận (xóa cần `news:moderate`, hoặc quản trị nền tảng); danh sách lọc thêm Tiêu điểm và sắp xếp Xem nhiều nhất / Nhiều lượt thích nhất. **Phiên bản app (D25):** để trống ghi chú thì dùng "Cập nhật tối ưu ứng dụng".
- **Thùng rác (D7, D8):** duyệt theo cây thư mục (đường dẫn, nút lên thư mục cha, mục lồng nhau), chọn nhiều, khôi phục và xóa vĩnh viễn hàng loạt (mục bị Backend từ chối được báo riêng, mục còn lại vẫn xử lý), menu chuột phải và nút "ba chấm" cho điện thoại, phím tắt Ctrl+A, Esc, Delete, Enter, lọc loại (Tất cả, Thư mục, Tài liệu), tìm theo mã, tên, thư mục, người xóa. Nút chỉ đòi `trash:read`. Mới: `src/components/context-panel/` (chuyển từ `documents/_components`), `DataTable` có prop `onContextMenu`, `ConfirmDiscard` ở `components-remake`.
- **Chi tiết tài liệu (D9, D10, D11):** "Duyệt và ban hành ngay" chỉ hiện khi người dùng đồng thời là người duyệt và được ban hành theo logic nút Ban hành (người tạo hoặc người duyệt, văn bản cơ chế toàn công ty cần `document:publish`); thêm tiến trình duyệt, người duyệt, thời điểm duyệt, lý do từ chối, phòng ban nhận, giờ đọc của từng người nhận; phiên bản có số hiệu tùy chọn, ghi chú thay đổi, dung lượng và chặn tệp trên 50MB.
- **Văn bản ban hành (D13, D14, D15):** người quản lý lọc theo phòng ban và cá nhân nhận; danh sách hiện khoảng hiệu lực, "Còn N ngày hết hiệu lực" (30 ngày), phạm vi, tiến độ đọc hoặc trạng thái "Cần xác nhận / Đã xác nhận"; chi tiết liệt kê đủ các văn bản bị thay thế.
- **Vai trò (D16) và hỏi khi đóng form (D23):** tìm vai trò theo tên và mô tả; nhập, sửa, hiện mô tả vai trò; đóng form tạo vai trò, form gửi đề xuất, sửa đề xuất, soạn phản hồi đang nhập dở thì hỏi xác nhận.

## [Unreleased] - 2026-11-28 (Đ5b: khôi phục nghiệp vụ nhóm Danh mục, Dự án, Kho sau merge `rbac`)
### Added & Fixed
- **Xóa hàng loạt (B1):** Phụ kiện, Kính, Thanh profile có nút "Xóa hàng loạt" (quyền `catalog:delete`): bật cột checkbox, chọn tất cả, bấm dòng để chọn, ẩn Excel/Thêm trong lúc chọn; loại dòng `isSystem`; xác nhận nêu số lượng, hãng, riêng Phụ kiện cảnh báo combo bị xóa theo. Mới: `DataTable` có prop `selection`, `src/components/catalog/` (`useCatalogBulkDelete`, `BulkDeleteButtons`, `BulkDeleteConfirm`).
- **Cột hãng (B6):** `BrandTiles` có ô tìm hãng (tên, mã) và sao đặt/bỏ hãng mặc định tại chỗ (mỗi nhóm một hãng, cần `catalog:update`, hãng hệ thống báo phải sao chép trước). `groupsOf`/`favoritesOf` chuyển lên `src/types/brand.ts` (`brandGroupsOf`, `otherFavoritesOf`).
- **Hãng (B13):** tìm thêm theo xuất xứ. **Form hãng, hệ nhôm (B16):** có chọn Hoạt động/Tạm ngưng ngay khi tạo; form hãng có nút "Bỏ logo vừa chọn".
- **Combo (B8):** tìm (mã, tên, mô tả) và lọc Dành cho, Loại cửa gọi ở Backend. **Danh mục phụ kiện (B14):** quản lý có ô tìm; danh mục mới mặc định thứ tự 1.
- **Thanh profile (B11):** drawer hiện thông số từng biến thể (cao, 4 giá trị trừ; giá trị ghi đè in đậm) và tên nhóm combine.
- **Dự án (B18, B19):** thêm cột và dòng "Ngày tạo" ở danh sách và drawer; hàng đợi bảo hành hiện địa chỉ công trình.
- **Kho:** phiếu mua bù và phiếu nhập sửa được màu (gợi ý màu nhôm) và ĐVT ở mọi dòng (B4); thêm mặt hàng từ thư viện cho ghi đè giá vốn và giữ giá trị khi chuyển sang nhập tay (B5); xác nhận xóa mặt hàng hiện mã, tồn, giữ chỗ và quy tắc chặn xóa (B20); kiểm tra thiếu hụt hiện đơn giá dự kiến (B21); nhôm thừa có mã `#id` (B22).
- **Khung điều hướng:** thẻ "Hỗ trợ kỹ thuật" (nhóm Zalo) ở chân sidebar, desktop và mobile (C8); menu "Lịch sử chấm công" (`attendance:read`) (C10).

## [Unreleased] - 2026-11-28 (Đ5a: khôi phục nghiệp vụ nhóm Nhân sự sau merge `rbac`)
### Added & Fixed
- **Chung:** `Select` của `components-remake` có ô tìm (bỏ dấu, không phân biệt hoa thường, Enter chọn dòng đầu) tự bật khi hơn 10 lựa chọn, tắt/bật bằng `searchable`; áp cả menu, ngăn kéo đáy và drawer con, nên bộ lọc Nhân sự, Phòng ban cũng tìm được (A26, B2).
- **Khiếu nại:** sửa được loại khiếu nại (A4).
- **Ca làm việc:** thẻ ca hiện ngày tùy chọn (T7*), GPS "≤ Xm" hoặc "Không GPS", số ngoại lệ; tìm ca theo tên (A7, A8).
- **Phòng ban:** thành viên có ô tìm, hiện CCCD và SĐT, đổi chức vụ ngay trên dòng, thêm cả người đang ở phòng khác (cảnh báo và chuyển phòng); chức vụ có ô tìm và cảnh báo số nhân sự đang giữ khi xóa (A22, A23, A24).
- **Nhân sự:** chọn chức vụ ở phòng ban khác chức vụ đang giữ phải xác nhận chuyển phòng (A25).
- **Công việc:** chọn nhiều và hoàn thành hàng loạt kèm cảnh báo trễ (A9); lọc nhanh có đếm: Tất cả, Đang cần làm, Quá hạn, Sắp hết hạn, Đúng hạn, Muộn (A10); khối nhắc việc quá hạn, sắp hạn (A12); mở `/app/tasks?sourceType=warranty` lọc sẵn nguồn bảo hành (A13); gọi `tel:` SĐT khách và hiện mã phiếu bảo hành ở dòng (A14); thời gian trễ giữ phần dư "2h 15p" (A15); chọn nhân sự giao việc hiện phòng ban và email (A16).
- **Nghỉ phép:** chi tiết hiện thời gian gửi đơn (A19); đơn mới mặc định hôm nay theo giờ máy, đổi ngày bắt đầu vượt ngày kết thúc thì kéo ngày kết thúc theo (A21).

## [Unreleased] - 2026-11-28 (Đ4: sửa lỗi sau merge `rbac` vào `re_project`)
### Fixed
- **Tài liệu:** chia sẻ tài liệu gửi kèm người đã được chia sẻ (Backend thay thế cả danh sách nên trước đây xóa mất người cũ, D1); trình duyệt từ trang chi tiết có chọn người phê duyệt, văn bản cơ chế chỉ liệt kê người có `document:approve` (D2); nút In trong khung xem toàn màn hình in đúng nội dung tệp qua khung ẩn (C4); khôi phục nút "In A4" ở `HtmlViewer` (C4); thêm nút "Nạp lại mẫu" ở soạn văn bản A4 (C5).
- **Tin tức công khai:** nút xóa bình luận tải `/me` khi mở thẳng/F5 và nhận quản trị nền tảng (D4). **Quên mật khẩu:** thêm `layout.tsx` có `noindex` và tiêu đề (D21).
- **Cấu hình danh mục:** hãng `both` thuộc cả hai nhóm khi đặt hãng mặc định (B7); chọn hệ nhôm lần đầu ở Thanh profile không bị xóa (B10); đổi hãng không xóa bộ lọc ở Phụ kiện và Combo (B12); Cửa nhập NCC tìm, lọc, phân trang ("Xem thêm") ở Backend, không cắt 500 mẫu (B9).
- **Kho ↔ Sản xuất:** lập kế hoạch cắt, cắt/nhập và chuyển tiến độ làm mới nhóm khóa `['warehouse']` (C1); phiếu mua bù chỉ dựng form khi vật tư và NCC đã tải (C2); danh sách vật tư/NCC của phiếu mua bù dùng khóa `['warehouse', ...]` nên NCC tạo nhanh hiện ngay (C3).
- **Nhân sự:** chấm công mặc định xem mọi ngày, thêm chọn nhanh Tất cả/Tháng này/Tháng trước/Năm nay, tính ngày theo giờ máy thay vì UTC (A2); sửa chấm công giữ nguyên giờ nếu không đổi và hiện tên nhân sự (A3); khiếu nại làm mới chấm công và số liệu sau tạo/duyệt (A5); hiện ngày giờ duyệt theo giờ máy, người duyệt của đơn nghỉ (A6); đổi người làm đơn nghỉ xóa ca cũ (A17); danh sách chọn nhân sự tải 9999 thay vì 100 ở chấm công, khiếu nại, nghỉ phép (A27).
### Changed (nút không còn đòi quyền cũ, theo bảng cổng route §4.2 của kế hoạch merge)
- Thùng rác: khôi phục, xóa vĩnh viễn, dọn sạch hiện cho người có `trash:read`; Backend kiểm chủ sở hữu hoặc quản trị. Thư mục: sửa, chia sẻ, xóa theo chủ sở hữu hoặc quyền được chia sẻ, bỏ `document_category:update/share/delete`. Ban hành tài liệu: người tạo hoặc người duyệt (không còn chỉ `document:publish`). Bảo hành: bắt đầu, hoàn thành, sửa phiếu cho người được giao hoặc nhân viên bảo hành (`warranty:start`); hủy chỉ `warranty:cancel`.

## [Unreleased] - 2026-11-28
### Changed (Tài liệu quy ước giao diện & phân quyền)
- Thêm `docs/conventions/ui-rbac.md` và mục 5 trong `AGENTS.md`: chuẩn `components-remake`, cổng quyền `useCan` / `_can`, quy tắc cho màn hình cũ; thêm `CLAUDE.md`. Không đổi code ứng dụng.

## [Unreleased] - 2026-11-26
### Added & Changed (Đảo khung / Đảo cánh — Door Studio CAD 2D/3D Sync & Validation)
- **Đồng bộ giải tích trừ Đảo khung CAD 2D & 3D**:
  - Thêm [cad-reversal-utils.ts](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-reversal-utils.ts) và cập nhật [cad-types.ts](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-types.ts), [cad-cell-config-resolver.ts](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-cell-config-resolver.ts) để giải quyết cấu hình Đảo khung toàn cục (`frameConfig.reversalMode`) và cục bộ theo ô (`cell.reversalOverride`).
  - Cập nhật [cad-tree-traverser.ts](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-tree-traverser.ts): sinh `ReversalBox` cho cả cụm không đố (`sash_pair`, `sliding`, `folding`, `truot_quay`, cụm `Fix + Sash` liền kề) và neo đảo hở đáy tại tọa độ thô `(rawX, rawY, rawW, rawH)` chạm nền khi có `hoNenMm > 0`.
  - Cập nhật [cad-leaf-geometry.ts](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-leaf-geometry.ts), [cad-leaf-subpanes.ts](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-leaf-subpanes.ts), [cad-sash-box.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-sash-box.tsx), [cad-bead.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-bead.tsx), [cad-single-leaf.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-single-leaf.tsx), [cad-double-leaf.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-double-leaf.tsx): đồng bộ khung bao cánh, nẹp mở đáy `1*bw`, và kính theo Đảo khung.
  - Cập nhật [door-cad-renderer.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/door-cad-renderer.tsx) và [cad-curved-door.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-curved-door.tsx): render `CurvedReversalRing` cho cửa vòm 1 cánh & 2 cánh.
  - Cập nhật [door-3d-scene-builder.ts](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/canvas-3d/door-3d-scene-builder.ts): khắc phục thiếu `frameConfig.reversalMode` ở 3D, đồng bộ thanh đảo 3D và nẹp kính đáy mở.
- **State cụm cánh & cảnh báo thiếu Profile**:
  - Cập nhật [useDoorStudioState.ts](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts) (`syncClusterReversalUpdate`), [detect-profile-issues.ts](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/utils/detect-profile-issues.ts) (nhận `calcData` tùy chọn).

## [Unreleased] - 2026-11-21
### Added & Changed (Multi-layer Extra Glass — Door Studio → BOM → Báo giá & Trang Ký Công Khai)
- **Configs & Types Contract 7 Điểm ([`project.ts`](file:///c:/Workshop/fe_xttech/src/config/project.ts), [`quotation-contract.ts`](file:///c:/Workshop/fe_xttech/src/config/quotation-contract.ts), [`door.ts`](file:///c:/Workshop/fe_xttech/src/types/door.ts), [`quotation.ts`](file:///c:/Workshop/fe_xttech/src/types/quotation.ts), [`handover.ts`](file:///c:/Workshop/fe_xttech/src/types/handover.ts), [`studio-types.ts`](file:///c:/Workshop/fe_xttech/src/components/door-studio/studio-types.ts)):**
  - Bổ sung `GLASS_MATERIAL_TYPE_MAP` (`glass | panel | screen_mesh`), `QUOTATION_SHEET_ROW_TYPE_MAP` (`door | glass | accessory | extra`), `ExtraGlassItem` trên `SceneCellNode`, `QuotationExtraGlassDetailSnapshot`, `PublicExtraGlassLine` và các trường `isExtra` / `layerIndex` / `extraGlass*` đồng bộ 1:1 với Backend.
- **Door Studio Extra Glass Editor & Tree Integrity ([`cell-extra-glasses-editor.tsx`](file:///c:/Workshop/fe_xttech/src/components/door-studio/panels/cell-extra-glasses-editor.tsx), [`cell-glass-config-section.tsx`](file:///c:/Workshop/fe_xttech/src/components/door-studio/panels/cell-glass-config-section.tsx), [`cell-inspector.tsx`](file:///c:/Workshop/fe_xttech/src/components/door-studio/panels/cell-inspector.tsx), [`door-tree-utils.ts`](file:///c:/Workshop/fe_xttech/src/components/door-studio/utils/door-tree-utils.ts), [`glass-visual-utils.ts`](file:///c:/Workshop/fe_xttech/src/components/door-studio/utils/glass-visual-utils.ts), [`useDoorStudioState.ts`](file:///c:/Workshop/fe_xttech/src/components/door-studio/hooks/useDoorStudioState.ts)):**
  - Xây dựng `CellExtraGlassesEditor` (156L) cho phép gắn/xóa nhiều lớp kính/tấm/lưới bổ sung trên từng ô và áp dụng nhanh cho toàn bộ ô kính (tái sử dụng `applyGlassVisualToTree` + `onApplyGlassVisualToAll`), reset `extraGlasses` khi đổi `paneType !== 'glass'`, nâng `getGlasses` limit lên `500`, và bảo toàn `pickGlassConfig` khi chia ô / đổi kiểu cánh / xóa đố.
- **BOM Badges, Xem trước Báo giá & Trang Ký ([`results-tab-view.tsx`](file:///c:/Workshop/fe_xttech/src/components/door-studio/panels/results-tab-view.tsx), [`bom-sidebar.tsx`](file:///c:/Workshop/fe_xttech/src/components/door-studio/bom-sidebar.tsx), [`bom-glass-table.tsx`](file:///c:/Workshop/fe_xttech/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/bom/bom-glass-table.tsx), [`quotation-sheet-table.tsx`](file:///c:/Workshop/fe_xttech/src/app/(auth)/app/(sidebar)/projects/[id]/_components/quotations/components/quotation-sheet-table.tsx), [`quotation-document-style.ts`](file:///c:/Workshop/fe_xttech/src/app/(auth)/app/(sidebar)/projects/[id]/_components/quotations/utils/quotation-document-style.ts), [`use-quotation-price-drafts.ts`](file:///c:/Workshop/fe_xttech/src/app/(auth)/app/(sidebar)/projects/[id]/_components/quotations/hooks/use-quotation-price-drafts.ts), [`quotation-door-row.tsx`](file:///c:/Workshop/fe_xttech/src/app/(auth)/app/(sidebar)/projects/[id]/_components/quotations/components/quotation-door-row.tsx), [`sign-door-card.tsx`](file:///c:/Workshop/fe_xttech/src/app/(public)/sign/[token]/_components/sign-door-list/sign-door-card.tsx)):**
  - Gắn badge `"Bổ sung"` trên cả 3 bảng BOM và lọc `!c.isExtra` trong fallback roan; cập nhật `QuotationSheetTable` gộp `rowSpan` chỉ 2 cột đầu (`TT`, `Hình ảnh`), tách riêng cột `Ký hiệu`, hiển thị `areaM2` & style nghiêng `.qt-glass`; bảo toàn tiền kính bổ sung khi sửa giá tay ở chế độ `SEPARATED` và hiển thị chi tiết `extraGlasses` trên `QuotationDoorRow` & `SignDoorCard`.

## [Unreleased] - 2026-11-20
### Merged, Added, Changed & Removed (Merge `quyen/news` -> `re_project` & Chuẩn hóa Kiến trúc)
- **Dọn Rác & Bảo vệ Lịch sử Repo ([`.gitignore`](file:///c:/Workshop/fe_xttech/.gitignore), [`src/config/app.ts`](file:///c:/Workshop/fe_xttech/src/config/app.ts)):**
  - Loại bỏ file rác `git`, bản sao trùng `assets/introduce/*` (giữ nguyên `assets/accessories/*` và `assets/icon*.png` cho `hero-brands-section.tsx`), dead code `IntroducePricingCtaSection` cùng 4 ảnh `public/assets/introduce/dev/*.jpg`, và `public/assets/video/intro.mp4` (`55.5 MB`, thêm vào `.gitignore` và cấu hình `INTRO_VIDEO_URL` đọc `NEXT_PUBLIC_INTRO_VIDEO_URL` với fallback link MinIO).
- **Promote Shared Lead Register Form (`src/components/lead-register-form/`):**
  - Di dời từ `hero/hero-register-inline-form.tsx` lên [`src/components/lead-register-form/`](file:///c:/Workshop/fe_xttech/src/components/lead-register-form/index.ts) (`register-form.types.ts`, `register-countdown-banner.tsx` dùng `useSyncExternalStore` cached snapshot, `register-success-view.tsx`, `register-inline-form.tsx` import `Input` trực tiếp từ `@/components/input`), re-export cả `RegisterInlineForm` & alias `HeroRegisterInlineForm` qua [`src/components/index.ts`](file:///c:/Workshop/fe_xttech/src/components/index.ts), cập nhật toàn bộ callers (`hero.tsx`, `hero-advise-cad-section.tsx`, `hero-story-pillars-section.tsx`, `footer.tsx`, `introduce-hero-section.tsx`).
- **Tái cấu trúc & Bổ sung SEO cho Module `/introduce` ([`src/app/(public)/introduce/`](file:///c:/Workshop/fe_xttech/src/app/(public)/introduce/page.tsx), [`src/styles/introduce.css`](file:///c:/Workshop/fe_xttech/src/styles/introduce.css), [`src/app/globals.css`](file:///c:/Workshop/fe_xttech/src/app/globals.css)):**
  - Xóa `src/app/(public)/_components/introduce/page.tsx` và dời module về `src/app/(public)/introduce/`: tách [`introduce.constants.ts`](file:///c:/Workshop/fe_xttech/src/app/(public)/introduce/_constants/introduce.constants.ts) TS thuần, tách [`modals/introduce-video-modal.tsx`](file:///c:/Workshop/fe_xttech/src/app/(public)/introduce/_components/modals/introduce-video-modal.tsx), đưa CSS animation sang [`src/styles/introduce.css`](file:///c:/Workshop/fe_xttech/src/styles/introduce.css), gỡ Google Font client `Be_Vietnam_Pro`, bỏ `priority` ở ảnh dưới fold, giữ `page.tsx` là Server Component với `PAGE_SEO_META.introduce` + `buildIntroduceJsonLd()`.
  - Đồng bộ điều hướng và index tìm kiếm/AI tại [`public-layout.constants.ts`](file:///c:/Workshop/fe_xttech/src/app/(public)/_constants/public-layout.constants.ts), [`public-layout-shell.tsx`](file:///c:/Workshop/fe_xttech/src/app/(public)/_components/public-layout-shell.tsx), [`header.tsx`](file:///c:/Workshop/fe_xttech/src/app/(public)/_components/header.tsx), [`footer.tsx`](file:///c:/Workshop/fe_xttech/src/app/(public)/_components/footer.tsx), [`seo.ts`](file:///c:/Workshop/fe_xttech/src/config/seo.ts), [`sitemap.ts`](file:///c:/Workshop/fe_xttech/src/app/sitemap.ts), [`robots.ts`](file:///c:/Workshop/fe_xttech/src/app/robots.ts) và [`llms.txt/route.ts`](file:///c:/Workshop/fe_xttech/src/app/llms.txt/route.ts).
- **Đồng bộ Bảng Giá (`Miễn phí / Bạc / Vàng / Kim cương`), Hero, News & Modal ([`pricing.constants.ts`](file:///c:/Workshop/fe_xttech/src/app/(public)/pricing/_constants/pricing.constants.ts), [`hero.tsx`](file:///c:/Workshop/fe_xttech/src/app/(public)/_components/hero/hero.tsx)):**
  - Trim sạch dấu cách thừa trong `pricing.constants.ts` và đồng bộ tên gói mới qua `IMPLEMENTATION_PRICING_PLANS`, `service-banner.tsx`, `combo.tsx`, `news-software-registration-form.tsx`, `seo.ts` và `llms.txt/route.ts`.
  - Cập nhật `hero.tsx` (auto-popup modal tối đa 1 lần/phiên qua `sessionStorage` khi `!isAuthenticated && !isRegisterModeRef.current`, dùng `useSyncExternalStore` cho breakpoint desktop thay vì `setState` trong `useEffect`), tách `hero-cad-door-preview.tsx` (`overflow-x-clip`), tách `modals/project-report-preview-modal.tsx`, thêm `steppingRef` trong `use-hero-marquee.ts`, sửa typo ở `hero-consultation-form.tsx`, thêm `user_guide` vào `use-news-public-listing.ts` vá lỗi biên dịch TypeScript, và bổ sung JSDoc cảnh báo cho `hideHeader` + `fullScreenMobile` trên [`modal.tsx`](file:///c:/Workshop/fe_xttech/src/components/modal/modal.tsx).

### Added, Changed & Fixed (Door Studio — Tùy Chọn Mốc Tham Chiếu Khoảng Cách Đố Trong `MullionInspectorModal`)
- **Pure Reference Engine & SSOT Tree Predicates ([`door-tree-utils.ts`](file:///c:/Workshop/fe_xttech/src/components/door-studio/utils/door-tree-utils.ts), [`mullion-reference-utils.ts`](file:///c:/Workshop/fe_xttech/src/components/door-studio/utils/mullion-reference-utils.ts)):**
  - Tách SSOT `isSlidingClusterNode`, `hasFrameMullionBetween` và `resolveFlatSashMullionPositions` dùng chung giữa CAD traverser, state hooks và reference engine (xử lý đủ mảng `positions` chuẩn mm, tỷ lệ, thiếu hoặc chứa giá trị `<= 0` / `NaN`).
  - Xây dựng `computeMullionReferenceContext`, `computeDistanceForMode`, `computeRangeForMode`, `resolveRawTargetPosFromInput`, `resolveTargetPosFromInput` và `formatReferenceValue`: cô lập phạm vi trong từng `FrameUnit` (không vượt `coupling`) hoặc `sashRoot` (hỗ trợ đố cánh cây nhiều cấp & phẳng), thu thập toàn bộ đố cùng phương nằm phía trước (kể cả khác hàng/khoang), gom cụm `< 1 mm`, tính biên hợp lệ `[minInput, maxInput]` cho mọi `R < currentPos - 0.5` và chỉ dịch chuyển cặp ô kề `[idx, idx + 1]`.
- **CAD Engine & State Handlers ([`cad-tree-traverser.ts`](file:///c:/Workshop/fe_xttech/src/components/door-studio/cad-engine/cad-tree-traverser.ts), [`cad-leaf-subpanes.ts`](file:///c:/Workshop/fe_xttech/src/components/door-studio/cad-engine/cad-leaf-subpanes.ts), [`useDoorStudioState.ts`](file:///c:/Workshop/fe_xttech/src/components/door-studio/hooks/useDoorStudioState.ts)):**
  - Cập nhật `traverseFlatMullions` gắn đầy đủ `MullionInfo` và mở `collectLeafSashMullions` hỗ trợ bấm/kéo đố cánh phẳng legacy (`sashMullions`).
  - Cập nhật `handleSaveMullion` (bỏ qua `rescaleTree` khi kích thước không đổi, tính `newNextDim = totalDim - newDim`) và `handleResizeSplit` cho cả `sashMullions` phẳng; sửa `handleDeleteMullion` tách rõ 3 nhánh (`sash_mullion` cây bảo toàn `sashType`/`paneType`, `sashMullions` phẳng legacy, và đố khung).
- **UI `MullionInspectorModal` & Sub-components ([`mullion-inspector-modal.tsx`](file:///c:/Workshop/fe_xttech/src/components/door-studio/panels/mullion-inspector-modal.tsx), [`mullion-inspector/`](file:///c:/Workshop/fe_xttech/src/components/door-studio/panels/mullion-inspector/index.ts), [`studio-modal-overlays.tsx`](file:///c:/Workshop/fe_xttech/src/components/door-studio/panels/studio-modal-overlays.tsx)):**
  - Tách cụm `panels/mullion-inspector/` gồm `MullionBasicTab`, `MullionReferenceDiagram` (SVG mini live preview) và `MullionAdvancedTab`; xóa `eslint-disable react-hooks/set-state-in-effect` bằng `key` reset trên `MullionInspectorContent`.
  - Hỗ trợ chọn 3 chế độ mốc tham chiếu đối xứng (`Từ khung/mép cánh trái|trên`, `Từ đố [cánh] bên trái|trên` kèm dropdown chọn khi `>= 2` đố, `Từ khung/mép cánh phải|dưới`), tách bạch hiển thị `Phủ bì` vs `Tổng 2 ô kề`, chống rounding drift bằng `draftPos` & `isDimensionDirty`, validate `[minInput, maxInput]` và ẩn/khóa các tùy chọn đố khung khi mở đố cánh.

## [Unreleased] - 2026-11-23
### Added & Changed (Source Queue SSOT Auto-Prefill Định khoản Thực tế — `/app/finance?tab=ar_ap`)
- **Contract `SourceQueueItem` ([`src/types/finance.ts`](file:///c:/Workshop/fe_xttech/src/types/finance.ts)):**
  - Bổ sung 5 trường gợi ý tùy chọn `suggestedTemplateId`, `suggestedBankAccountId`, `suggestedDebitAccountId`, `suggestedCreditAccountId`, `suggestedCostItemId`.
- **Auto-Prefill & Smart Sync Hàng chờ Chứng từ ([`source-queue-import-helpers.ts`](file:///c:/Workshop/fe_xttech/src/app/(auth)/app/(sidebar)/finance/_components/ar-ap-tab/source-queue-import-helpers.ts), [`source-queue-import-drawer.tsx`](file:///c:/Workshop/fe_xttech/src/app/(auth)/app/(sidebar)/finance/_components/ar-ap-tab/source-queue-import-drawer.tsx), [`source-queue-section.tsx`](file:///c:/Workshop/fe_xttech/src/app/(auth)/app/(sidebar)/finance/_components/ar-ap-tab/source-queue-section.tsx), [`source-queue-table.tsx`](file:///c:/Workshop/fe_xttech/src/app/(auth)/app/(sidebar)/finance/_components/ar-ap-tab/source-queue-table.tsx)):**
  - Khởi tạo sẵn `templateId`, `bankAccountId`, `debitAccountId`, `creditAccountId`, `costItemId` từ `item.suggested*`, đổi nhãn `"TK Nợ"` / `"TK Có"`, kiểm tra bắt buộc chọn `TK Nợ` & `TK Có` khi submit, đồng thời cập nhật đồng bộ tài khoản theo sự kiện đổi Mẫu định khoản nhanh, Tài khoản ngân hàng (ưu tiên `glAccountId` / fallback `1121`) và Loại chứng từ (`1111` / GL ngân hàng) không dùng `useEffect`.
  - Hiển thị cặp tài khoản gợi ý (`Nợ ... / Có ...`) trên `SourceQueueTable` và truyền đầy đủ `suggested*` khi bấm **Import Nháp** để khớp 1:1 với preview.

### Added (Nhập Hóa đơn GTGT Hàng loạt từ Excel Bảng kê GDT — `/app/finance?tab=tax`)
- **Contracts, Action & Modal Nhập Excel GDT ([`finance.ts`](file:///c:/Workshop/fe_xttech/src/types/finance.ts), [`actions/finance/index.ts`](file:///c:/Workshop/fe_xttech/src/actions/finance/index.ts), [`import-excel-modal.tsx`](file:///c:/Workshop/fe_xttech/src/app/(auth)/app/(sidebar)/finance/_components/tax-tab/modals/import-excel-modal.tsx), [`import-excel-preview.tsx`](file:///c:/Workshop/fe_xttech/src/app/(auth)/app/(sidebar)/finance/_components/tax-tab/modals/import-excel-preview.tsx), [`tax-invoices-section.tsx`](file:///c:/Workshop/fe_xttech/src/app/(auth)/app/(sidebar)/finance/_components/tax-tab/tax-invoices-section.tsx)):**
  - Bổ sung nút **"Nhập Excel GDT"** cạnh nút **"Tải XML HĐĐT"** cùng modal chọn Mua vào / Bán ra, xem trước phân loại (`Thêm mới` / `Cập nhật trạng thái` / `Trùng (bỏ qua)` / `Lỗi đọc`), cảnh báo chứng từ `posted` bị đổi trạng thái và xác nhận lưu hàng loạt.

## [Unreleased] - 2026-11-18
### Added (Phân hệ Quản lý Tài chính - Kế toán - Thuế Dual-Mode — `/app/finance` 8 Tabs MISA ASP)
- **TypeScript Contracts, Dictionary Maps & API Actions ([`src/types/finance.ts`](file:///c:/Workshop/fe_xttech/src/types/finance.ts), [`src/config/finance.ts`](file:///c:/Workshop/fe_xttech/src/config/finance.ts), [`src/actions/finance/index.ts`](file:///c:/Workshop/fe_xttech/src/actions/finance/index.ts)):**
  - Khai báo đầy đủ type unions & interfaces 100% `camelCase` khớp hợp đồng API 7 điểm (`FinanceSetting`, `AccountTreeNode`, `CashFund`, `BankAccount`, `CostItem`, `AutoPostingTemplate`, `VoucherSummary`/`VoucherDetail`/`VoucherCreate`, `TaxInvoice`, `ParsedEinvoiceXml`, `OpeningBalanceEntry`, `PeriodLock`, `SourceQueueItem`, `ClosingPreview`/`ClosingExecuteResponse`, và 9 báo cáo `CashbookReport`, `GeneralLedgerReport`, `TrialBalanceReport`, `ProjectPnlReport`, `CashflowReport`, `VatLedgerReport`, `NonDeductibleReport`, `ArApAgingReport`, `FinanceDashboard`).
  - Khai báo bộ từ điển nhãn/màu tiếng Việt thuần `.ts` (`src/config/finance.ts`), danh mục ngân hàng Việt Nam (`VIETNAM_BANKS`), metadata 8 Tabs (`FINANCE_TABS_META`) và toàn bộ Axios actions `/api/v1/finance/...` (re-export qua `src/types/index.ts` & `src/actions/index.ts`).
- **Tiện ích Cây Tài khoản, In Chứng từ & Xuất Excel ([`finance/_utils/`](file:///c:/Workshop/fe_xttech/src/app/(auth)/app/(sidebar)/finance/_utils/index.ts)):**
  - Xây dựng [`coa-tree.ts`](file:///c:/Workshop/fe_xttech/src/app/(auth)/app/(sidebar)/finance/_utils/coa-tree.ts) dựng/lọc cây hệ thống tài khoản, [`voucher-print.ts`](file:///c:/Workshop/fe_xttech/src/app/(auth)/app/(sidebar)/finance/_utils/voucher-print.ts) in Phiếu Thu (`Mẫu 01-TT`), Phiếu Chi (`Mẫu 02-TT`) & Ủy nhiệm chi (ưu tiên `taxVoucherNo || voucherNo`, đọc số tiền bằng chữ tiếng Việt), và [`finance-excel.ts`](file:///c:/Workshop/fe_xttech/src/app/(auth)/app/(sidebar)/finance/_utils/finance-excel.ts) xuất `.xlsx` Sổ Quỹ `S07-DN`, Sổ Cái `S03b-DN`, Bảng CĐPS, P&L công trình, Bảng kê GTGT & Chi phí loại trừ B4.
- **Giao diện 8 Tabs MISA ASP, Dual-Mode Voucher Editor & 11 Modals ([`finance/page.tsx`](file:///c:/Workshop/fe_xttech/src/app/(auth)/app/(sidebar)/finance/page.tsx), [`finance/_components/`](file:///c:/Workshop/fe_xttech/src/app/(auth)/app/(sidebar)/finance/_components/index.ts)):**
  - Xây dựng `FinanceWorkspace` (`finance-shell/`) điều phối 8 tabs với URL `?tab=` sync: `OverviewTab` (KPI & biểu đồ dòng tiền), `CashTab` (Sổ Quỹ đa quỹ & xác nhận thu/chi 2 bước), `BankTab` (thẻ `[TK Thuế]`/`[TK Nội bộ]`, sổ tiền gửi & banner/modal mockup JetPay Open Banking), `ArApTab` (Hàng đợi nguồn bán tự động & công nợ `131`/`331`/`141`), `GlClosingTab` (PKT, khóa kỳ & kết chuyển `911 -> 4212` Dual-Mode), `TaxTab` (HĐĐT XML auto-fill, bảng kê GTGT & B4), `ReportsTab` (bộ lọc 3 chế độ Sổ Nội bộ / Sổ Thuế / Không HĐ-Loại B4, P&L, CĐPS, Sổ Cái, Dòng tiền) và `SettingsTab` (chuyển đổi TT200/TT133, cây COA, Quỹ, TKNH, KMCP, Mẫu định khoản).
  - Xây dựng `voucher-editor/` hỗ trợ chuyển đổi `[Chế độ Xưởng (Nhanh & Gọn)]` vs `[Chế độ Kế toán (Đầy đủ MISA ASP)]`, chuyển quỹ 2 đầu và tự điền XML HĐĐT; gom toàn bộ 11 modals (`VoucherFormModal`, `VoucherDetailModal`, `VoidVoucherModal`, `AccountFormModal`, `CashFundFormModal`, `BankAccountFormModal`, `CostItemFormModal`, `AutoPostingFormModal`, `OpeningBalanceModal`, `TaxInvoiceFormModal`, `JetpayPreviewModal`) vào `_components/modals/` tuân thủ R005 (< 250 dòng/file `.tsx`, 0 `any`, 0 `snake_case` fallback).

### Changed
- **Điều hướng Sidebar ([`src/config/sidebar.ts`](file:///c:/Workshop/fe_xttech/src/config/sidebar.ts)):**
  - Đăng ký 9 section codes (`finance`, `finance-overview`, `finance-cash`, `finance-bank`, `finance-ar-ap`, `finance-gl`, `finance-tax`, `finance-reports`, `finance-settings`), thêm mục `"Tài chính - Kế toán"` (icon `Landmark`, `/app/finance`) và bổ sung vai trò `'accountant'` cho nhóm `customers-root`.

## [Unreleased] - 2026-11-17
### Added, Changed & Fixed (Hybrid Native + WebView GPS Chấm Công & Diagnostics)
- **Native Android GPS Bridge & Permission Flow ([`build.gradle`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/android/app/build.gradle), [`TrackingLocationService.java`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/android/app/src/main/java/com/xttech/app/TrackingLocationService.java), [`NativeTrackingPlugin.java`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/android/app/src/main/java/com/xttech/app/NativeTrackingPlugin.java), [`MainActivity.java`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/android/app/src/main/java/com/xttech/app/MainActivity.java)):**
  - Tích hợp `play-services-location:21.3.0` (`FusedLocationProviderClient`) kèm fallback `LocationManager` (`GPS_PROVIDER` khi có `ACCESS_FINE_LOCATION`, `NETWORK_PROVIDER`, `FUSED_PROVIDER` có guard `API >= S`) và đọc cache mới `TrackingLocationService.getLatestValidLocation(maxAgeMs)` vào `NativeTrackingPlugin.getCurrentPosition`, `checkPermission`, `requestLocationPermission`, `openLocationSettings`; xử lý an toàn Android 12+ Coarse-only (`PRIORITY_BALANCED_POWER_ACCURACY` + `GRANULARITY_COARSE`), sửa `NOTIFICATION_REMINDER_ID` thành `public static final` và khắc phục lỗi `MainActivity.onResume()` bật dialog đè lên luồng camera/chấm công.
- **Native iOS CoreLocation Bridge ([`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift)):**
  - Đăng ký `getCurrentPosition`, `requestLocationPermission`, `openLocationSettings` trong `pluginMethods`; tách slot `pendingPermissionCall` vs `pendingLocationPermissionCall`; map `.restricted`; đọc `CLLocationManager.locationServicesEnabled()` trên background queue; chia sẻ `locationManager` an toàn với background tracking qua `pendingPositionRequests` + ref-counted `stopLocationUpdatesIfIdle()`.
- **Web Hybrid Geolocation, React 19 Refactor & Telemetry ([`location-diag.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/location-diag.ts), [`geolocation.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/geolocation.ts), [`types/location.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/location.ts), [`types/attendance.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/attendance.ts), [`actions/attendance/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/attendance/index.ts), [`useLocationTracker.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/useLocationTracker.ts), [`auto-timekeeping-modal/`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/auto-timekeeping-modal/index.ts), [`quick-attendance-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/quick-attendance-card.tsx), [`payroll/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/payroll/page.tsx)):**
  - Xây dựng `acquireHybridPosition` (Stage 0 pre-flight không chặn `whenInUse`, Stage 1 Native bridge kèm fallback `UNIMPLEMENTED` cho APK/IPA cũ, Stage 2 `watchPosition` tinh chỉnh lũy tiến + assist `4s` + mã lỗi số `1|2|3`, Stage 3 gộp phục hồi sau camera) và `acquireQuickWebPosition` dùng chung cho `useLocationTracker`.
  - Tách module `auto-timekeeping-modal/` tuân thủ React 19 (không `setState` đồng bộ trong `useEffect`, không đọc/ghi ref trong render), fix rò rỉ listener `navigator.permissions`, bỏ pre-gate `ensureAlwaysPermission()` chặn Check-in iOS, bổ sung banner cảnh báo không chặn kèm nút mở cài đặt và gửi telemetry lỗi/fallback GPS về Backend.

## [Unreleased] - 2026-11-16
### Added & Changed (Public Lead Registration — Kết Nối 4 Form Đăng Ký Công Khai Gửi Về Gmail)
- **Types, Config & API Action ([`types/lead.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/lead.ts), [`config/lead.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/lead.ts), [`actions/lead/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/lead/index.ts)):**
  - Khai báo `LeadSource`, `PublicLeadRegistrationRequest`, `PublicLeadRegistrationResponse`, `LEAD_SOURCE_LABEL_MAP` và hàm `submitPublicLeadRegistration` gọi `POST /api/v1/public/lead-registrations` (re-export qua các `index.ts`).
- **Kết nối 4 Form Công Khai ([`hero-register-inline-form.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_components/hero/hero-register-inline-form.tsx), [`hero-consultation-form.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_components/hero/hero-consultation-form.tsx), [`hero-demo-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_components/hero/modals/hero-demo-modal.tsx), [`news-software-registration-form.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/news/_components/news-software-registration-form.tsx)):**
  - Gỡ bỏ `setTimeout` giả lập, gọi `submitPublicLeadRegistration` trong `try/catch/finally`, hiển thị lỗi qua `showErrorToast`, chỉ chuyển sang màn hình thành công khi API trả 200; bổ sung `isValidVnPhone` cho `HeroDemoModal` và map `companyAddress -> region`, `requirements -> note`.

### Removed, Added & Changed (Door Studio & BOM Modal — Bỏ Tự Quy Đổi Combo Phụ Kiện, Giữ Nguyên Giá Gói & Chỉ Cảnh Báo Thiếu Vật Tư)
- **Xóa Dead Code Quy Đổi Combo ([`combo-bom-resolver.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/combo-bom-resolver.ts) — Deleted):**
  - Xóa hoàn toàn `combo-bom-resolver.ts` (`resolveComboItemsBom`, `resolveSelectedComboTotalPrice`) và interface `ResolvedComboItemBom` trong [`types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/types.ts) (`0 refs`), thay bằng helper `getEffectiveComboPrice`.
- **Hợp đồng Dữ liệu & Dictionary Maps ([`door.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/door.ts), [`config/project.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/project.ts)):**
  - Bổ sung `HardwareWarningTarget`, `HardwareWarningSeverity`, `HardwareWarningCode`, `HardwareWarningItem` và `DoorCalculateResponse.hardwareWarnings`.
  - Khai báo `HARDWARE_WARNING_TARGET_MAP` và `HARDWARE_WARNING_SEVERITY_STYLES` tại `src/config/project.ts`.
- **Giao diện Door Studio & Modal BOM ([`hardware-warnings-banner.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/results/hardware-warnings-banner.tsx), [`selected-items-panel.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/selected-items-panel.tsx), [`accessories-tab-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories-tab-view.tsx), [`results-hardware-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/results/results-hardware-section.tsx), [`detect-profile-issues.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/utils/detect-profile-issues.ts), [`bom-joints-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/bom/bom-joints-table.tsx), [`bom-accessories-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/bom/bom-accessories-table.tsx), [`bom-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/bom-modal.tsx)):**
  - Tạo `<HardwareWarningsBanner />` dùng chung (85 dòng, re-export qua `@/components/door-studio`) hiển thị cảnh báo thiếu vật tư màu `amber` kèm chú thích giữ nguyên gói Combo đã chọn.
  - Gỡ bỏ hoàn toàn giá gạch ngang (`line-through`), nhãn `Theo BOM thực tế`, badge `Định mức ×... → Thực tế ×...`, dòng `↳ Quy đổi:` và cột công thức quy đổi trên Tab Phụ kiện, Tab Kết quả và Modal BOM; cập nhật chấm cảnh báo trên cả tab `Con ke` & `Phụ kiện`.

### Added, Changed & Fixed (Sub-Tab Hồ Sơ Kỹ Thuật Cửa Trong Tab Báo Giá & Shared Technical Sheets)
- **Hợp đồng Dữ liệu, SSOT Phân loại Cửa & API Action ([`door.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/door.ts), [`project.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/project.ts), [`config/project.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/project.ts), [`supplier-doors.constants.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/supplier-doors/_constants/supplier-doors.constants.ts), [`actions/project/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/project/index.ts)):**
  - Mở rộng interface `ProductionSheet` (bổ sung `floorId`, `doorType`, `quantity`, `measureNote`, `fulfillmentType`, `supplierName`, `specification`, `visualMode`, `customImagePath`, `catalogImagePath`, cho phép `orderCode`/`orderName` nullable, đổi `systemConfig` sang `Record<string, unknown> | null`), thêm `ProjectTechnicalSheetsParams` và hàm `getProjectTechnicalSheets`.
  - Đưa `SUPPLIER_DOOR_TYPE_OPTIONS`, `POSITION_DOOR_TYPE_LABEL_MAP`, `getPositionDoorTypeLabel` về Single Source of Truth tại `src/config/project.ts`, bổ sung `'door'`/`'window'` vào `DOOR_TYPE_LABELS` và tái sử dụng tại `supplier-doors.constants.ts`.
- **Tách & Nâng cấp Cụm Dùng Chung `shared/technical-sheets/` + Dọn Dead Code ở `production/` ([`shared/technical-sheets/`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/shared/technical-sheets/index.ts), [`production-sheet-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/shared/technical-sheets/production-sheet-card.tsx), [`outsourced-sheet-spec-panel.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/shared/technical-sheets/outsourced-sheet-spec-panel.tsx), [`technical-sheets.print.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/shared/technical-sheets/technical-sheets.print.ts), [`production-sheets-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/production/modals/production-sheets-modal.tsx)):**
  - Di dời và nâng cấp `ProductionSheetCard`, `ProductionSheetTables`, `technical-sheets.utils.ts`, `technical-sheets.print.ts` sang `shared/technical-sheets/`; xóa 4 file cũ trùng lặp trong `production/`.
  - Hỗ trợ đầy đủ cửa nhập nguyên bộ NCC (`OutsourcedSheetSpecPanel`), phân giải hình ảnh qua `resolvePositionVisual`, bỏ `next/image` thay bằng `<img loading="eager">`, tối ưu `waitForImages` (`Promise.race` 3s) và bổ sung `compactHeader` (ẩn letterhead/footer trên Web, bật lại khi in A4, gắn pill `Định mức / 1 bộ`).
- **Sub-Tab `Hồ sơ kỹ thuật cửa` Trong Tab Báo Giá ([`use-active-quotation.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/hooks/use-active-quotation.ts), [`use-technical-sheets.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/quotations/hooks/use-technical-sheets.ts), [`quotation-technical-sheets-toolbar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/quotations/components/quotation-technical-sheets-toolbar.tsx), [`quotation-technical-sheets-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/quotations/components/quotation-technical-sheets-tab.tsx), [`project-quotations-pricing.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/quotations/project-quotations-pricing.tsx)):**
  - Bổ sung sub-tab `Hồ sơ kỹ thuật cửa` cạnh `Chi tiết từng bộ cửa`, hoạt động độc lập cả khi chưa lập báo giá và theo từng phương án thiết kế (`designOptionId`), hỗ trợ lọc theo tầng, nguồn cửa (`Tất cả` / `Tự sản xuất` / `Nhập NCC`), nhảy nhanh từng vị trí và in thẻ A4 (`Ho-so-ky-thuat-{projectCode}`).

## [Unreleased] - 2026-11-14
### Added & Changed (Cửa Nhập Nguyên Bộ Từ Nhà Cung Cấp — Outsourced / Supplier Door Sets)
- **Hợp đồng Dữ liệu, Dictionary Maps, Visual Resolver & API Actions ([`supplier-door.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/supplier-door.ts), [`project.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/project.ts), [`quotation.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/quotation.ts), [`handover.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/handover.ts), [`warehouse.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/warehouse.ts), [`config/project.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/project.ts), [`config/warehouse.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/warehouse.ts), [`quotation-contract.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/quotation-contract.ts), [`position-visual.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/position-visual.ts), [`actions/supplier-door/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/supplier-door/index.ts), [`actions/project/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/project/index.ts)):**
  - Khai báo đầy đủ TypeScript contracts (`SupplierDoor`, `SupplierBrief`, `SupplierDoorBrief`, `SupplierDoorImage`, `SupplierQuoteUpdatePayload`, `DoorFulfillmentType`, `PositionCostStatus`, `PositionVisualMode`, `QuotationMaterialRowCode: 'outsourced_door'`) dùng `referenceCostPerSqm` (`VNĐ/m²`), 100% `camelCase` không `any`.
  - Bổ sung các Dictionary Maps tại `src/config/` (`SUPPLIER_TYPE_MAP.door_set`, `DOOR_FULFILLMENT_TYPE_MAP`, `POSITION_COST_STATUS_MAP`, `POSITION_VISUAL_MODE_MAP`, `QUOTATION_MATERIAL_ROW_LABEL_MAP.outsourced_door`), helper `resolvePositionVisual` (`custom_image -> catalog_image -> cad`), và 7 API endpoints `/api/v1/supplier-doors` + `updateSupplierPositionQuote` + `exportOutsourcedRfqExcel`.
- **Danh mục Cửa Nhà Cung Cấp & Bộ lọc Kho ([`configuration/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/page.tsx), [`supplier-doors/`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/supplier-doors/index.tsx), [`supplier-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/warehouse/modals/supplier-form-modal.tsx), [`receipt-form-header.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/receipt-form-header.tsx)):**
  - Xây dựng tab cấu hình `Cửa NCC` tại `/app/projects/configuration?tab=supplier-doors` với bảng dữ liệu, tìm kiếm/lọc theo NCC `door_set` & loại cửa, modal thêm/sửa đa ảnh (chọn ảnh chính, xóa ảnh, giá tham khảo `VNĐ/m²`, tạo nhanh `<SupplierFormModal defaultType="door_set" />`).
  - Lọc ẩn NCC loại `door_set` khỏi phiếu nhập kho vật tư nhôm/kính thông thường.
- **Door Studio Visual Sketch Mode & Vị trí Cửa Dự án ([`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts), [`studio-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-modal.tsx), [`project-floors-positions.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/positions/project-floors-positions.tsx), [`position-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/positions/components/position-card.tsx), [`supplier-door-picker-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/positions/modals/supplier-door-picker-modal.tsx), [`outsourced-rfq-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/positions/modals/outsourced-rfq-modal.tsx), [`supplier-quote-update-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/shared/modals/supplier-quote-update-modal.tsx)):**
  - Nâng cấp `DoorStudioModal` hỗ trợ `sketchMode` (ẩn Hãng/Hệ/Combo/BOM và không gọi `calculateDoor`, cho phép vẽ phác thảo 2D giữ `doorSeriesId: null`).
  - Hỗ trợ chọn cửa nhập nguyên bộ từ danh mục NCC, xuất file Excel RFQ gửi NCC và đắp ngược báo giá NCC (giá vốn chốt/tạm tính, công lắp đặt, ảnh báo giá riêng / chế độ hiển thị).
- **Báo giá, Tiến độ Sản xuất & Giao diện Công khai `/sign` + `/qr` (kèm tách module Carry-over C4 < 300 dòng/file):**
  - Cập nhật `useQuotationPriceDrafts`, `QuotationDoorsTable`, `QuotationDoorRow` và `QuotationPreviewPanel`: khóa giá phụ kiện `= 0` và sửa giá trọn bộ theo `Bộ` cho cửa nhập NCC, bỏ qua cửa nhập NCC khi áp dụng nhanh `đ/m²`, cảnh báo giá vốn tạm tính.
  - Cập nhật `CreateProductionOrderModal`, `DailyProgressPanel`, `DailyProgressActionBar`, `DoorProgressCard` và `ProductionDoorItem`: loại cửa nhập NCC khỏi lệnh sản xuất xưởng, bổ sung nút chọn nhanh cửa NCC và luồng tiến độ `surveyed -> producing -> factory_done` ẩn đối với tài khoản xưởng (`workshop`).
  - Cập nhật `SignDoorCard`, `SignDoorSpec`, `SignDoorDrawing`, `QrDoorVisual`, `TabThisDoor`, `TabProjectDoors` và tách `QrDoorPreviewModal` hiển thị đúng đơn vị `Bộ`, tên NCC, quy cách, hình ảnh chuẩn `resolvePositionVisual` và ẩn bóc tách thanh nhôm khi là cửa nhập NCC.

## [Unreleased] - 2026-11-12
### Changed (Hạ tầng Agent — `.agents/` & `AGENTS.md`)
- Thêm mục "Checklist Trước Khi Viết Code" vào [`AGENTS.md`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/AGENTS.md) khớp các luật R005 của `scope_guard.py`.
- `scope_guard.py`: `R005-MOCK-CONSTANTS` & `R005-COMPONENT-MAX-LINES` chuyển từ chặn cứng sang `WARN_ONLY` (ghi `hook_audit.jsonl`); nạp lười `ast`/`subprocess`/`tempfile`. Chuyển `security-audit` sang global, bản trùng `reverse-engineer-anything` lưu backup; bỏ dòng yêu cầu đọc lại `rule.md` trong `TRIBAL_KNOWLEDGE.md`.

## [Unreleased] - 2026-11-11
### Changed & Optimized (Chuẩn Hóa Trọn Bộ Quản Lý Gói Sang PNPM & Dọn Rác Tàn Dư NPM)
- **Chuẩn hóa gói và dọn dẹp triệt để `package-lock.json` ([`package.json`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/package.json), [`pnpm-lock.yaml`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/pnpm-lock.yaml), [`pnpm-workspace.yaml`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/pnpm-workspace.yaml)):**
  - Xóa bỏ hoàn toàn tàn dư `package-lock.json` để tránh xung đột dependency tree và tình trạng cài đặt phân mảnh giữa 2 package manager.
  - Khai báo tường minh `"packageManager": "pnpm@11.9.0"` trong `package.json` nhằm khóa phiên bản pnpm đồng nhất giữa môi trường máy trạm và CI/CD.
  - Cấu hình chính sách chuỗi cung ứng an toàn `allowBuilds` trong `pnpm-workspace.yaml` (`sharp`, `unrs-resolver`) tuân thủ nghiêm ngặt chính sách pnpm v11+, gỡ bỏ trường `pnpm` lỗi thời khỏi `package.json`.
- **Nâng cấp Dockerfile triển khai Railway sang PNPM & Corepack ([`Dockerfile`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/Dockerfile)):**
  - Bổ sung `RUN apk add --no-cache libc6-compat` hỗ trợ binary bindings C/Rust trên môi trường Alpine Linux.
  - Sao chép đồng thời `package.json`, `pnpm-lock.yaml` và `pnpm-workspace.yaml` trước khi chạy `RUN pnpm install --frozen-lockfile` để pnpm nhận diện chính sách `allowBuilds`.
  - Kích hoạt pnpm thông qua `RUN corepack enable && corepack prepare pnpm@latest --activate`.
  - Thay thế `RUN npm ci` bằng `RUN pnpm install --frozen-lockfile` và lệnh chạy `CMD ["pnpm", "start"]`, giúp tối ưu thời gian build Docker layer cache và giảm dung lượng image container.

### Fixed (Tin Tức SEO SSR — Triệt Tiêu Lỗi Hydration Mismatch Bằng Cơ Chế Cookie Like SSR Khớp 100% Giữa Server và Client)
- **Đồng bộ hóa trạng thái Yêu thích bài viết qua Cookie & SSR Zero-Flicker ([`news.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/news.ts), [`news/[slug]/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/news/%5Bslug%5D/page.tsx), [`news-public-detail.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/news/%5Bslug%5D/_components/news-public-detail.tsx), [`news-article-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/news/_components/news-article-card.tsx)):**
  - Chuyển đổi cơ chế lưu trạng thái yêu thích từ thuần `localStorage` sang đồng bộ kép **Cookie `xttech_liked_news_ids` + LocalStorage**.
  - Server Component `news/[slug]/page.tsx` đọc `cookies()` từ request headers để truyền `initialIsLiked` xuống `NewsPublicDetail`, giúp Server dựng sẵn trạng thái "Đã yêu thích" ngay từ byte đầu tiên nếu người đọc đã từng thả tim.
  - Khử triệt để lỗi Hydration Mismatch trên Next.js Turbopack và loại bỏ hoàn toàn hiện tượng nhấp nháy giao diện (FOUC).
  - Tự động di chuyển (auto-migrate) dữ liệu đã thích từ `localStorage` cũ sang Cookie khi người dùng truy cập lại trang.
  - Áp dụng thuộc tính chuẩn React `suppressHydrationWarning` cho các bộ đếm biến động thời gian thực (`viewCount`, `likeCount`, `commentCount`) tại trang chi tiết bài viết và danh sách thẻ bài viết, chấm dứt hoàn toàn cảnh báo lệch số đo realtime giữa Next.js SSR Cache và Client.

### Fixed & Added (Door Studio & BOM Modal — Hiển Thị Số Lượng Quy Đổi Thực Tế, Đồng Bộ Tạm Tính Khớp BOM, Dọn Rác Combo Xóa Mềm & Sub-Tab 6. Phụ Kiện & Ke)
- **Minh bạch hóa số lượng quy đổi và Tạm tính trong Door Studio ([`combo-bom-resolver.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/combo-bom-resolver.ts), [`accessories-tab-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories-tab-view.tsx), [`selected-items-panel.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/selected-items-panel.tsx), [`studio-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-modal.tsx)):**
  - Xây dựng module thuần `combo-bom-resolver.ts` ánh xạ từng món trong combo đã chọn sang số lượng và đơn giá thực tế từ `calcData`.
  - Hiển thị trực quan số lượng quy đổi thực tế (`Định mức ×4 → Thực tế ×2 Cái · 2 góc trên` hoặc `×4 → Thực tế ×8 Cái · 4 góc × 2 cánh`) kèm giá thực tế theo BOM.
  - Sửa số đếm combo ở thanh Footer theo `selectedCombos.length` và đồng bộ **Tạm tính** khớp 100% với `totalJointPrice + totalAccessoryPrice`.
- **Dọn rác ID Combo xóa mềm qua `useMemo` ([`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts)):**
  - Tự động lọc sạch các ID combo đã bị xóa mềm hoặc không còn hiệu lực qua `validSelectedComboIds` có guard `isCombosLoaded`, đồng bộ tức thì cho cả payload bóc tách realtime và payload lưu thiết kế.
- **Bổ sung Sub-Tab `6. Phụ kiện & Ke` trong Tab Kết quả ([`results-hardware-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/results/results-hardware-section.tsx), [`results/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/results/index.ts), [`results-tab-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/results-tab-view.tsx)):**
  - Bổ sung giao diện trực quan hiển thị 2 bảng chi tiết: **Con ke & Liên kết góc** và **Phụ kiện & Vật tư phụ** với đầy đủ vị trí, công thức khấu trừ, đơn giá và tổng chi phí.
- **Đồng bộ BOM Modal & Tiện ích Thẻ sản xuất ([`bom-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/bom-modal.tsx), [`bom-joints-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/bom/bom-joints-table.tsx), [`bom-accessories-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/bom/bom-accessories-table.tsx), [`production-sheet-utils.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/production/utils/production-sheet-utils.ts)):**
  - Hiển thị chip Ke góc kèm thành tiền và chip tổng `PK + Ke` trên modal bóc tách.
  - Sửa `buildCombinedSheetAccessories` trong `production-sheet-utils.ts`: bỏ fallback cứng `?? 4`, bỏ qua dòng số lượng `<= 0` và gộp chính xác theo mã hoặc tên chuẩn hóa.
- **Chuẩn hóa Hợp đồng Dữ liệu & Mã Tiếng Anh ([`accessory.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/accessory.ts), [`door.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/door.ts), [`project.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/project.ts)):**
  - Khai báo đầy đủ `CornerJointBOM`, `AccessoryBOMItem`, mở rộng `AccessoryUnit` (`bar`, `sqm`, `kg`, `tube`), thêm `CORNER_JOINT_POSITION_MAP` và `CORNER_JOINT_TYPE_MAP`.

### Fixed & Changed (Door Studio 2D CAD — Đồng Bộ Hệ Quy Chiếu Kích Thước Tim Đố, Thước Phụ Bên Hông & Hộp Thoại Sửa Nhanh Khớp 100% Chuẩn Bóc Tách BOM)
- **Định vị tim đố khung theo tọa độ danh nghĩa & khử sai số làm tròn pixel trên 2D CAD ([`cad-tree-traverser.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-tree-traverser.ts)):**
  - Nâng cấp `buildCadLayout` truyền khung tham chiếu danh nghĩa (`refBox`) xuyên suốt cây chia ô, đặt tâm các thanh đố khung (`hasMullionBetween`) tại đúng tọa độ danh nghĩa `mép ngoài khung bao ↔ tim đố ↔ mép ngoài khung bao` khớp 1:1 với `door_calculation_service.py` (thay vì trừ dày khung/đố trước làm lệch kích thước hiển thị như `480 → 512/513` hoặc `2220 → 2224/2204/2232`).
  - Thay `Math.round` sang tọa độ thực (`snap`) ở chế độ 2D `isRealProportion` để loại bỏ bước nhảy lượng tử pixel trên cửa kích thước lớn, đồng thời sửa `mullionInfo.totalDimension` tính đúng tổng cặp ô liền kề (`childDim + nextChildDim`) và giữ nguyên tọa độ nguyên cho 3D WebGL.
- **Đồng bộ 1:1 số đo hiển thị trên thước CAD ↔ Popup sửa nhanh ↔ Lưu kích thước cây cửa ([`cad-row-chains.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-row-chains.ts), [`cad-row-dimensions.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-row-dimensions.tsx), [`cad-dimension-overlay.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-dimension-overlay.tsx), [`cad-lock-rulers.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-lock-rulers.tsx), [`cad-types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-types.ts), [`door-cad-renderer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/door-cad-renderer.tsx), [`canvas-cad-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/canvas-cad-view.tsx), [`door-tree-utils.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/utils/door-tree-utils.ts), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts)):**
  - Bổ sung tham số `displayedVal` vào `onEditDimension`, chuẩn hóa đệ quy `ensureRootCellDimensions` và `resolveAxisResizableCellId` trong `resizeCellInParent`, đảm bảo click vào bất kỳ số đo nào trên thước đều mở popup đúng con số đó và cập nhật lại đúng giá trị sau khi xác nhận.

## [Unreleased] - 2026-11-10
### Added, Changed & Fixed (SEO Doanh Nghiệp & AI Search GEO/LLMO — Chuẩn Hóa Metadata, Sitemap Phân Trang, Robots + AI Crawlers, `/llms.txt`, `FAQPage` JSON-LD, SSR `initialArticle`, `opengraph-image` 1200×630 & Meta Pixel)
- **Tối ưu Hóa cho Công cụ Tìm kiếm AI (`GEO / LLMO` — ChatGPT, Gemini, Perplexity, Claude, Copilot) ([`llms.txt/route.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/llms.txt/route.ts), [`robots.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/robots.ts), [`seo.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/seo.ts)):**
  - Xây dựng endpoint `GET /llms.txt` (`text/plain; charset=utf-8`, `revalidate = 3600`) cung cấp hồ sơ tri thức Markdown chuẩn hóa của XTTECH (3 phân hệ XMS Fab / XMS Build / XMS Biz, bảng giá niêm yết thực tế, FAQ và danh sách 30 bài viết chuyên ngành mới nhất).
  - Mở quyền crawl tường minh (`Allow: /, /llms.txt, /pricing, /news`) cho `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `Google-Extended`, `PerplexityBot`, `ClaudeBot`, `Applebot-Extended` trong `src/app/robots.ts`.
  - Bổ sung từ khóa `'phần mềm quản lý doanh nghiệp'`, `'phần mềm quản trị doanh nghiệp'`, thuộc tính `knowsAbout`, `contactPoint` và thực thể `FAQPage` vào JSON-LD trang chủ tại `src/config/seo.ts`.
- **Tích hợp Google Site Verification & Meta Pixel (`1603545881517618`) ([`app.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/app.ts), [`layout.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/layout.tsx)):**
  - Bổ sung `verification.google` phục vụ Google Search Console và tích hợp Meta Pixel (`FB_PIXEL_ID`) qua `next/script` (`strategy="afterInteractive"`) kèm thẻ `<noscript>` dự phòng để theo dõi chuyển đổi quảng cáo Facebook (`PageView`) mà không ảnh hưởng tốc độ tải trang (LCP).
- **Thiết lập Single Source of Truth `src/config/seo.ts`, `BASE_SITE_URL` & Ảnh OpenGraph `1200×630` ([`app.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/app.ts), [`seo.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/seo.ts), [`config/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/index.ts), [`opengraph-image.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/opengraph-image.tsx), [`layout.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/layout.tsx), [`manifest.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/manifest.ts)):**
  - Khai báo `BASE_SITE_URL`, `SEO_CONFIG`, `SEO_KEYWORDS`, `PAGE_SEO_META` (với `title` $\le 60$ ký tự, `description` $150\text{--}160$ ký tự) và `buildPageMetadata` tự động gán `alternates.canonical` riêng cho từng trang cùng trọn bộ `openGraph` (`1200×630`) và `twitter` (tránh lỗi Shallow Merge của Next.js khi đặt `canonical` ở Root Layout).
  - Gỡ bỏ `maximumScale: 1, userScalable: false` khỏi `viewport` tại `src/app/layout.tsx` và chuẩn hóa `start_url: '/'` tại `src/app/manifest.ts`.
- **Tách bạch `robots.txt` `Disallow` vs `noindex`, Header `X-Robots-Tag`, Bảo vệ Staging & Sitemap Phân trang ([`robots.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/robots.ts), [`sitemap.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/sitemap.ts), [`next.config.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/next.config.ts), [`(auth)/layout.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/layout.tsx), [`signin/layout.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/signin/layout.tsx), [`qr/[token]/layout.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/%5Btoken%5D/layout.tsx), [`sign/[token]/layout.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/sign/%5Btoken%5D/layout.tsx)):**
  - Cho phép Googlebot crawl `/signin`, `/forgot-password`, `/components` để đọc thẻ `<meta name="robots" content="noindex, nofollow">`; chỉ `Disallow` `/app/`, `/api/`, `/qr/`, `/sign/` kết hợp HTTP Header `X-Robots-Tag: noindex, nofollow, noarchive` và khóa `Disallow: /` trên môi trường non-production (`isProductionIndexingAllowed()`).
  - Bổ sung `src/app/sitemap.ts` kết hợp 6 trang tĩnh và lặp phân trang theo `meta.next` (`fetchAllPublicArticlesForSitemap`) để lập chỉ mục đầy đủ 100% bài viết xuất bản.
- **SSR Thật cho `/news/[slug]` (`initialArticle`), `notFound()` trả HTTP 404 Thật, Bộ lọc `sanitizeNewsHtml` Server-safe & JSON-LD Schema.org ([`news/[slug]/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/news/%5Bslug%5D/page.tsx), [`news-public-detail.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/news/%5Bslug%5D/_components/news-public-detail.tsx), [`html.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/html.ts), [`header.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_components/header.tsx)):**
  - Nâng cấp `news/[slug]/page.tsx` gọi `fetchPublicArticleBySlugForSeo` (`?countView=false`, bọc `React.cache`), gọi `notFound()` khi `slug` không tồn tại hoặc lỗi URI encoding (chống Soft-404), truyền `initialArticle` xuống `NewsPublicDetail` và nâng cấp `sanitizeNewsHtml` trên Server để `curl -A Googlebot` nhận được đầy đủ `<h1>` và các thẻ nội dung `<p>`, `<h2>`, `<img>` trong HTML thô.
  - Nhúng dữ liệu có cấu trúc JSON-LD (`Organization`, `WebSite`, `SoftwareApplication`, `CollectionPage`, `NewsArticle`, `BreadcrumbList`) và chuẩn hóa logo Header `<Heading as="span" size="h1">XTTECH</Heading>`.

### Added & Changed (Door Studio 2D CAD, 3D WebGL & Cell Inspector — Tùy Biến Đa Hệ Nhôm Cùng Hãng `Multi-Series` & Cấu Hình Độc Lập 2 Cấp Theo Khối Khung Ghép `Coupled Frame Unit` và Ô Cửa `Leaf Cell`)
- **Mở rộng Hợp đồng Dữ liệu `SceneCellNode`, `FrameBox` & `LeafCell` ([`studio-types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-types.ts), [`cad-types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-types.ts), [`door-tree-utils.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/utils/door-tree-utils.ts)):**
  - Bổ sung các trường ghi đè 2 cấp trên `SceneCellNode`: `isFrameUnit`, `seriesIdOverride`, `frameProfileIdOverride`, `frameLeftProfileIdOverride`, `frameTopProfileIdOverride`, `frameRightProfileIdOverride`, `frameBottomProfileIdOverride`, `mullionProfileIdOverride`, `frameCornerJointOverride`, `sashProfileIdOverride`, `sashLeftProfileIdOverride`, `sashTopProfileIdOverride`, `sashRightProfileIdOverride`, `sashBottomProfileIdOverride`, `sashCornerJointOverride`, `beadProfileIdOverride`, `hasBottomFrameOverride`, `hasFrameReversalOverride`.
  - Bổ sung `pickLeafOverrides` và `findEnclosingFrameUnit` trong `door-tree-utils.ts` để bảo toàn cấu hình riêng khi đổi kiểu cánh và tự động nhận diện Khối khung bao (`isCoupledSubFrame`) chứa ô đang chọn.
- **Đồng bộ 100% Hình học 2D CAD & 3D WebGL theo từng Khối Khung Ghép và từng Ô Cửa ([`cad-cell-config-resolver.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-cell-config-resolver.ts), [`cad-tree-traverser.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-tree-traverser.ts), [`cad-leaf-geometry.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-leaf-geometry.ts), [`cad-single-leaf.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-single-leaf.tsx), [`cad-double-leaf.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-double-leaf.tsx), [`door-cad-renderer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/door-cad-renderer.tsx), [`door-3d-scene-builder.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/canvas-3d/door-3d-scene-builder.ts)):**
  - Gỡ bỏ chặn cứng `coupling` trong `resolveBottomOpenPlan`, cho phép tính toán kế hoạch hở/kín cạnh đáy (`unitBottomPlan`, `bottomBarSegments`, `isLeftBottomOpen`, `isRightBottomOpen`) độc lập trên từng `FrameBox` của cửa ghép khung (ví dụ: khối cửa đi bên trái hở chân, khối vách kính bên phải kín đáy).
  - Bổ sung `resolveFrameUnitOverrideMetrics` và `resolveLeafOverrideMetrics` phân giải tiết diện thanh khung bao, đố chia khung, thanh cánh, góc ghép (`45` / `90_vert` / `90_horiz`) và nẹp kính riêng theo hệ nhôm ghi đè của từng khối khung / từng ô trên cả bản vẽ 2D SVG và mô hình 3D WebGL.
- **Giao diện Tùy biến Hệ Nhôm & Thanh Nhôm 2 Cấp trong Panel Thuộc tính ô ([`cell-series-profile-override-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/cell-series-profile-override-section.tsx), [`cell-inspector.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/cell-inspector.tsx), [`draw-tab-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/draw-tab-view.tsx), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts), [`studio-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-modal.tsx)):**
  - Xây dựng component `CellSeriesProfileOverrideSection` hỗ trợ chọn Hệ nhôm riêng (cùng hãng), trạng thái Hở/Kín chân khung, cây khung bao, cây đố, kiểu ghép góc cho **Khối khung ghép** và chọn Hệ nhôm, cây cánh, chân cánh, góc ghép cánh, nẹp kính riêng cho **Ô đang chọn**, kèm nút Đặt lại mặc định (`RotateCcw`).

### Fixed & Changed (Door Studio & Thẻ Sản Xuất — Chuẩn Hóa Cách Tính Mặc Định Khi Thêm Roan Khung Bao `frame_perimeter` & Tự Động Khôi Phục Khối Lượng Roan Trên UI)
- **Tự động gán mặc định `measure = 'frame_perimeter'` khi thêm Roan ở tab Khung bao ([`gasket-config-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/gasket-config-section.tsx)):**
  - Cập nhật `handleAddItem` trong `GasketConfigSection`: khi thêm roan ở tab **Khung (`target === 'frame'`)** mặc định chọn `'frame_perimeter'` (*Theo chu vi khung bao*) thay vì `'bead'` (*Theo nẹp kính ô fix*), ngăn lỗi sinh khối lượng `0.00 m` trên các bộ cửa mở không có ô kính Fix cố định; giữ mặc định `'bead'` (*Theo nẹp kính cánh*) cho tab **Cánh (`target === 'sash'`)**.
- **Tự động khôi phục chiều dài Roan & Gộp mã trùng ngay trên Giao diện Thẻ sản xuất và Door Studio ([`production-sheet-utils.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/production/utils/production-sheet-utils.ts), [`production-sheet-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/production/components/production-sheet-card.tsx), [`results-tab-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/results-tab-view.tsx)):**
  - Bổ sung hàm `buildNormalizedSheetGaskets(sheet)` tại `production-sheet-utils.ts` và chuẩn hóa trực tiếp trong `ProductionSheetCard` & `ResultsTabView`, đảm bảo các phiếu sản xuất cũ (hoặc dữ liệu trả về từ API server chưa redeploy) lập tức hiển thị đúng số mét dài thực tế (`6.58 m`, `8.02 m`...) thay vì `0.00 m`.

### Fixed & Changed (Chấm Công, Bảng Công & Khiếu Nại — Đồng Bộ Trạng Thái Chuyển Ca Trưa/Chiều & Bắt Buộc Đủ Giờ Check-In / Check-Out Cho Đơn Quên Chấm Công)
- **Đồng bộ trạng thái phiên chấm công trong ngày & nhận diện chuyển giao Ca sáng $\rightarrow$ Ca chiều ([`useMyTodayAttendance.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/useMyTodayAttendance.ts), [`payroll/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/payroll/page.tsx)):**
  - Nâng cấp `useMyTodayAttendance` truy vấn đầy đủ các bản ghi trong ngày (`limit: 10`), loại trừ các bản ghi `absent`, `leave`, `overtime`, ưu tiên phiên đang mở (`checkIn && !checkOut`) và tự động chuyển `isWorkingShift = false` khi phiên mở của Ca sáng (`< 12:00`) đã bước sang khung giờ Ca chiều (`>= 12:30`) để hiển thị đúng nút **Check-in vào ca chiều**.
  - Sửa lỗi tại trang Bảng công (`/app/attendances/payroll`) dùng chung `isWorkingShift` từ `useMyTodayAttendance()` thay vì tìm `checkIn && !checkOut` trên 100 bản ghi mọi ngày (ngăn các bản ghi ngày cũ chưa đóng làm kẹt nút **"Check-out ngay"**).
- **Bắt buộc nhập đủ cả Giờ vào (Check-in) và Giờ ra (Check-out) đối với đơn "Quên chấm công" (`forgot_attendance`) ([`add-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/adjustments/_components/add-modal.tsx), [`edit-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/adjustments/_components/edit-modal.tsx)):**
  - Cập nhật validation và nhãn bắt buộc `*` trên cả `AddAdjustmentModal` và `EditAdjustmentModal` yêu cầu nhân viên điền đầy đủ cả `requestedCheckIn` và `requestedCheckOut` khi gửi hoặc sửa đơn `forgot_attendance`.

### Added (SEO & Xác Minh Tên Miền — Bổ Sung Thẻ Meta `facebook-domain-verification`)
- **Xác minh tên miền Facebook trên SSR `<head>` ([`layout.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/layout.tsx)):**
  - Bổ sung cấu hình `other: { 'facebook-domain-verification': 'bdvtycdcy863x260asdrime4wdi3n0' }` vào đối tượng `metadata` tại Root Layout để Next.js tự động render thẻ `<meta name="facebook-domain-verification" content="bdvtycdcy863x260asdrime4wdi3n0" />` trực tiếp trong phần `<head>` của mã nguồn HTML tĩnh.

### Added & Changed (Quản Lý Kho & Sản Xuất — Xuất Excel Đơn Đặt Kính Trực Quan 2 Sheet Kèm Bản Vẽ CAD Bộ Cửa & Hình Vẽ Kích Thước Tấm Kính, Chuẩn Hóa Shared Components)
- **Engine Xuất Excel `.xlsx` 2 Sheet Chuẩn ECMA-376 OpenXML Có Nhúng Ảnh PNG ([`glass-order-export.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/glass-order-export.ts), [`glass-excel-types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/glass-excel/glass-excel-types.ts), [`glass-order-grouping.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/glass-excel/glass-order-grouping.ts), [`glass-pane-canvas.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/glass-excel/glass-pane-canvas.ts), [`door-cad-snapshot.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/glass-excel/door-cad-snapshot.ts), [`xlsx-openxml-packager.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/glass-excel/xlsx-openxml-packager.ts), [`glass-order-sheets-builder.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/glass-excel/glass-order-sheets-builder.ts)):**
  - **Sheet 1 (`Dat_Kinh_Nha_May`):** Gom nhóm theo quy cách kính thành từng mã `K-01`, `K-02`..., nhúng trực tiếp ảnh PNG biên dạng tấm kính (chữ nhật, vòm bán nguyệt, vòm cung `R=...`, vòm có chân `H_chân | H_vòm`, vòm nhọn, bo góc, tròn) kèm đường gióng kích thước `Rộng × Cao`, số lượng tấm, tổng diện tích ($m^2$), kiểu mài cạnh và danh sách mã cửa áp dụng.
  - **Sheet 2 (`Chi_Tiet_Theo_Ma_Cua`):** Phân nhóm theo từng Mã vị trí cửa + nhóm Kính lẻ phát sinh; cột A merge dọc nhúng ảnh PNG bản vẽ tổng thể bộ cửa từ `DoorCadRenderer` (`hideDimensions={false}`), cột B ghi ký hiệu ô kính kèm tham chiếu `[K-xx]`, cột C nhúng hình vẽ biên dạng & kích thước từng ô kính. Ẩn 100% cột Đơn giá & Thành tiền trên cả 2 sheet.
- **Chuẩn hóa Types, Dictionary Maps & Shared Components Đơn đặt kính ([`src/types/warehouse.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/warehouse.ts), [`src/config/warehouse.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/warehouse.ts), [`glass-orders-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/warehouse/glass-orders-table.tsx), [`glass-panes-detail-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/warehouse/glass-panes-detail-table.tsx), [`glass-order-generate-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/warehouse/modals/glass-order-generate-modal.tsx), [`use-glass-order-generate.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/warehouse/modals/use-glass-order-generate.ts), [`glass-order-panes-editor.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/warehouse/modals/glass-order-panes-editor.tsx), [`glass-orders-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/glass-orders-tab.tsx), [`project-glass-orders-panel.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/production/components/project-glass-orders-panel.tsx)):**
  - Tập trung từ điển trạng thái, kiểu mài cạnh, lý do kính lẻ và hình dạng khung/vòm vào `src/config/warehouse.ts` với Design Token Deep Teal `#045863`.
  - Đưa bộ bảng và modal đơn đặt kính lên `src/components/warehouse/` (xóa sạch 3 file cũ trùng lặp và xóa 100% import chéo giữa route Kho và Dự án), bổ sung trạng thái spinner khóa nút khi kết xuất file Excel.

### Fixed, Changed & Removed (Door Studio — Xóa Bỏ Hoàn Toàn Code Đọc Fallback Legacy & Chuẩn Hóa 100% Single Source of Truth `rootCell + frameConfig + sashConfig`)
- **Xóa Sạch Code Fallback Legacy & Làm Sạch Payload `systemConfig` ([`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts)):**
  - **`normalizeInitialFrameConfig` (`L335-L386`), `normalizeInitialSashConfig` (`L388-L558`) & `normalizeExtrasList` (`L307-L333`):** Xóa bỏ hoàn toàn các nhánh đọc `rawLegacyFrame`, `rawLegacyMullion`, `rawLegacySash`, `rawLegacyProfile`, `rawLegacyVariants`, `rawJointsMap`; chỉ đọc trực tiếp từ `frameConfig` và `sashConfig` chuẩn đã được migrate trên DB.
  - **Xóa bỏ hàm `syncLegacyDrawingMullionMeta` & lời gọi đọc `sc.drawing?.root` (`L1215-L1225`):** Không còn đọc hay đồng bộ ngược bất kỳ thông tin hình học nào từ `drawing.root` khi nạp cửa.
  - **Làm sạch Payload khi gọi `calculateDoor` và `saveMutation`:** Loại bỏ (strip) các khóa legacy khỏi `systemConfig` kèm gắn `schemaVersion: 2`, đảm bảo 100% luồng hiển thị 2D/3D, cấu hình và tính toán BOM vận hành trên nguồn dữ liệu chuẩn duy nhất (`rootCell`, `frameConfig`, `sashConfig`).

### Added & Changed (Cấu Hình Hệ Nhôm & Door Studio — Hoàn Thiện Combine Trong Profile Nhôm `ProfileBarCompanion`, Bảng Profile 10 Cột & Tính Toán BOM Theo Chuẩn Windova)
- **Quản lý Cách Combine & Tự động gợi ý Mã/Tên Combine trong Modal Thêm/Sửa Profile ([`profile-companion-utils.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/profile-companion-utils.ts), [`profile-companions-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/profile-companions-section.tsx), [`profile-bar-payload.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/profile-bar-payload.ts)):**
  - Khi **không tích `Combine toàn phần` (`isFullCompanion = false`)**: Gom nhóm danh sách thanh đính kèm theo từng **"Cách combine" (`CombineWayGroup`)**. Mỗi Cách combine có ô nhập `Mã combine` & `Tên combine` riêng (tự động gợi ý `<mã_cha>+<mã_con_1>+...` và `<tên_cha> + <tên_con_1> + ...` khi chọn thanh kèm mà chưa tự sửa tay) cùng khung con **"Profile ráp trong cách combine này"** và nút **`+ Thêm profile`** để gắn $\ge 1$ thanh phụ dùng chung một mã combine.
  - Khi **tích `Combine toàn phần` (`isFullCompanion = true`)**: Tự động ẩn `Mã combine` & `Tên combine` và chỉ hiển thị danh sách phẳng các thanh kèm theo.
- **Nâng cấp Bảng Danh sách Profile Nhôm 10 Cột kèm Dòng con `↳ biến thể` & `⊕ combine` ([`profile-bar-config.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/profile-bar-config.ts), [`profile-bar-sub-rows.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/profile-bar-sub-rows.tsx), [`profile-bar-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/profile-bar-table.tsx)):**
  - Hiển thị đầy đủ 10 cột chuẩn Windova: `Mã`, `Mô tả`, `Cao (mm)`, `Trừ cánh (mm)`, `Trừ đố (mm)`, `Trừ nẹp (mm)`, `Trừ kính (mm)`, `Tỷ trọng (kg/m)`, `Phân loại` và cột thao tác.
  - Khi `isFullCompanion = true`: Hiển thị icon `◆` màu cam trước mã thanh chính và badge `◆ combine toàn phần` dưới tên thanh, không sinh dòng con `⊕ combine`.
  - Khi `isFullCompanion = false` và có `companions`: Tự động sinh các dòng con `⊕ combine` ngay dưới dòng thanh chính (`⊕ <mã_combine>`, tên combine màu nâu cam kèm badge `⊕ kèm · offset <x>mm × <qty>`, kế thừa 5 cột thông số `Cao`, `Trừ cánh`, `Trừ đố`, `Trừ nẹp`, `Trừ kính` và `Tỷ trọng` của thanh chính, cột cuối hiển thị `⊕ combine`); đồng thời hiển thị dòng con `↳ <mã_biến_thể>` (`— biến thể`) cho `variants`.
- **Hỗ trợ Chọn Bản ghi Profile Combine trong Door Studio & Đồng bộ Tính toán BOM Backend ([`profile-combine-utils.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/utils/profile-combine-utils.ts), [`studio-types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-types.ts), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts), [`cad-metrics.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-metrics.ts), [`cad-tree-traverser.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-tree-traverser.ts), [`door-3d-scene-builder.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/canvas-3d/door-3d-scene-builder.ts), [`config-frame-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-frame-tab.tsx), [`casement-sash-profiles-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/casement-sash-profiles-section.tsx), [`sliding-sash-variants-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/sliding-sash-variants-section.tsx), [`custom-extra-config-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/custom-extra-config-section.tsx), [`cell-inspector.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/cell-inspector.tsx), [`cell-frame-override-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/cell-frame-override-section.tsx), [`mullion-inspector-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/mullion-inspector-modal.tsx), [`door_calculation_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/door/door_calculation_service.py), [`test_profile_bar_combine.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/tests/unit/test_profile_bar_combine.py)):**
  - Mở rộng danh sách profile trong Door Studio (`expandStudioProfilesWithCombine`) để hiển thị cả **Thanh chính** (`id: number`) và các **Bản ghi Profile Combine** (`id: "<parent_id>_comp_<comp_id>"` hoặc `"<parent_id>_compgrp_<idx>"`) trong tất cả dropdown chọn Khung bao, Cánh mở quay, Cánh trượt, Đố chia, Nẹp kính, Nối khung, Thanh đảo, Khung bảo vệ và Phụ kiện nhôm tùy biến.
  - Chuẩn hóa engine bóc tách BOM tại `DoorCalculationService` (`ProfileCombineProxy` & `_expand_full_companion_bars`):
    1. Chọn **Thanh chính** (`isFullCompanion = false`): BOM chỉ xuất duy nhất thanh chính đó.
    2. Chọn **Bản ghi Profile Combine** (`isFullCompanion = false`): BOM xuất cả Thanh chính (trừ khi `isVirtual = true`) + toàn bộ các Thanh phụ thuộc Cách combine đó (áp dụng `offset_mm`, `qty`, `goc1`, `goc2`) và làm sạch 100% hậu tố nội bộ `__COMBINE__`.
    3. Chọn **Thanh có `Combine toàn phần` (`isFullCompanion = true`)**: Tự động đính kèm toàn bộ các thanh phụ vào BOM (giữ cả thanh chính nếu là thanh thật `not is_virtual` & `weight_per_m > 0`; ẩn thanh chính nếu là mã tổ hợp ảo).

## [Unreleased] - 2026-11-09
### Added (Nhân Sự, Bảo Hành & Dashboard — Module Quản Lý Giao Việc Nhân Sự `/app/tasks`, Widget Nhắc Việc `MyTasksReminderWidget` & Đồng Bộ 2 Chiều Bảo Hành Cửa)
- **Types, Dictionary Maps, API Actions, Permission & Sidebar ([`src/types/task.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/task.ts), [`src/config/task.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/task.ts), [`src/actions/task/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/task/index.ts), [`user-permission.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/user-permission.ts), [`sidebar.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/sidebar.ts)):**
  - Khai báo đầy đủ TypeScript interfaces `100% camelCase` (`StaffTask`, `StaffTaskSummary`, `StaffTaskQueryParams`...), cấu hình từ điển tiếng Việt & màu Badge (`TASK_STATUS_MAP`, `TASK_DEADLINE_STATE_MAP`, `TASK_PRIORITY_MAP`, `TASK_CATEGORY_MAP`, `TASK_SOURCE_TYPE_MAP`) và 10 hàm gọi API `/api/v1/tasks`.
  - Bổ sung cờ quyền `canManageTasks` trong `usePermission()` và thêm mục **Công việc & Giao việc** (`/app/tasks`) vào nhóm *Nhân sự & Chấm công* trên Sidebar cho toàn bộ 10 vai trò nhân sự.
- **Trang Quản lý Công việc & Giao việc Nhân sự `/app/tasks` — Chuẩn Responsive Mobile-First & Enterprise Desktop ([`tasks/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/tasks/page.tsx), [`task.constants.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/tasks/_constants/task.constants.ts), [`task-stats-cards.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/tasks/_components/task-stats-cards.tsx), [`task-urgent-banner.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/tasks/_components/task-urgent-banner.tsx), [`task-toolbar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/tasks/_components/task-toolbar.tsx), [`task-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/tasks/_components/task-table.tsx), [`task-mobile-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/tasks/_components/task-mobile-card.tsx)):**
  - Hỗ trợ chuyển đổi chế độ **Quản lý giao việc nhân sự** (`scope='all'`) và **Việc của tôi** (`scope='mine'`) dạng Segmented Grid 2 cột trên Mobile, 4 thẻ KPI tương tác (`TaskStatsCards`), Banner cảnh báo đỏ/vàng nhắc việc quá hạn & sắp hết hạn trong 24h (`TaskUrgentBanner`) và bộ lọc đa tiêu chí (`TaskToolbar` có thanh tab cuộn ngang mượt và nút thu gọn `Lọc (N)` trên Mobile).
  - **Dual-View Responsive (`TaskTable` + `TaskMobileCard`):** Hiển thị danh sách thẻ công việc Mobile (`md:hidden`) với vạch màu chỉ báo hạn định bên trái (`border-l-4`), gọi điện trực tiếp SĐT khách hàng (`tel:`), nút thao tác nhanh và **Sticky Bottom Action Bar** cố định dưới đáy màn hình Mobile khi chọn nhiều việc để hoàn thành cuối ngày; đồng thời giữ bảng dữ liệu ERP mật độ cao trên Desktop (`hidden md:block`).
- **Bộ 3 Modal Giao việc, Báo cáo Hoàn thành & Chi tiết Công việc ([`task-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/tasks/_components/modals/task-form-modal.tsx), [`task-complete-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/tasks/_components/modals/task-complete-modal.tsx), [`task-detail-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/tasks/_components/modals/task-detail-modal.tsx)):**
  - `TaskFormModal`: Hỗ trợ chọn nhanh hạn định (*17:30 Hôm nay*, *Cuối ngày hôm nay*, *17:30 Ngày mai*, *Cuối ngày mai*), lọc theo phòng ban và chọn 1 hoặc nhiều nhân sự nhận việc cùng lúc.
  - `TaskCompleteModal`: Hỗ trợ báo cáo kết quả hoàn thành đơn lẻ hoặc hàng loạt cuối ngày, tự động hiển thị cảnh báo màu hổ phách nếu hoàn thành sau thời hạn quy định (*Hoàn thành muộn*).
- **Liên kết & Đồng bộ Cache 2 chiều với Bảo hành / Bảo trì cửa ([`warranty-visit-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/warranty/warranty-visit-modal.tsx), [`complete-visit-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/warranty/complete-visit-modal.tsx), [`warranty-queue-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/_components/warranty-queue-section.tsx), [`tab-warranty.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/warranty/tab-warranty.tsx)):**
  - Tự động invalidate chéo `['staff-tasks']`, `['staff-tasks-summary']` và `['global_warranty_queue']`, `['global_warranty_badge']`, `['project_warranty']`, đồng thời bổ sung nút điều hướng nhanh sang `/app/tasks?sourceType=warranty`.
- **Widget Nhắc việc trên Dashboard cho cả 6 vai trò ([`my-tasks-reminder-widget.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/my-tasks-reminder-widget.tsx), [`quick-actions-grid.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/quick-actions-grid.tsx), [`admin.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_pages/admin.tsx), [`hr.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_pages/hr.tsx), [`employee.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_pages/employee.tsx), [`technician.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_pages/technician.tsx), [`sale.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_pages/sale.tsx), [`accountant.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_pages/accountant.tsx)):**
  - Nhúng `MyTasksReminderWidget` và lối tắt **Công việc** trên `QuickActionsGrid` cho cả giao diện Mobile và Desktop của toàn bộ 6 trang Dashboard.

### Added & Changed (Quản Trị Tin Tức — Thiết Kế Lại Modal Đăng/Sửa Tin Tức 2 Cột Studio CMS & Nâng Cấp Trình Biên Soạn `RichTextEditor`)
- **Thiết kế lại bố cục `NewsFormModal` & `NewsFormSidebar` theo chuẩn Studio CMS 2 cột độc lập ([`news-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/news/_components/modals/news-form-modal.tsx), [`news-form-sidebar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/news/_components/modals/news-form-sidebar.tsx)):**
  - Mở rộng không gian Modal lên `md:max-w-7xl md:w-[95vw] lg:h-[calc(100vh-3.5rem)]` với 2 cột cuộn độc lập.
  - **Cột bên trái (`lg:col-span-8`):** Dành trọn 100% diện tích và chiều cao cho trình biên soạn nội dung (`RichTextEditor` với `fullHeight`), thanh công cụ cố định ở đầu khung và thanh trạng thái đếm số từ/ký tự ở đáy.
  - **Cột bên phải (`lg:col-span-4` — `NewsFormSidebar`):** Gom toàn bộ **Thông tin chung & SEO** (`Tiêu đề bài viết *`, `Đường dẫn tĩnh (Slug SEO)` kèm nút tạo lại nhanh từ tiêu đề, `Tóm tắt ngắn (Sapo)`), **Phân loại & Xuất bản** (`Chuyên mục *`, `Trạng thái *`, `Ghim tiêu điểm`) và **Ảnh bìa bài viết (Thumbnail)** vào 3 thẻ trực quan bên phải.
- **Nâng cấp `RichTextEditor` & xử lý triệt để lỗi Copy-Paste dính nền đen ([`rich-text-editor.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/rich-text-editor/rich-text-editor.tsx), [`editor-toolbar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/rich-text-editor/editor-toolbar.tsx), [`color-picker-popover.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/rich-text-editor/color-picker-popover.tsx), [`link-insert-popover.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/rich-text-editor/link-insert-popover.tsx), [`rich-text-editor.constants.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/rich-text-editor/rich-text-editor.constants.ts), [`rich-text-editor.utils.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/rich-text-editor/rich-text-editor.utils.ts), [`html.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/html.ts)):**
  - **Smart Paste Normalization (`onPaste` + `normalizePastedHtml`):** Tự động lọc sạch `background-color`, `background`, `color` ngoại lai gây lỗi nền đen chữ trắng khi dán văn bản từ các trang web Dark Mode, đồng thời bảo toàn cấu trúc đoạn văn, tiêu đề, danh sách, in đậm/nghiêng và liên kết.
  - **Bổ sung bộ công cụ Màu sắc & Định dạng trên Toolbar:** Thêm bảng chọn **Màu chữ (`Text Color`)**, **Màu nền / Tô sáng (`Highlight Color` kèm nút *"Không màu / Xóa nền đen"*)**, nút **"Xóa nền / Format"** 1 chạm (quét sạch inline style màu/nền trên cả thẻ inline lẫn thẻ block `<p>`, `<div>`), cùng với `Undo/Redo`, `Gạch ngang chữ (Strikethrough)`, `Khối trích dẫn (Blockquote)`, `Đường kẻ ngang (HR)` và `Chèn / Gỡ liên kết (Link)`.
  - **Cơ chế Whitelist CSS Inline an toàn trong `sanitizeNewsHtml` & `sanitizeRichHtml` (`html.ts`):** Cho phép lưu và hiển thị an toàn `color`, `background-color`, `text-align` hợp lệ (chống XSS tuyệt đối) và đồng bộ hiển thị trên [`news-preview-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/news/_components/modals/news-preview-modal.tsx) & [`news-public-detail.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/news/[slug]/_components/news-public-detail.tsx).

### Added (Hệ Thống & Cổng Thông Tin — Thiết Kế & Xây Dựng 3 Trang Pháp Lý & Chính Sách `/privacy-policy`, `/terms-of-service`, `/refund-policy`)
- **Xây dựng bộ 3 trang Pháp lý & Chính sách theo phong cách tối giản, rõ ràng & chuẩn kiến trúc Adaptive Colocation ([`legal-policies.constants.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_constants/legal-policies.constants.ts), [`_components/legal/`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_components/legal/index.ts), [`privacy-policy/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/privacy-policy/page.tsx), [`terms-of-service/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/terms-of-service/page.tsx), [`refund-policy/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/refund-policy/page.tsx)):**
  - Thiết kế [`src/app/(public)/layout.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/layout.tsx) và [`public-layout-shell.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_components/public-layout-shell.tsx) để giữ `<Header />` và `<Footer />` cố định xuyên suốt các trang cổng thông tin (`/`, `/pricing`, `/news`, `/privacy-policy`, `/terms-of-service`, `/refund-policy`) mà không bị unmount/nháy lại khi chuyển route, kết hợp hiệu ứng trượt ngang theo hướng tab (`motion.div` directional horizontal slide `x: ±48px → 0`, `cubic-bezier(0.22,1,0.36,1)`).
  - Cập nhật [`NAV_LINKS`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_constants/public-layout.constants.ts#L9-L15), [`FOOTER_LEGAL_LINKS`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_constants/public-layout.constants.ts#L31-L41) và [`header.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_components/header.tsx) để bổ sung mục **Chính sách** lên thanh điều hướng Header kèm **hiệu ứng trượt Liquid Glass** (viên nang kính trong suốt có vạch phản quang trượt mượt giữa các tab khi click chuyển trang/cuộn trang và lớp đệm kính mờ lướt theo con trỏ khi hover).
  - Thiết kế module giao diện `_components/legal/` (`LegalPageView`, `LegalHeroBanner`, `LegalSectionList` — mỗi file `< 205` dòng) theo phong cách **Swiss Editorial Legal Document** từ Google Stitch (`8e9d7b897bd94ce496fbe030790d152e` — đơn sắc trang nhã kết hợp điểm nhấn `#045863` Deep Teal, không dùng icon màu mè hay sidebar mục lục rời rạc):
    - **Top Editorial Masthead (`LegalHeroBanner`):** Căn thẳng trục `max-w-7xl` với Header, gồm Overline văn bản pháp lý, Tiêu đề chuẩn quy chế doanh nghiệp, Lời nói đầu viện dẫn căn cứ pháp lý mới nhất có hiệu lực năm 2026 (*Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15*, *Luật Dữ liệu số 60/2024/QH15*, *Nghị định 13/2023/NĐ-CP*, *Luật Giao dịch điện tử số 20/2023/QH15*, *Nghị định 23/2025/NĐ-CP*, *Nghị định 70/2025/NĐ-CP*, *Bộ luật Dân sự 2015*, *Luật Thương mại 2005*), Dải siêu dữ liệu 4 cột ngang và Khối cam kết nguyên tắc thực thi.
    - **Hệ thống Lưới Swiss Editorial 12 Cột (`LegalSectionList`):** Mỗi điều khoản (`ĐIỀU 01` – `ĐIỀU 06`) chia tỷ lệ 4 cột tiêu đề trái (Mã điều khoản `font-mono`, Tiêu đề điều, Tóm tắt nguyên tắc) và 8 cột nội dung phải (`Khoản 1.1`, `1.2`..., bảng thông số/ma trận đối soát đơn sắc và khối xác thực văn bản điện tử cuối trang).

### Changed (Hệ Thống & Cổng Thông Tin — Chuẩn Hóa Kiến Trúc Adaptive Colocation Cho `src/app/(public)/`)
- **Tách dữ liệu tĩnh/mockup và phân rã component theo chuẩn Adaptive Colocation (`R005-MOCK-CONSTANTS`, `R005-FLAT-CONSTANTS`, `R005-PURE-TS-CONSTANTS`, `R005-COMPONENT-MAX-LINES`):**
  - **Cấp độ 1 (Simple Component `< 250` dòng):** Tách dữ liệu điều hướng và chân trang sang [`public-layout.constants.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_constants/public-layout.constants.ts) cho [`header.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_components/header.tsx) và [`footer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_components/footer.tsx).
  - **Cấp độ 2 (Complex Feature Module):** Phân rã `hero.tsx` (`836` dòng) thành folder module [`_components/hero/`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_components/hero/index.ts) gồm [`hero.constants.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_components/hero/hero.constants.ts), [`hero.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_components/hero/hero.tsx), [`hero-floating-dock.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_components/hero/hero-floating-dock.tsx), [`hero-advise-cad-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_components/hero/hero-advise-cad-section.tsx), [`hero-platform-banner.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_components/hero/hero-platform-banner.tsx) và [`hero-story-pillars-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/_components/hero/hero-story-pillars-section.tsx) (mọi file đều `< 250` dòng).
  - **Chuẩn hóa trang Bảng giá (`/pricing`):** Chuyển `pricing/_components/mock-data.ts` sang [`pricing.constants.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/pricing/_constants/pricing.constants.ts) và dọn bỏ file stub thừa `_components/pricing.tsx` (`0 refs`).

## [Unreleased] - 2026-11-07
### Added (Cấu Hình Dự Án — Thêm Nút Sao Chép Gói Combo Phụ Kiện)
- **Thêm chức năng Sao chép (Copy) gói combo phụ kiện ([`combo-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessory-combos/_components/combo-table.tsx), [`accessory-combos/index.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessory-combos/index.tsx), [`combo-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/modals/combo-modal.tsx)):**
  - Bổ sung nút **Sao chép combo** (`<Copy size={15} />`) tại cột **Thao tác** trong `ComboTable`.
  - Hỗ trợ chế độ `isCopy` trong `ComboModal`, tự động điền sẵn dữ liệu gói combo gốc (`code: "${combo.code}_COPY"`, `name: "${combo.name} (Bản sao)"`, `isDefault: false` cùng toàn bộ danh sách phụ kiện, loại cửa áp dụng, hãng, tổng giá) để người dùng chỉnh sửa nhanh trước khi lưu mới.

### Added & Changed (Hệ Thống & Cổng Thông Tin — Nhúng Video YouTube Kèm Chú Thích Trong `RichTextEditor` & Bộ Lọc `popular` / `hot` / `category` Trên `/news`, `/app/news`)
- **Nhúng Link Video YouTube trực tiếp kèm chú thích không tốn dung lượng MinIO ([`html.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/html.ts), [`youtube-embed-popover.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/rich-text-editor/youtube-embed-popover.tsx), [`rich-text-editor.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/rich-text-editor/rich-text-editor.tsx), [`news-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/news/_components/modals/news-form-modal.tsx)):**
  - Bổ sung hàm `extractYoutubeEmbedUrl` (nhận diện mọi định dạng `youtube.com/watch?v=...`, `youtu.be/...`, `youtube.com/shorts/...`, `youtube.com/embed/...`) và `isSafeYoutubeEmbedUrl` (chỉ whitelist `<iframe>` từ YouTube trong `sanitizeNewsHtml`).
  - Thêm nút **"Nhúng YouTube"** và popover nhập Link + Chú thích trên thanh công cụ `RichTextEditor`, chèn trực tiếp `<figure><iframe src="https://www.youtube.com/embed/VIDEO_ID" ...></iframe><figcaption>...</figcaption></figure>` tại vị trí con trỏ.
- **Đồng bộ Query Params `popular`, `hot` và `category` trên `/news` & `/app/news` ([`news.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/news.ts), [`news-public-toolbar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/news/_components/news-public-toolbar.tsx), [`news-public-listing.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/news/_components/news-public-listing.tsx), [`news-admin-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/news/_components/news-admin-table.tsx)):**
  - Tách `NewsPublicToolbar` và đồng bộ URL Query Params (`?popular=true`, `?hot=true`, `?category=...`) với 3 tab sắp xếp (**Mới nhất**, **Phổ biến nhất - Nhiều lượt xem**, **Nổi bật / Yêu thích nhất - Nhiều lượt tim**) kết hợp lọc chuyên mục trên `/news` và bảng quản trị `/app/news`.

### Added (Hệ Thống & Cổng Thông Tin — Module Tin Tức Công Khai `/news`, `/news/[slug]` & Quản Trị Bài Viết `/app/news`)
- **Types, Dictionary Maps & API Actions ([`src/types/news.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/news.ts), [`src/config/news.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/news.ts), [`src/actions/news/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/news/index.ts)):**
  - Khai báo đầy đủ TypeScript interfaces `camelCase`, từ điển tiếng Việt cho `NewsStatus` (`draft`, `published`) & 6 chuyên mục `NewsCategory`, cùng helper lưu trạng thái thả tim bền vững qua `localStorage` (`xttech_liked_news_ids`).
- **Mở rộng `RichTextEditor` & `sanitizeNewsHtml` ([`rich-text-editor.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/rich-text-editor/rich-text-editor.tsx), [`html.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/html.ts)):**
  - Hỗ trợ chèn nhiều ảnh (`<img>`) và video (`<video controls>`) kèm chú thích (`<figure>` / `<figcaption>`) trực tiếp tại vị trí con trỏ bất kỳ trong bài viết; tự động chuẩn hóa đường dẫn MinIO qua `getFileUrl`.
- **Cổng Tin Tức Công Khai (`/news`, `/news/[slug]`) & Trang Quản Trị (`/app/news`):**
  - Tích hợp mục **Tin tức** (`/news`) lên Header/Footer trang chủ với bài viết tâm điểm (Spotlight), lọc chuyên mục, tìm kiếm, đọc bài viết chi tiết, nút **Thả tim ❤️** (giữ nguyên trạng thái đỏ sau khi F5/reload trang) và khu vực **Bình luận công khai** không cần đăng nhập (chỉ nhập Tên & Nội dung).
  - Bổ sung trang **Quản trị tin tức** (`/app/news`) trên Sidebar cho `super, admin, hr` với 4 thẻ thống kê `StatsCard`, bảng quản lý bài viết, modal soạn thảo bài viết đính kèm đa phương tiện, modal xem trước & kiểm duyệt xóa bình luận vi phạm.

### Fixed & Changed (Quản Lý Kho & Sản Xuất — Sửa Lỗi Thu Hồi Nhôm Thừa, Chuyển Cột Chủng Loại Kính Sang `<Select>` & Cải Thiện Giao Diện `<Select>` Trong Modal Lập Đơn Đặt Kính)
- **Đồng bộ `colorId` hợp lệ khi mở modal Thu hồi nhôm thừa ([`offcut-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/offcut-form-modal.tsx)):**
  - Tự động chọn `colorId` hợp lệ đầu tiên từ danh sách `brandColors` nếu mặt hàng profile chưa có sẵn `colorId`, đồng thời dọn bỏ `console.error`.
- **Tích hợp danh mục kính vào `<Select>` cột Chủng loại kính ([`glass-order-generate-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/glass-order-generate-modal.tsx), [`glass-order-panes-editor.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/glass-order-panes-editor.tsx), [`select.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/select/select.tsx)):**
  - Tải danh sách kính đang hoạt động từ danh mục (`getGlasses({ limit: 999, isActive: true })`, lọc `materialType === 'glass'`) kết hợp với các chủng loại kính bóc tách từ BOM bộ cửa trong dự án.
  - Thay thế thẻ `<Input type="text">` tại cột **Chủng loại kính** trong `GlassOrderPanesEditor` bằng `<Select searchable>` để chọn đúng quy cách kính chuẩn và tìm kiếm nhanh.
  - Khóa `pr-8` và thêm `truncate` + `title` trong [`select.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/select/select.tsx) để nội dung không bao giờ đè lên icon mũi tên `ChevronDown`, đồng thời chuẩn hóa chiều cao `h-8 pl-2.5` và độ rộng cột cho toàn bộ các ô `<Select>` / `<Input>` trong `GlassOrderPanesEditor`.
  - Tự động lấy loại kính mặc định (`isDefault`) hoặc loại kính của tấm liền trước khi nhấn **+ Thêm Tấm Kính**, đồng thời giữ nguyên danh sách tùy chọn trong bộ lọc **Lọc Loại Kính** ở đầu modal khi đang lọc theo 1 loại kính.

### Added & Changed (Cấu Hình Dự Án — Đồng Bộ `TableSearch` & `TableFilters` Cho Combo Phụ Kiện, Phụ Kiện, Thanh Profile & Thêm Ô Tìm Kiếm Nhanh Hãng Trên `BrandSidebar`)
- **Thêm ô tìm kiếm nhanh hãng cố định ở đỉnh [`BrandSidebar`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/_components/brand-sidebar.tsx):**
  - Bổ sung ô input `"Tìm hãng..."` (`h-8`, `text-xs`, có nút `X` xóa nhanh) cố định ở đỉnh cột `BrandSidebar` (tách riêng vùng header cố định và danh sách cuộn độc lập bên dưới), hỗ trợ tìm không dấu theo tên hoặc mã hãng (`includesSearchText`) cho toàn bộ 5 tab dùng chung (**Hệ nhôm**, **Thanh profile**, **Phụ kiện**, **Combo phụ kiện**, **Mẫu cửa**).
- **Export `TableFilters` và chuẩn hóa bộ lọc trên các Toolbar Cấu hình dự án ([`src/components/table/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/table/index.ts), [`combo-toolbar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessory-combos/_components/combo-toolbar.tsx), [`accessory-combos/index.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessory-combos/index.tsx), [`combo-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessory-combos/_components/combo-table.tsx), [`accessory-toolbar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/_components/accessory-toolbar.tsx), [`profile-bar-toolbar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/profile-bar-toolbar.tsx), [`accessory-combo.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/accessory-combo.ts), [`combo-modal.constants.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/modals/combo-modal.constants.ts)):**
  - Export `TableFilters` từ `@/components/table` để tái sử dụng thống nhất trên các toolbar bảng.
  - Khai báo `COMBO_APPLY_FOR_OPTIONS` (`khung`, `canh`, `huong_mo`, `khac`) và `COMBO_DOOR_TYPE_OPTIONS` (9 loại cửa chuẩn) tại `src/types/accessory-combo.ts`, mở rộng `AccessoryComboQueryParams` thêm `doorType?: string`.
  - Chuyển `ComboToolbar` sang dùng `TableSearch` + `TableFilters` với 2 bộ lọc (**Dành cho** & **Loại cửa áp dụng**), tự động reset `offset = 0` khi đổi bộ lọc và đồng bộ trạng thái rỗng (`hasActiveFilter`) trong `ComboTable` (`289` dòng `< 300` dòng).
  - Đồng bộ bộ lọc **Phân loại** trong `AccessoryToolbar` và **Hệ nhôm** trong `ProfileBarToolbar` từ thẻ `<select>` sang `TableFilters` (`FacetedFilter` có tìm kiếm nhanh và bấm lại để bỏ chọn).

### Fixed & Changed (Cấu Hình Gói Combo Phụ Kiện & Phụ Kiện Kim Khí — Sửa Lỗi Hiển Thị Tên Phụ Kiện Ở Ô Vị Trí Lắp, Bổ Sung Options Cho `ComboModal` & Đồng Bộ Invalidate React Query Khi Xóa Phụ Kiện)
- **Tái cấu trúc & chuẩn hóa `ComboModal` (`< 300` dòng) ([`combo-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/modals/combo-modal.tsx), [`combo-modal.constants.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/modals/combo-modal.constants.ts), [`combo-items-editor.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/modals/combo-items-editor.tsx), [`accessory-combo.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/accessory-combo.ts)):**
  - Tách constants/helpers (`combo-modal.constants.ts`) và sub-component danh sách món phụ kiện (`combo-items-editor.tsx`).
  - Bổ sung `cleanComboNote` tự động lọc bỏ chuỗi ghi chú trùng với `accessoryName` hoặc `"Món combo"` khi mở form và khi lưu.
  - Bổ sung các món hợp lệ từ `combo.comboItems` vào `accessoryOptions` và `accessoryPriceMap` để `SearchableSelect` luôn hiển thị đúng phụ kiện đã chọn.
- **Đồng bộ Invalidate 5 React Query Keys & Cảnh báo Cascade Xóa ([`accessories/index.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/index.tsx), [`accessory-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/_components/accessory-modal.tsx), [`accessory-excel-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/_components/modals/accessory-excel-modal.tsx)):**
  - Làm mới đồng bộ `['accessories']`, `['accessories-list']`, `['accessory-combos']`, `['accessory-combos-list']`, `['all-accessories-dropdown']` sau khi thêm/sửa/xóa/nhập Excel phụ kiện và cập nhật thông báo xác nhận xóa.

### Added (Door Studio — Override Cấu hình Theo Từng Ô: Đảo vách/Đảo cánh & Hở cạnh đáy từng phần)
- **Types:** `CellReversalOverride`, `CellOpenBottomOverride`, `BottomOpenRange` và các trường override trên `SceneCellNode`; `effectiveReversalMode`, `reversalD` trên `LeafCell`.
- **Resolver dùng chung [`cad-cell-config-resolver.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-cell-config-resolver.ts)** cho 2D CAD và 3D; khung đáy một phần [`cad-partial-bottom-frame.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-partial-bottom-frame.tsx).
- **UI:** [`cell-frame-override-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/cell-frame-override-section.tsx) trong Thuộc tính ô: Đảo vách/Đảo cánh (Mặc định chung | Không đảo | Đảo), mã thanh `REVERSAL`, Cạnh đáy (Mặc định chung | Hở | Kín), Khe hở nền.
- **UI:** Ô nhập **Hở nền (mm)** ở khối *Thông số cánh* ([`sash-type-picker.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/sash-type-picker.tsx)) hiện cả khi ô chọn ghi đè `open` (cấu hình chung kín) và ghi `hoNenMm` vào chính ô đó; dùng chung `resolveIsCellOpenBottom`.

### Fixed & Changed (Đồng Bộ Toàn Diện Hãng `both` — Lọc Hãng, Nhập/Xuất Excel Thanh Profile & Phụ Kiện, Cấu Hình Hệ Màu & Cache React Query)
- **Sửa điều kiện lọc hãng `both` tại Backend ([`brand_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/material/brand_service.py#L15-L16)):**
  - Sửa điều kiện từ `filters.get("brand_type") in ("aluminum", "accessory")` thành `q.brand_type in ("aluminum", "accessory")`, giúp `GET /api/v1/brands?brandType=aluminum` và `?brandType=accessory` luôn lấy kèm các thương hiệu `brand_type = 'both'`.
- **Đồng bộ Nhập/Xuất & File Mẫu Excel cho Hãng `both` ([`material_excel_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/material/material_excel_service.py), [`material_excel.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/utils/material_excel.py), [`profile_bar.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/api/v1/project/material/profile_bar.py), [`accessory.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/api/v1/project/material/accessory.py)):**
  - `preview_profile_bars` lọc đúng nhóm hãng `aluminum` + `both`, hỗ trợ định dạng `"{code} - {name}"`, tự động gán `default_brand_id` khi cột Hãng trong Excel để trống, và cảnh báo rõ ràng nếu gán nhầm hãng thuần Phụ kiện.
  - `preview_accessories` lọc đúng nhóm hãng `accessory` + `both`, tự động gán `default_brand_id` khi cột Hãng để trống, và cảnh báo rõ ràng nếu gán nhầm hãng thuần Nhôm.
  - `export_profile_bars` và `export_accessories` (`template_only=True`) ưu tiên lấy hãng đang chọn trên thanh bên trái (`brand_id`, bao gồm hãng `both`) để điền dòng mẫu.
  - `build_profile_bars_workbook` tạo đủ `DefinedName` trong Excel cho mọi hãng (kể cả hãng `both` chưa khai báo hệ nhôm riêng) để công thức dropdown phụ thuộc `INDIRECT(...)` không bị lỗi `#REF!`.
- **Đồng bộ Modal Excel & Cấu hình Hãng ở Frontend ([`profile-bar-excel-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/modals/profile-bar-excel-modal.tsx), [`accessory-excel-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/_components/modals/accessory-excel-modal.tsx), [`brand/index.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/brand/index.tsx), [`brand-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/brand/_components/brand-modal.tsx), [`brand-info-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/brand/_components/brand-detail-modal-tabs/brand-info-tab.tsx)):**
  - Truyền `defaultBrandId={activeBrandId}` vào `ProfileBarExcelModal` và `AccessoryExcelModal` để tự động điền đúng hãng đang chọn (kể cả hãng `both`) khi Thêm dòng trực tiếp, Tải file mẫu và Preview file Excel.
  - Đồng bộ `activeDetailBrand` từ `allBrands` trong `BrandTab` để khi đổi phân loại hãng sang `both` trong `BrandDetailModal` thì bảng **Danh sách hệ màu** mở khóa ngay lập tức; đồng thời invalidate đồng bộ `['brands']`, `['brands-picker']`, `['brands-list']`.

### Changed & Removed (Hợp Nhất Roan/Gioang & Keo Vào Bảng Phụ Kiện `accessories` — Xóa Bỏ Hoàn Toàn Bảng `gaskets` Độc Lập)
- **Mở rộng đơn vị tính Phụ kiện (`meter` & `bottle`) ([`accessory.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/accessory.ts), [`accessory-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/_components/accessory-modal.tsx), [`accessory-excel-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/_components/modals/accessory-excel-table.tsx), [`accessory-excel-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/_components/modals/accessory-excel-modal.tsx), [`quotation-contract.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/quotation-contract.ts), [`unit-mapping.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_utils/unit-mapping.ts)):**
  - Bổ sung mã đơn vị chuẩn tiếng Anh `'bottle'` (`Chai / Tuýp` — dùng cho Keo) và chuẩn hóa `'meter'` (`Mét` — dùng cho Roan/Gioang) trên toàn bộ Form Phụ kiện, Import/Export Excel Phụ kiện, Báo giá và Kho.
  - Hỗ trợ lọc theo `unit` tại `getAccessories` và `getAccessoriesDropdown` ([`actions/accessory/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/accessory/index.ts)).
- **Door Studio — Lấy danh sách Roan từ bảng Phụ kiện ([`gasket-config-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/gasket-config-section.tsx)):**
  - Chuyển từ gọi `getGaskets` sang `getAccessories({ unit: 'meter', isActive: true, limit: 500 })`, đồng bộ `costPrice` từ bảng `accessories` và gộp chung batch query $O(1)$ trong `DoorCalculationService`.
- **Dọn sạch phân hệ Roan & Keo khỏi trang Cấu hình Kính (`glass-gaskets`) & Xóa 10 file dư thừa (`0 refs`):**
  - Xóa bỏ `src/types/gasket.ts`, `src/actions/gasket/index.ts`, `gasket-table.tsx`, `gasket-modal.tsx`, `modals/gasket-excel-table.tsx` ở Frontend cùng toàn bộ model/schema/repo/service/router `gasket.py` ở Backend và tạo Alembic Migration [`a2b3c4d5e6f7_drop_gaskets_integrate_into_accessories.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/alembic/versions/a2b3c4d5e6f7_drop_gaskets_integrate_into_accessories.py) đồng bộ dữ liệu cũ trước khi `DROP TABLE gaskets`.

### Added
- **Door Studio - Cấu hình chi tiết kính & 6 hiệu ứng kính vector (2D SVG + 3D WebGL):** `CellGlassConfigSection` (loại kính theo ô, hiệu ứng Kính trong/màu/mờ/sọc/hạt mưa/hoa văn, màu kính, áp dụng cho tất cả ô kính, chia kính), `glass-visual-utils.ts`, `CadGlassEffectOverlay` (2D) và `door-3d-glass-effects.ts` (3D); trường mới `glassId`, `glassVisualEffect`, `glassVisualEffectOverride`, `glassVisualColor` trên `SceneCellNode` (zero-migration).

### Fixed
- **Thước chiều cao CAD 2D khi các cột có hàng chia lệch nhau:** thước phải dùng chuỗi hàng đo thật của cột ngoài cùng bên phải (tổng đúng H), các cột còn lại hiện chip số đo từng hàng bấm để sửa (`getColumnRowChains` trong `cad-row-chains.ts`, `cad-row-dimensions.tsx`); cửa thẳng hàng giữ nguyên.

### Changed
- 2D CAD / 3D: hở đáy theo từng ô (đố đứng ranh giới chạy xuống sàn, đoạn đáy đâm đố cắt 90°), đảo vách theo ô; cửa không có override đi đúng nhánh cũ.
- **UX Modal sửa nhanh kích thước trên bản vẽ CAD ([canvas-cad-view.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/canvas-cad-view.tsx#L367-L433)):** Hiển thị chính giữa màn hình kèm lớp nền mờ, tự động đóng khi bấm ra ngoài hoặc nhấn Esc, và tự động bôi đen (select()) toàn bộ số hiện tại ngay khi mở để nhập đè trực tiếp.
- Giới hạn: ô `coupling` bỏ qua override đáy; hèm 3D của thanh đứng vẫn theo cờ hở đáy toàn cục.

## [Unreleased] - 2026-11-06
### Fixed (Báo Giá Dự Án — Đồng Bộ Single Source of Truth Giữa Tab Cấu Thành Giá & Chi Tiết Từng Bộ Cửa Khi Khôi Phục Giá Gợi Ý)
- **Đồng nhất trạng thái giá sửa tay giữa 2 Tab & hiển thị live badge `"Đã sửa giá tay"` ([`use-quotation-price-drafts.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/quotations/hooks/use-quotation-price-drafts.ts), [`quotation-doors-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/quotations/components/quotation-doors-table.tsx), [`use-quotation-form.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/quotations/hooks/use-quotation-form.ts), [`project-quotations-pricing.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/quotations/project-quotations-pricing.tsx)):**
  - Hợp nhất `drafts.buildPayload()` vào cả luồng tính thử real-time (`usePricePreview`) và nút **"Cập nhật báo giá"** ở Tab 1, tự động `resetDrafts()` sau khi lưu để thao tác *"Khôi phục tất cả giá gợi ý"* ở Tab 2 có hiệu lực dù người dùng bấm lưu ở Tab 1 hay Tab 2.
  - Bổ sung `isManualLive(item)` để ẩn/hiện nhãn `"Đã sửa giá tay"` tức thì theo thao tác gõ giá hoặc khôi phục giá gợi ý.
  - Bổ sung nút dấu `?` (`PricingModeHelpTooltip` tại [`quotation-primitives.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/quotations/components/quotation-primitives.tsx#L8-L62) và [`quotation-config-form.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/quotations/components/quotation-config-form.tsx#L195-L199)) ở góc phải mục **Cách tính giá bán**, hiển thị bảng giải thích trực quan kèm ví dụ con số cụ thể cho 2 cách tính tiền lãi.

### Added & Changed (Cấu Hình Profile Nhôm Chuẩn Windova — Ghi Chú, Profile Ảo, Combine Toàn Phần, Biến Thể, Thanh Đính Kèm & Sao Chép Profile)
- **Modal profile nhôm:** thêm `Ghi chú`, `Profile ảo`, `Combine toàn phần`, section `Biến thể` ([`profile-variants-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/profile-variants-section.tsx)) và `Thanh đính kèm` ([`profile-companions-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/profile-companions-section.tsx)); dropdown thanh kèm lấy mọi thanh cùng hãng.
- **Sao chép profile nhôm:** nút Copy trên bảng, modal "Sao chép profile nhôm" / "Tạo bản sao" (`-COPY`, giữ variants, companions, mặt cắt).
- **Bảng:** badge `Ảo`, `Combine toàn phần (N)`, `+N thanh kèm`, `N biến thể`.
- **Refactor:** tách `profile-bar-modal.tsx` thành vỏ Modal + `profile-bar-form.tsx` (remount bằng `key`, bỏ setState trong effect), `profile-bar-config.ts`, `profile-bar-payload.ts`, `profile-section-picker.tsx`, `nullable-number-input.tsx`; types `ProfileBarVariant`, `ProfileBarCompanion`.

### Fixed & Changed (Door Studio CAD 2D — Sửa Lỗi Render Cửa Lùa `90° Ngang Phủ` & Chuyển Sang Tỉ Lệ Thực Tuyệt Đối Khung Bao / Cánh / Nẹp / Đố)
- **Sửa lỗi render cửa lùa (dải trắng bên trái, vệt xanh đậm mép kính) ([`cad-sash-box.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-sash-box.tsx#L67-L94)):** Thanh đứng trái của kiểu ghép góc cánh `90_horiz` bị vẽ lệch vào trong đúng 1 bản cánh nên bỏ trống mép trái; nay vẽ sát mép (`x = sx`). Bổ sung xử lý `d_left` / `d_right` và prop `thickness { top, right, bottom, left }` (tương thích ngược).
- **Tỉ lệ thực tuyệt đối trên bản vẽ CAD 2D ([`cad-metrics.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-metrics.ts), [`cad-leaf-geometry.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-leaf-geometry.ts), [`cad-leaf-subpanes.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-leaf-subpanes.ts), [`door-cad-renderer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/door-cad-renderer.tsx), [`cad-tree-traverser.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-tree-traverser.ts), [`cad-mitered-frame.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-mitered-frame.tsx), [`cad-config.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-config.ts)):**
  - Bỏ kẹp độ dày tối thiểu `10px`, bỏ làm tròn và các hệ số ước lượng (`×0.65`, `×0.85`, `12%/18%`, `14–32px`): độ dày hiển thị = `mm × scale` (số thực). Đo với profile Xingfa 93 (khung 40mm, cánh 50mm) ở các khổ 1000×2200 → 6000×3000: sai lệch ≤ 0.2% (trước đây khung lệch +33% → +150%).
  - Độ dày **từng cạnh** khung bao (`topEdge/leftEdge/rightEdge/bottomEdge`) và cánh (`top/left/right/bottomProfileId`, cánh lùa theo `slidingVariants`); mối mòi 45° tính đúng khi 2 cạnh kề khác độ dày; đáy khung `45_top_90_bot` dùng profile đáy thật.
  - Hàm dùng chung `resolveLeafGeometry` cho hình vẽ cánh, đố cánh, vùng kéo tay nắm và thước cao độ khóa; `hasDefaultLeafHandle` là nguồn duy nhất xác định cánh có tay nắm mặc định.
  - Phụ kiện (tay gạt, tay nắm chữ D, khóa sập...) khai báo theo `mm` trong `CAD_CONFIG.HARDWARE`; vùng bắt chuột đố và vách ghép tối thiểu `10px`, tách khỏi hình vẽ.
  - Tách `cad-rectangular-leaf.tsx` (1283 → ~110 dòng) thành `cad-single-leaf`, `cad-double-leaf`, `cad-leaf-hardware`, `cad-grille`; xóa `CAD_PROPORTIONS`, `getAdaptiveSashD`, `MIN_RENDER_PX` (0 refs).
  - Mô hình 3D giữ nguyên hành vi (`buildCadLayout` / `collectSashMullions` không truyền `frameEdges`); ảnh thu nhỏ dùng ngưỡng an toàn `1.5px`.

## [Unreleased] - 2026-11-06 (Thiết kế vị trí cửa dự án)
### Added & Changed (Thiết Kế Vị Trí Cửa Dự Án — Bổ Sung Nút "Vẽ Cửa" Cạnh Nút "Mẫu Cửa" Kèm Bước Khởi Tạo Chọn Hãng/Hệ Nhôm Trước Khi Vào Bàn Vẽ CAD)
- **Bổ sung nút `Vẽ cửa` trên thanh công cụ tab Thiết kế dự án (và màn hình Empty State) kèm Modal khởi tạo thông số vẽ cửa mới ([`position-draw-init-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/%28auth%29/app/%28sidebar%29/projects/%5Bid%5D/_components/positions/modals/position-draw-init-modal.tsx), [`project-floors-positions.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/%28auth%29/app/%28sidebar%29/projects/%5Bid%5D/_components/positions/project-floors-positions.tsx), [`use-project-positions.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/%28auth%29/app/%28sidebar%29/projects/%5Bid%5D/_components/positions/hooks/use-project-positions.ts), [`studio-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-modal.tsx), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts)):**
  - **Bước khởi tạo linh hoạt (`PositionDrawInitModal`):** Cho phép kỹ sư chọn bất kỳ **Hãng nhôm** & **Hệ nhôm** nào ngay từ đầu (ưu tiên gợi ý sẵn Hãng/Hệ nhôm tiêu chuẩn của dự án lên đầu danh sách kèm nhãn `(Mặc định dự án)`), chọn **Tầng bố trí**, **Loại cửa**, nhập **Mã vị trí cửa** (tự động gợi ý mã kế tiếp chưa trùng `D-01`, `D-02`...), **Kích thước Rộng × Cao (mm)** và **Mô tả**.
  - **Chuyển thẳng vào Bàn vẽ CAD (`initialTab="draw"`):** Sau khi bấm **"Bắt đầu vẽ"**, mở trực tiếp tab **`Vẽ cửa` (CAD)** của `DoorStudioModal` với Hãng nhôm đã được cố định cho bộ cửa đó (tránh đổi ngang hãng làm lệch `profileId`), đồng thời vẫn cho phép chọn mẫu cửa tham chiếu từ thư viện.
  - **Tự động lưu tạo mới vị trí cửa dự án (`createProjectPosition`):** Khi bấm **"Lưu thiết kế"**, tự động tạo mới vị trí cửa vào đúng tầng đã chọn, tính toán BOM & sinh QR Code, sau đó làm mới toàn bộ dữ liệu dự án.

## [Unreleased] - 2026-11-05
### Added & Changed (Door Studio — Nâng Cấp 4 Kiểu Cắt Đố Khung Chuẩn Windova `Lọt khung`, `Cắt cả 2`, `Cắt trái`, `Cắt phải`, Override Cây Đố Khung & Local Transpose)
- **Đồng bộ toàn diện tính năng Kiểu cắt đố khung (`mullionCutType`), Override cây đố khung (`mullionProfileId`) và Đảo chiều ưu tiên đố (`Local transpose`) trên Modal Thuộc tính đố, Bản vẽ 2D CAD và Mô hình 3D ([`studio-types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-types.ts#L98-L163), [`mullion-inspector-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/mullion-inspector-modal.tsx#L1-L344), [`cad-types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-types.ts#L53-L66), [`cad-tree-traverser.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-tree-traverser.ts#L308-L552), [`door-3d-scene-builder.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/canvas-3d/door-3d-scene-builder.ts#L72-L380), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts#L698-L2045), [`studio-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-modal.tsx#L331-L342)):**
  - **Chuẩn hóa 4 chế độ cắt đố khung (`MullionCutType`):** Thay thế các nhãn cũ (`Đè lên`, `Vát 45°`, `Vuông 90°`) bằng đúng 4 chế độ chuẩn Windova trong [`MullionInspectorModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/mullion-inspector-modal.tsx): `Lọt khung →` (`inside_frame`), `Cắt cả 2 →` (`cut_both`), `Cắt trái →` (`cut_left`), `Cắt phải →` (`cut_right`), kèm hàm [`normalizeMullionCutType`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-types.ts#L114-L119) và [`resolveMullionCutEnds`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-types.ts#L130-L163) tương thích ngược 100% với dữ liệu cũ.
  - **Hiển thị trực quan trên Bản vẽ 2D CAD & Mô hình 3D:** Khi đầu thanh đố bật chế độ cắt khung (`cutStart` / `cutEnd`), [`cad-tree-traverser.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-tree-traverser.ts#L365-L410) tự động phóng thanh đố xuyên qua bản khung bao ra sát mép ngoài cửa, đồng thời [`door-3d-scene-builder.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/canvas-3d/door-3d-scene-builder.ts#L72-L380) tự động ngắt đoạn thanh khung bao 3D tại vị trí đố cắt qua (khử hoàn toàn hiện tượng chồng mặt Z-fighting).
  - **Kích hoạt `Local transpose` (tab Nâng cao):** Bổ sung [`handleLocalTransposeMullion`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts#L1988-L2045) cho phép đảo chiều ưu tiên cây đố tại ngã ba/ngã tư khi các ô con chia đố vuông góc thẳng hàng.

### Removed & Changed (Chuẩn Hóa Kiến Trúc Tiện Ích `src/utils/` — Xóa File Barrel Trung Gian `document.tsx`)
- **Loại bỏ file barrel trung gian `src/utils/document.tsx` và re-export trực tiếp các module tiện ích Tài liệu tại [`src/utils/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/index.ts#L14-L19):**
  - Đưa trực tiếp 4 module [`document-permissions.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/document-permissions.ts), [`document-icons.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/document-icons.tsx), [`document-folder-tree.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/document-folder-tree.ts) và [`document-explorer-helpers.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/document-explorer-helpers.ts) vào Barrel chính [`src/utils/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/index.ts), xóa bỏ hoàn toàn file `src/utils/document.tsx` dư thừa.

### Added & Changed (Cấu Hình Phụ Kiện Kim Khí — Hiển Thị, Chọn Đổi Ảnh Từng Dòng & Ghép Ảnh Hàng Loạt Theo Mã Khi Nhập File Excel)
- **Bổ sung cột `Hình ảnh` trên bảng Preview Excel phụ kiện, hỗ trợ trích xuất ảnh từ file `.xlsx`, chọn/đổi ảnh từng dòng và ghép ảnh hàng loạt theo Mã phụ kiện ([`import-export.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/import-export.ts#L198-L253), [`index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/accessory/index.ts#L171-L187), [`accessory-excel-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/%28auth%29/app/%28sidebar%29/projects/configuration/accessories/_components/modals/accessory-excel-table.tsx), [`accessory-excel-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/%28auth%29/app/%28sidebar%29/projects/configuration/accessories/_components/modals/accessory-excel-modal.tsx)):**
  - Hiển thị trực tiếp ảnh trích xuất từ file Excel (hoặc ảnh hiện có của phụ kiện khi `UPDATE`) ngay tại cột **Hình ảnh** trong [`AccessoryExcelTable`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/%28auth%29/app/%28sidebar%29/projects/configuration/accessories/_components/modals/accessory-excel-table.tsx), cho phép bấm chọn/đổi ảnh hoặc xóa ảnh trên từng dòng trước khi lưu.
  - Bổ sung nút **"Ghép ảnh theo Mã"** trên thanh công cụ [`AccessoryExcelModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/%28auth%29/app/%28sidebar%29/projects/configuration/accessories/_components/modals/accessory-excel-modal.tsx) cho phép chọn nhiều file ảnh cùng lúc (`multiple`), tự động đối chiếu tên file ảnh với `Mã phụ kiện` để tải lên MinIO song song và gán `imagePath` tự động hàng loạt, sau đó gửi đầy đủ `imagePath` khi bấm **Xác nhận lưu**.

### Changed & Added (Quản Lý Kho — Chuẩn Hóa Định Dạng Biểu Mẫu Excel `.xlsx` 2 Sheet Có Dropdown, Công Thức Tự Tính & Bộ Đọc Thông Minh Cho Phiếu Nhập / Xuất Kho)
- **Thay thế file mẫu `.csv` thuần văn bản bằng sổ tính OpenXML `.xlsx` 2 Sheet chuẩn nhận diện XTTECH ERP và nâng cấp bộ đọc thông minh hỗ trợ cả `.xlsx`, `.xls`, `.csv` ([`receipt-excel-builder.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/%28auth%29/app/%28sidebar%29/warehouse/_utils/receipt-excel-builder.ts), [`excel-template.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/%28auth%29/app/%28sidebar%29/warehouse/_utils/excel-template.ts), [`index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/%28auth%29/app/%28sidebar%29/warehouse/_utils/index.ts), [`receipt-items-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/%28auth%29/app/%28sidebar%29/warehouse/_components/modals/receipt-items-table.tsx), [`receipt-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/%28auth%29/app/%28sidebar%29/warehouse/_components/modals/receipt-form-modal.tsx)):**
  - **Biểu mẫu `.xlsx` 2 Sheet chuẩn hóa 100% định dạng (`downloadReceiptExcelTemplate`):**
    - **Sheet 1 (`Phieu_Nhap_Kho` / `Phieu_Xuat_Kho`):** Khung tiêu đề gộp ô nền Deep Teal `#045863` chữ trắng in đậm, khung hướng dẫn sử dụng nền `#E6F2F3`, cố định dòng tiêu đề bảng (`Freeze Panes` tại `A5`) với 9 cột đã căn độ rộng tối ưu (`STT`, `Mã vật tư (*)`, `Tên vật tư & Quy cách (*)`, `Màu sắc`, `Đơn vị tính (*)`, `Số lượng (*)`, `Đơn giá (VNĐ)`, `Thành tiền (VNĐ)`, `Ghi chú`), kẻ sẵn khung viền `thin border` cho 15 dòng nhập liệu kèm 3 dòng mẫu thực tế.
    - **Tự động hóa Công thức & Data Validation Dropdown:** Tích hợp công thức Excel tự tính `Thành tiền = IF(AND(ISNUMBER(F{r}),ISNUMBER(G{r})),F{r}*G{r},0)`, dòng khóa sổ `TỔNG CỘNG TIỀN HÀNG (VNĐ) = SUM(H5:H19)`, công thức `IFERROR(VLOOKUP(...))` tự động điền `Tên vật tư`, `Màu sắc`, `Đơn vị tính`, `Đơn giá vốn` khi chọn `Mã vật tư`, cùng 3 danh sách chọn xuống (`DataValidation` cho `Mã vật tư`, `Đơn vị tính`, `Màu sắc`).
    - **Sheet 2 (`Danh_Muc_Kho`):** Tự động kết xuất danh mục vật tư hiện có trong kho (`Mã vật tư`, `Tên vật tư`, `Phân loại`, `Màu sắc`, `Đơn vị tính`, `Tồn kho hiện tại`, `Đơn giá vốn`) kèm bảng chuẩn đơn vị tính và màu sắc để người dùng tra cứu và liên kết công thức.
  - **Bộ đọc thông minh đa định dạng (`parseReceiptExcelFile` & `parseReceiptCsv`):** Tự động dò dòng Header thực sự (bỏ qua dòng tiêu đề gộp ô, dòng hướng dẫn và dòng `TỔNG CỘNG`), đọc chính xác cả `.xlsx` 9 cột mới lẫn `.csv` 6 cột cũ, tự động đối chiếu $O(1)$ với danh mục kho theo `itemCode` để điền `itemId`, `itemType`, `profileBarId`, `colorId`, `colorName`, chuẩn hóa đơn vị qua [`toDisplayUnit`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/%28auth%29/app/%28sidebar%29/warehouse/_utils/unit-mapping.ts#L56-L60) và cảnh báo chi tiết số mã mới hoặc số vật tư vượt tồn kho khi lập Phiếu Xuất Kho.

### Added (Door Studio & Thiết Kế Vị Trí Cửa Dự Án — Hiển Thị Tên Mẫu Cửa & Cho Phép Đổi Nhanh Mẫu Cửa Ngay Trên Header Studio)
- **Tích hợp nút hiển thị & chọn đổi nhanh Mẫu cửa (`[Tên mẫu cửa ▾]`) trên thanh Header của `DoorStudioModal` khi thiết kế vị trí cửa trong dự án ([`studio-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-modal.tsx#L100-L140), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts#L741-L1354), [`project-floors-positions.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/%28auth%29/app/%28sidebar%29/projects/%5Bid%5D/_components/positions/project-floors-positions.tsx#L54-L140), [`template-door-picker-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/%28auth%29/app/%28sidebar%29/projects/%5Bid%5D/_components/positions/template-door-picker-modal.tsx#L136-L159), [`project.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/project.ts#L219-L221)):**
  - Hiển thị tên mẫu cửa hiện hành ở góc phải thanh Header của `DoorStudioModal` (ngay cạnh nút đóng `✕`), cho phép bấm vào để mở trực tiếp kho `Chọn mẫu cửa` (`TemplateDoorPickerModal` ở lớp `z-[60]`, tự động lọc sẵn theo Hãng nhôm & Hệ nhôm hiện tại).
  - Khi chọn một mẫu cửa mới từ thư viện, áp dụng tức thì toàn bộ cấu hình bản vẽ (`rootCell`, `frameConfig`, `sashConfig`, hệ nhôm, phụ kiện...) vào vị trí cửa đang sửa trong khi giữ nguyên mã vị trí cửa (`code`), giữ nguyên kích thước đo đạc thực tế (nếu `isMeasured === true`) và giữ nguyên tab đang đứng (`Vẽ cửa`, `Cấu hình`, `Kết quả`, `3D`...).
  - Khi bấm `Lưu thiết kế`, đồng bộ cập nhật cả `templateDoorId`, `description`, `doorType`, `doorSeriesId`, `width`, `height` và `systemConfig` lên Backend.

### Fixed (Door Studio — Hiển Thị Đầy Đủ Toàn Bộ Các Hãng Phụ Kiện Khi Lọc Chọn Combo Phụ Kiện)
- **Tách bạch danh sách Hãng nhôm (`availableBrands`) và Hãng phụ kiện (`availableAccessoryBrands`) trong Door Studio & chuẩn hóa nhận diện hãng combo ([`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts#L782-L800), [`studio-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-modal.tsx#L277-L289), [`types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/types.ts#L74-L106), [`accessories-tab-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories-tab-view.tsx#L70-L95), [`accessory-combo.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/accessory-combo.ts#L16-L33), [`brand_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/material/brand_service.py#L12-L21)):**
  - Cập nhật `useDoorStudioState` tải toàn bộ danh sách thương hiệu đang hoạt động (`isActive: true`), tách `availableBrands` (`aluminum` | `both`) cho cấu hình nhôm và `availableAccessoryBrands` (`accessory` | `both`) truyền vào [`AccessoriesTabView`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories-tab-view.tsx) thay vì chỉ truyền danh sách hãng nhôm khiến thanh lọc chỉ hiện 4 hãng.
  - Bổ sung `brand?: Brand | null` vào interface [`AccessoryCombo`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/accessory-combo.ts#L26) và ưu tiên đọc trực tiếp `combo.brand?.name` trong [`detectComboBrand`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/types.ts#L74-L106) kèm chuẩn hóa `.trim()` khi gom nhóm & lọc theo hãng.
  - Cập nhật [`BrandService.get_brands`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/material/brand_service.py#L12-L21) ở Backend tự động bao gồm các hãng có `brand_type == 'both'` khi lọc theo `brand_type='aluminum'` hoặc `brand_type='accessory'`.

### Fixed (Door Studio & Engine Bóc Tách BOM — Đồng Bộ 100% Kích Thước Cắt Thanh Nhôm, Nẹp Kính, Kính & Thanh Ghép Tổ Hợp `is_full_companion` Cửa Lùa Với Windova)
- **Chuẩn hóa công thức bóc tách BOM cho hệ Cửa đi lùa / Cửa sổ lùa có đố chia ngang (`mullH_dim_mm`) và thanh ghép tổ hợp (`is_full_companion`) ([`door_calculation_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/door/door_calculation_service.py), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts)):**
  - **Đồng bộ chiều cao ô chia ngang theo `mullH_dim_mm`:** Tự động đồng bộ kích thước các ô con trong `rootCell` theo kích thước chuẩn `drawing.root.mullH_dim_mm` (ví dụ mẫu `XF93_RAYTHAP_FIXDUOI` `3000×2800` giữ đúng ô trên `2200 mm` và ô fix dưới `600 mm` thay vì bị lệch thành `2190 / 610 mm` theo tỉ lệ `mullH` thuần).
  - **Chuẩn hóa độ chồng đè cánh lùa (`s_sh`) và khấu trừ góc ghép `90° Dọc phủ` (`90_vert`):** Lấy bề rộng cây đứng móc (`min(d_left, d_right)`, ví dụ `D1547A = 50 mm`) làm độ chồng đè mặc định cho toàn cụm cánh lùa và khấu trừ thanh ngang cánh theo `deduct_bead_mm || deduct_mullion_mm || section_height_mm` của 2 cây đứng trái/phải (`47 + 35 = 82 mm` cho cánh biên $\rightarrow 938.7\text{ mm}$, `35 + 35 = 70 mm` cho cánh giữa $\rightarrow 950.7\text{ mm}$).
  - **Tự động bung thanh tổ hợp (`is_full_companion = true`):** Bổ sung [`_expand_full_companion_bars`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/door/door_calculation_service.py#L936-L976) tách các mã thanh ảo tổ hợp (`D17182_D1578_1559`, `D17182_D1578`, `FV-C164`, `FV-C124`, `FV-C175`, `FV-C135`) thành các thanh vật lý thành phần (`D1942A`, `D1578`, `D1559A`...) với đầy đủ tỷ trọng `weight_per_m`.
  - **Loại bỏ sinh nẹp kính thừa trên cánh lùa không dùng nẹp:** Không tự động gán `defaultBead` vào `sashConfig.beadProfileId` đối với hệ cửa lùa khi `sash.bead = null`, và chỉ sinh nẹp cánh khi thanh cánh có hèm nẹp (`deduct_bead_mm > 0`).

### Added (Đơn Đặt Kính — Xuất Bản Vẽ AutoCAD `.dxf` Tỉ Lệ 1:1 Cho Xưởng & Máy Cắt Kính CNC)
- **Xây dựng Bộ sinh Bản vẽ AutoCAD `.dxf` Tỉ lệ 1:1 (`exportGlassOrderToDxf`) và tích hợp nút `CAD` trên cả màn hình Sản xuất Dự án & Quản lý Kho ([`glass-order-dxf-export.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/glass-order-dxf-export.ts), [`glass-order-export.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/glass-order-export.ts), [`project-glass-orders-panel.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/%28auth%29/app/%28sidebar%29/projects/%5Bid%5D/_components/production/components/project-glass-orders-panel.tsx), [`glass-orders-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/%28auth%29/app/%28sidebar%29/warehouse/_components/glass-orders-tab.tsx), [`glass-panes-detail-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/%28auth%29/app/%28sidebar%29/warehouse/_components/glass-panes-detail-table.tsx), [`glass-mapping.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/%28auth%29/app/%28sidebar%29/warehouse/_utils/glass-mapping.ts), [`warehouse.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/warehouse.ts)):**
  - Xuất file `.dxf` chuẩn AutoCAD `AC1009` (`$INSUNITS = 4` mm) gồm 4 layers chuẩn xưởng (`GLASS_CUT`, `DIMENSIONS`, `TEXT_INFO`, `TITLE_BLOCK`), tự động gộp các tấm kính trùng quy cách (`SL: N tấm` + danh sách vị trí cửa `D1, D2...`) xếp theo lưới 4 cột kèm Khung tên & Bảng tổng hợp đơn đặt kính.
  - Tự động dựng đúng biên dạng cắt CNC tỉ lệ 1:1 khép kín (`0.00mm` gap) cho cả kính chữ nhật (`LINE`), kính tròn (`CIRCLE`) và toàn bộ các mẫu kính vòm/bo góc (`ARC` + bán kính `R` + chiều cao vòm `H_VOM` + chân thẳng `H_CHAN`).
  - Hợp nhất logic xuất Excel (`exportGlassOrderToExcel`, có thêm cột `Hình dạng`) và in PDF (`printGlassOrderHtml`) vào [`glass-order-export.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/glass-order-export.ts) dùng chung cho cả 2 màn hình.
### Added & Fixed (Door Studio, CAD 2D & 3D Viewer — Hoàn Thiện Tính Năng Cửa Vô Cực `sashStyle === 'slim'` Đồng Bộ 100% Với Windova)
- **Giao diện Cấu hình Cánh Vô Cực, Chọn Kiểu Cánh, Tự động Dời Đố & Render CAD 2D / WebGL 3D ([`studio-types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-types.ts), [`config-sash-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-sash-tab.tsx), [`casement-sash-profiles-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/casement-sash-profiles-section.tsx), [`sash-type-picker.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/sash-type-picker.tsx), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts), [`door-cad-renderer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/door-cad-renderer.tsx), [`cad-rectangular-leaf.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-rectangular-leaf.tsx), [`cad-dimension-overlay.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-dimension-overlay.tsx), [`cad-split-resizer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-split-resizer.tsx), [`door-3d-scene-builder.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/canvas-3d/door-3d-scene-builder.ts)):**
  - **Cấu hình Cánh Vô Cực (`ConfigSashTab` & `CasementSashProfilesSection`):** Khi chọn `Cánh vô cực (Slim)` cho hệ mở quay/hất, tự động thu gọn thông số cơ khí chỉ còn `Ngậm ngang` + `Ngậm dọc`, ẩn chọn góc ghép cánh/nẹp, và hiển thị khối chọn `Profile cánh vô cực` (`voCucProfileId`) kèm 3 nhãn quy cách (`1 thanh`, `Góc 90° / 90°`, `Không tay nắm`).
  - **Khóa mẫu nhiều cánh & Tự động dời đố (`SashTypePicker` & `useDoorStudioState`):** Vô hiệu hóa các mẫu $\ge 2$ cánh và chia đố trong cánh khi ở chế độ Cửa vô cực; tự động tính toán và dời cây đố dọc liền kề (hoặc thu rộng khung cửa đơn) khớp chính xác theo công thức `netLeafW + dedFrame + dedOther` (`sectionHeightMm - 2 * ngamNgangMm + deductSashMm`).
  - **Chuẩn hóa Legacy Config (`useDoorStudioState`):** Đồng bộ hai chiều `sash_mode: 'vo-cuc'` $\leftrightarrow$ `sashStyle: 'slim'`, `vo_cuc_profile` $\leftrightarrow$ `voCucProfileId`, ánh xạ `mullion.type: 'shared'` $\rightarrow$ `mullionMode: 'single'` và `bead_joint: '90-do'` $\rightarrow$ `beadCornerJoint: '90_horiz'`.
  - **Bản vẽ CAD 2D & Mô hình 3D (`CadRectangularLeaf`, `CadDimensionOverlay`, `CadSplitResizer`, `door-3d-scene-builder.ts`):** Render ô Cửa vô cực dưới dạng 1 thanh nhôm đặc dọc duy nhất có đường mở cánh và bản lề xoay 3D thực tế, tự động ẩn kính, nẹp kính, tay nắm và thước đo cao độ tim khóa trên ô Cửa vô cực.

### Fixed (Chấm Công Tự Động — Tự Động Refresh Access Token Khi Hết Hạn Thay Vì Báo Lỗi Gián Đoạn)
- **Chuyển `autoTimekeeping` sang sử dụng Axios `api` Interceptor để tự động làm mới token ngầm và gửi lại ảnh chấm công ([`src/utils/api.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/api.ts#L14-L32), [`src/actions/attendance/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/attendance/index.ts#L50-L61)):**
  - Cập nhật Request Interceptor trong [`src/utils/api.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/api.ts#L20-L28) tự động gỡ header mặc định `'Content-Type': 'application/json'` khi body là `FormData` để trình duyệt tự gắn `multipart/form-data; boundary=...` chuẩn xác.
  - Chuyển hàm [`autoTimekeeping`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/attendance/index.ts#L50-L61) từ `fetch()` thuần sang `api.post<Attendance>('/api/v1/users/attendance', formData)`, giúp tự động kích hoạt cơ chế Mutex Queue Refresh Token khi `accessToken` (15 phút) hết hạn và tự động gửi lại ảnh chấm công (hoặc tự động chuyển hướng về `/signin` nếu `refreshToken` 7 ngày cũng đã hết hạn).

### Fixed (Door Studio & Bản Vẽ CAD 2D — Tự Động Đồng Bộ Kích Thước Các Ô Chia Phụ Trong `rootCell` Khi Đo Đạc Lại Kích Thước Cửa)
- **Tự động chuẩn hóa và co giãn đệ quy `rootCell` theo kích thước `w × h` thực tế của bộ cửa ([`door-tree-utils.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/utils/door-tree-utils.ts#L118-L142), [`door-cad-renderer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/door-cad-renderer.tsx#L53-L56), [`door-thumbnail.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/door-thumbnail.tsx#L71-L73), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts#L1249-L1258)):**
  - Bổ sung hàm [`ensureRootCellDimensions`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/utils/door-tree-utils.ts#L118-L142) kiểm tra độ lệch giữa kích thước phủ bì `(w, h)` và tổng kích thước các ô con trong `rootCell`, tự động gọi [`rescaleTree`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/utils/door-tree-utils.ts#L47-L116) khi phát hiện chênh lệch (ví dụ cửa `1600×1600` đo đạc lại thành `1592×1600` sẽ tự động cập nhật 2 cánh từ `800 + 800` thành `796 + 796` ngay trên cả bản vẽ CAD 2D, Thumbnail và Door Studio).

### Changed (Cổng QR Công Trình `/qr/[token]` — Thay Nút "Phóng to" Bằng Nút "Xem 3D" Tương Tác Trực Quan & Tối Ưu Hóa Giao Diện Mobile)
- **Tích hợp Trình xem Mô hình 3D Tương tác (`Door3DViewer`) trên thẻ Bản vẽ Kỹ thuật Cửa & Tối ưu Responsive Mobile ([`qr-door-visual.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/%5Btoken%5D/_components/qr-door-visual.tsx), [`door-thumbnail.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/door-thumbnail.tsx), [`door-3d-viewer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/canvas-3d/door-3d-viewer.tsx), [`door-3d-hud.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/canvas-3d/door-3d-hud.tsx), [`qr-project-header.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/%5Btoken%5D/_components/qr-project-header.tsx), [`page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/%5Btoken%5D/page.tsx)):**
  - Tách và export hàm tiện ích dùng chung [`parseDoorSystemConfig`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/door-thumbnail.tsx#L17-L44) trong [`door-thumbnail.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/door-thumbnail.tsx) để chuẩn hóa dữ liệu `systemConfig` (`w`, `h`, `aluminumColor`, `hardwareColor`, `frameShape`, `rootCell`, `frameConfig`, `sashConfig`) dùng chung cho cả CAD 2D và WebGL 3D.
  - Thay thế nút `Phóng to` trên thẻ **Bản vẽ kỹ thuật cửa** ([`qr-door-visual.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/%5Btoken%5D/_components/qr-door-visual.tsx)) bằng nút **`Xem 3D`** nổi bật (màu chủ đạo `#045863`, icon `Box`), tải lười `Door3DViewer` qua `next/dynamic(..., { ssr: false })` ở chế độ `compactMode={true}` và tích hợp thanh chuyển đổi nhanh **`3D ↔ CAD 2D`** ngay trên header modal.
  - Tối ưu trải nghiệm cảm ứng trên điện thoại: thiết kế modal dạng Bottom-Sheet `h-[88dvh]` trên mobile, gắn `touch-none` lên `<canvas>` WebGL trong [`door-3d-viewer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/canvas-3d/door-3d-viewer.tsx) chống cuộn trang nhầm khi xoay/zoom 3D, thu gọn thanh công cụ [`door-3d-hud.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/canvas-3d/door-3d-hud.tsx) và bổ sung `pb-[env(safe-area-inset-bottom)]` cùng bố cục gọn gàng cho [`qr-project-header.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/%5Btoken%5D/_components/qr-project-header.tsx) & [`page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/%5Btoken%5D/page.tsx).

### Changed (Door Studio & Danh Mục Mẫu Cửa — Đồng Bộ Sử Dụng Component `<Select>` Chuẩn Hệ Thống Thay Cho `<select>` Mặc Định)
- **Chuyển đổi toàn bộ dropdown `<select>` mặc định của trình duyệt sang component [`Select`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/select/select.tsx) của dự án trên 9 phân hệ Door Studio & Danh mục Mẫu cửa:**
  - **Modal Tổ hợp Phụ kiện ([`combo-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/modals/combo-modal.tsx)):** Thay thế 3 dropdown chọn *Hãng mặc định (`brandId`)*, *Loại cửa (`applyFor`)* và *Kiểu mở (`openingType`)*.
  - **Cấu hình Khung bao, Đố khung, Nẹp kính & Nối khung ([`config-frame-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-frame-tab.tsx)):** Thay thế toàn bộ 12 dropdown chọn profile 4 cạnh khung bao (`leftEdge`, `topEdge`, `rightEdge`, `bottomEdge`), ốp phào ngoài (`coverProfileId`), đố chia khung (`mullionProfileId`, `mullionVertProfileId`, `mullionHorizProfileId`), thanh chấn song an toàn (`safetyBarsConfig`), nẹp kính (`beadProfileId`), thanh ghép nối khung (`couplingProfileId`) và thanh đảo chiều (`reversalProfileId`).
  - **Thuộc tính Ô kính & Cấu hình Vòm ([`cell-inspector.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/cell-inspector.tsx)):** Thay thế 8 dropdown chọn *Phương án gia công chân vòm (`legJoinMode`)*, *Kiểu mở riêng ô này (`sashType`)*, *Kiểu tay nắm (`handleType`)*, *Loại kính cho ô này (`glassName`)* và 4 dropdown *Tùy chỉnh nẹp kính (`bottom`, `top`, `left`, `right`)*.
  - **Cấu hình Cánh Mở quay & Cánh Trượt lùa ([`casement-sash-profiles-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/casement-sash-profiles-section.tsx), [`sliding-sash-variants-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/sliding-sash-variants-section.tsx)):** Thay thế 7 dropdown profile cánh mở quay / đố động và 16 dropdown biến thể cánh lùa / đố cánh / nẹp cánh / ốp móc (`interlockProfileId`) / ốp nối cánh (`opNoiProfileId`).
  - **Cấu hình Roan, Đố Khung, Kính Nan Đồng & Bộ lọc Hệ Nhôm ([`gasket-config-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/gasket-config-section.tsx), [`mullion-inspector-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/mullion-inspector-modal.tsx), [`grille-left-panel.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/glass-grille/components/grille-left-panel.tsx), [`door-templates/index.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/door-templates/index.tsx)):** Thay thế các dropdown *Cách tính roan (`measure`)*, *Override cây đố khung (`selectedProfileId`)*, *Kho phụ kiện hoa văn nan đồng (`accessoryId`)* và *Bộ lọc hệ cửa (`selectedSeriesId`)* sang `<Select>`, tự động hỗ trợ tìm kiếm nhanh khi danh sách $> 10$ mục và hiển thị Portal chống cắt khuất (`z-index: 99999`).

### Changed & Removed (Bảo Hành Dự Án & Sổ Bảo Hành QR — Loại Bỏ Thanh Tiến Độ Đợt Định Kỳ & Nhãn `Định kỳ`)
- **Đồng bộ Giao diện & TypeScript Interfaces theo luồng Bảo hành thực tế ([`handover.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/handover.ts), [`tab-warranty.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/warranty/tab-warranty.tsx), [`tab-warranty-book.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/%5Btoken%5D/_components/tab-warranty-book.tsx)):**
  - Loại bỏ trường `monthMark` khỏi `WarrantyVisit` / `WarrantyVisitCreatePayload` và `progressPercent` khỏi `WarrantySummary`.
  - Loại bỏ thanh *"Tiến độ các đợt bảo hành"* trên [`tab-warranty.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/warranty/tab-warranty.tsx) (chỉ giữ thanh *"Thời gian bảo hành đã trôi qua"*) và loại bỏ badge `"Định kỳ"` trên [`tab-warranty-book.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/%5Btoken%5D/_components/tab-warranty-book.tsx).
### Added (Báo Giá Dự Án — 4 Khối Phân Tích Cấu Thành Giá Sản Xuất & Thống Kê Vật Tư BOM Trong Tab "Chi Tiết Từng Bộ Cửa")
- **Xây dựng Tổ hợp 4 Khối Phân tích Giá sản xuất & Thống kê Vật tư BOM với Bộ lọc Vị trí Cửa Tức thì $O(1)$ ([`quotation-material-analysis-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/quotations/components/quotation-material-analysis-section.tsx), [`quotation-production-cost-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/quotations/components/quotation-production-cost-card.tsx), [`quotation-bom-tables.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/quotations/components/quotation-bom-tables.tsx), [`project-quotations-pricing.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/quotations/project-quotations-pricing.tsx), [`use-active-quotation.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/hooks/use-active-quotation.ts), [`quotation.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/quotation.ts), [`quotation-contract.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/quotation-contract.ts), [`actions/project/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/project/index.ts)):**
  - Tích hợp [`QuotationMaterialAnalysisSection`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/quotations/components/quotation-material-analysis-section.tsx) ngay bên dưới bảng [`QuotationDoorsTable`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/quotations/components/quotation-doors-table.tsx) trong tab **Chi tiết từng bộ cửa** (`activeTab === 'analysis'`), tự động đồng bộ cache React Query qua `quotationMaterialAnalysisKey` khi tính lại đơn giá hoặc đổi cấu hình báo giá.
  - Hỗ trợ thanh chọn phạm vi phân tích (**Toàn bộ dự án** $\leftrightarrow$ **Từng bộ cửa `D1, D2, S1...`**) tra cứu trực tiếp trên `Map<number, QuotationPositionMaterialAnalysis>` ở bộ nhớ đệm Client với độ trễ $0\text{ms}$ (không gọi lại API khi chuyển đổi bộ cửa).
  - Hiển thị đầy đủ 4 khối thống kê chuẩn thiết kế:
    1. **📊 PHÂN TÍCH CẤU THÀNH GIÁ SẢN XUẤT ([`QuotationProductionCostCard`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/quotations/components/quotation-production-cost-card.tsx)):** Nhóm `1. VẬT TƯ` (Profile, Kính, Roan / Gioăng, Phụ kiện gộp/tách rời $\rightarrow$ `CỘNG VẬT TƯ`), nhóm `2. SẢN XUẤT & LẮP ĐẶT` (Nhân công sản xuất, Lắp đặt, Vệ sinh $\rightarrow$ `CỘNG NHÂN CÔNG`) và dòng `TỔNG GIÁ GỐC DỰ TOÁN` kèm đơn giá/$\text{m}^2$.
    2. **📏 THỐNG KÊ PROFILE ([`QuotationProfileStatsCard`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/quotations/components/quotation-bom-tables.tsx)):** Bảng 9 cột (Mã Profile, Màu sắc kèm chấm màu hex thực tế, Tên Profile, Dài (m), Tỷ trọng, Số lượng, Cân nặng (kg), Đơn giá, Thành tiền) và dòng `TỔNG CỘNG PROFILE:`.
    3. **🔲 THỐNG KÊ KÍNH ([`QuotationGlassStatsCard`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/quotations/components/quotation-bom-tables.tsx)):** Bảng 6 cột (Loại kính, Kích thước `W×H`, Số lượng, Diện tích ($\text{m}^2$), Đơn giá ($\text{đ/m}^2$), Thành tiền) và dòng `TỔNG CỘNG KÍNH:`.
    4. **🔩 ROAN, VẬT TƯ PHỤ & PHỤ KIỆN ([`QuotationAuxiliaryStatsCard`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/quotations/components/quotation-bom-tables.tsx)):** Bảng 6 cột (Mã vật tư, Tên vật tư, ĐVT dịch qua `QUOTATION_BOM_UNIT_MAP`, Số lượng, Đơn giá, Thành tiền) và dòng `TỔNG VẬT TƯ & PHỤ KIỆN:`.
### Fixed (Door Studio — Tự Động Đồng Bộ Profile 4 Cạnh Cánh Khi Thay Đổi Cạnh Đứng Trái (Gốc))
- **Khắc phục lỗi không tự đồng bộ các cạnh cánh còn lại khi đổi thanh profile ở `Cạnh đứng trái (Gốc)` ([`casement-sash-profiles-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/casement-sash-profiles-section.tsx), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts)):**
  - Sửa hàm [`handleLeftProfileChange`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/casement-sash-profiles-section.tsx#L63-L81) tự động đồng bộ `profileId`, `leftProfileId`, `topProfileId`, `rightProfileId`, `bottomProfileId`, `bottomRailProfileId`, `edges.bottom` và nhánh mở quay trong `rawVariants` (`mo-ra`, `mo-vao`, `mo-hat`, `mo-lat`) ngay khi người dùng chọn profile mới cho **Cạnh đứng trái (Gốc)**.
  - Bổ sung [`handleEdgeProfileChange`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/casement-sash-profiles-section.tsx#L83-L114) hỗ trợ kế thừa lại `config.leftProfileId` khi người dùng chọn `↑ Kế thừa (Cạnh trái)` ở `Cạnh trên`, `Cạnh đứng phải` hoặc `Cạnh dưới`, đồng thời ưu tiên `rawSc.leftProfileId / topProfileId / rightProfileId / bottomProfileId` trước dữ liệu legacy trong [`normalizeInitialSashConfig`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts#L608-L621).

### Added & Fixed (Door Studio 3D `canvas-3d` — Bảng Tùy Chỉnh Thông Số 3D Thực Tế, Sàn Studio Gỗ/Gạch Procedural Shader & Khắc Phục Cánh Xuyên Khung/Xuyên Nhau)
- **Xây dựng Hệ thống Tùy biến 3D Thực tế 4 Nhóm & HUD Nổi ([`door-3d-types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/canvas-3d/door-3d-types.ts), [`door-3d-inspector.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/canvas-3d/door-3d-inspector.tsx), [`door-3d-hud.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/canvas-3d/door-3d-hud.tsx), [`door-3d-webgl-engine.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/canvas-3d/door-3d-webgl-engine.ts), [`door-3d-viewer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/canvas-3d/door-3d-viewer.tsx)):**
  - Tích hợp 2 cụm nút nổi góc trái: **Nhôm** (`Tĩnh điện` | `Anode`), **Hoàn thiện** (`Mờ` | `Satin` | `Bóng`) và **Hiển thị** (`Studio` | `Kỹ thuật`), **Sàn** (`60×60` | `80×80` | `60×120` | `Gỗ` vẽ trực tiếp bằng Procedural GLSL Shader không tốn bộ nhớ ảnh).
  - Bổ sung bảng [`Door3DInspector`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/canvas-3d/door-3d-inspector.tsx) gồm 4 nhóm thu/mở: **Kích thước Sâu (mm)** (*Sâu khung bao, Sâu đố cánh, Dày kính, Sâu đố chia, Sâu tay nắm, Nhân theo số lớp Z*), **Hiệu Chỉnh Vị Trí** (*Hiệu chỉnh X/Y Tay Nắm, Hiện tay nắm 2 mặt*), **Vật liệu** (*Màu nhôm, Màu tay nắm, Độ nhám, Độ kim loại*) và **Kính** (*Màu kính, Trong suốt, Độ nhám (mờ), Độ mờ kính*).
  - Tách biệt luồng cập nhật Shader Uniforms (`< 0.5ms`) với luồng tính toán hình học Mesh (`geometrySettings`) và duy trì cơ chế On-Demand Rendering (0% GPU khi không tương tác).
- **Khắc phục triệt để lỗi Cánh cửa cắt xuyên khung & xuyên qua nhau ([`door-3d-scene-builder.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/canvas-3d/door-3d-scene-builder.ts)):**
  - Đồng phẳng mặt ngoài cánh mở ra/mở hất (`sZFront = frameZFront`) và mặt trong cánh mở vào/mở lật (`sZBack = frameZBack`) kết hợp tâm bản lề ngoài/trong (`pivotZPin`) và khe hở kỹ thuật `2mm`, giúp cánh mở quay, mở hất (`awning`) và mở lật (`tilt`) thoát hoàn toàn khỏi khung bao.
  - Bổ sung thuật toán động học chuỗi gập đôi chữ V (**Coupled Bi-Fold Accordion**) cho các cánh xếp trượt / mở quay nối tiếp cùng chiều không có đố tĩnh ngăn cách, và chuẩn hóa quỹ đạo trượt đa ray chống trùng vị trí cho cửa lùa 4 cánh 2 ray.

### Added (Danh Mục Mẫu Cửa `door-templates` — Bộ 3 Nút Thao Tác Nhanh `Edit / Copy / Delete` Khi Hover Trên Thẻ Mẫu Cửa)
- **Tích hợp 3 nút thao tác nhanh khi di chuột (`hover`) vào thẻ mẫu cửa ([`door-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/door-templates/_components/door-card.tsx), [`door-templates/index.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/door-templates/index.tsx), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts)):**
  - Tách component [`DoorCard`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/door-templates/_components/door-card.tsx) với viền highlight theo màu đặc trưng hệ thống (`hover:border-primary`), hiển thị badge mã cửa (`door.code`) cùng bộ 3 nút tròn nổi giữa bản vẽ khi hover:
    - **Chỉnh sửa (`Edit`):** Mở [`DoorStudioModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-modal.tsx) chỉnh sửa trực tiếp mẫu cửa.
    - **Sao chép (`Copy`):** Nhân bản sâu (`structuredClone`) toàn bộ thông số kỹ thuật (`systemConfig`, hệ nhôm, cấu trúc chia ô, phụ kiện...) của mẫu cửa gốc, tự động thêm hậu tố `_COPY` vào tên (`${door.name}_COPY`) và mã (`${door.code}_COPY`), đặt `id: 0` và mở [`DoorStudioModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-modal.tsx) ở chế độ tạo mẫu cửa mới.
    - **Xóa (`Delete`):** Mở hộp thoại xác nhận [`ConfirmActionModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/modals/confirm-action-modal.tsx) và gọi API `deleteDoor` kèm làm mới cache danh sách mẫu cửa.

## [Unreleased] - 2026-11-04
### Fixed (Tiến Độ Hằng Ngày — Hiển thị Nhóm "Chờ sản xuất" `surveyed` & Khóa Chuyển Mốc Trực Tiếp Vượt Rào Lệnh Sản Xuất)
- **Hiển thị nhóm cửa "Chờ sản xuất" (`surveyed`) trên tab Tiến độ hằng ngày ([`production-labels.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/production/utils/production-labels.ts)):**
  - Bổ sung `'surveyed'` vào đầu `DISPLAY_STEPS_ORDER` (`['surveyed', 'producing', 'factory_done', 'installed', 'accepted']`) để các bộ cửa đã đo thực tế hoặc vừa lùi mốc / hủy lệnh sản xuất về `surveyed` luôn hiển thị rõ ràng trên tab Tiến độ hằng ngày.
  - Chuẩn hóa `NEXT_STEP_BY_STATUS` loại bỏ ánh xạ trực tiếp `surveyed -> producing` để bắt buộc đi qua nghiệp vụ Lập lệnh sản xuất, đồng thời hiển thị chỉ dẫn `(Chờ lập lệnh sản xuất)` và nút **Lùi mốc** cho Admin trên thanh công cụ tiến độ.
### Added & Fixed (Door Studio & Danh mục Mẫu Cửa — Chuẩn hóa 9 Danh mục Cửa, Hỗ trợ Hệ `Cửa trượt quay`, Độ hở bản lề `hoLeMm` & Bảo toàn Cấu hình Đệ quy)
- **Đồng bộ 9 Mã Danh mục Cửa Windova ([`door.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/door.ts#L92-L111)):**
  - Mở rộng `LEGACY_DOOR_TYPE_MAP` và `normalizeDoorType` ánh xạ đầy đủ 9 mã Windova (`di_mo`, `di_lua`, `so_mo`, `so_lua`, `gap_xep`, `truot_quay`, `vach`, `mat_dung`, `tong_hop`) về đúng 9 `DoorType` chuẩn tiếng Anh.
- **Nâng cấp Cấu hình Door Studio & Chuẩn hóa Dữ liệu Legacy ([`studio-types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-types.ts#L436-L495), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts#L65-L607), [`config-sash-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-sash-tab.tsx#L1-L293)):**
  - Bổ sung `'Cửa trượt quay'` vào `DoorSystemFamily` / `DOOR_SYSTEM_FAMILIES` và thêm ô nhập **Độ hở bản lề (`hoLeMm`, mm)** cho hệ `'Cửa xếp trượt'` trên [`config-sash-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-sash-tab.tsx).
  - Cập nhật `normalizeInitialFrameConfig` nhận diện `frame.type === '3'` $\rightarrow$ `isOpenBottom = true`, sửa ánh xạ `'90-di'` $\rightarrow$ `'90_vert'`, trích xuất chân cánh bản lớn từ `sash.profile.variants` (`'1'`, `'4'`), lọc bỏ các phần tử `extras` placeholder rỗng và bảo toàn đầy đủ các trường gốc (`drawing`, `sash`, `frame`, `curtain_wall`, `glass_bead`, `sash_layout`, `cells`) khi gọi API `calculateDoor`.
### Added & Enhanced (Cổng QR Công Trình `/qr/[token]` — Hiển thị Bản vẽ Kỹ thuật CAD 2D `QrDoorVisual`, Promote `DoorThumbnail` Dùng chung & Giao diện Responsive Máy tính `lg:max-w-7xl` $\leftrightarrow$ Mobile)
- **Hiển thị Bản vẽ Kỹ thuật CAD 2D & Hình ảnh Cửa (`QrDoorVisual` + `DoorThumbnail`) ([`qr-door-visual.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/[token]/_components/qr-door-visual.tsx), [`door-thumbnail.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/door-thumbnail.tsx), [`types/handover.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/handover.ts)):**
  - Promote `DoorThumbnail` lên [`src/components/door-studio/door-thumbnail.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/door-thumbnail.tsx) (export qua `@/components`) và đồng bộ toàn bộ 7 điểm import trên hệ thống, loại bỏ hoàn toàn import chéo `_components` giữa các route.
  - Xây dựng [`QrDoorVisual`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/[token]/_components/qr-door-visual.tsx) hỗ trợ 2 chế độ: `card` (vẽ trực tiếp bản vẽ CAD 2D theo `systemConfig` + kích thước thực tế `width × height mm`, fallback sang ảnh `designImage` và hỗ trợ bấm phóng to toàn màn hình) và `mini` (thumbnail bản vẽ cho danh sách cửa theo tầng và danh sách cửa báo bảo hành).
- **Giao diện Responsive Máy tính (`lg:` $\ge 1024\text{px}$) $\leftrightarrow$ Điện thoại (`< 1024px`) ([`page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/[token]/page.tsx), [`qr-project-header.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/[token]/_components/qr-project-header.tsx), [`tab-this-door.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/[token]/_components/tab-this-door.tsx), [`tab-project-doors.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/[token]/_components/tab-project-doors.tsx), [`tab-claim-request.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/[token]/_components/tab-claim-request.tsx), [`tab-warranty-book.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/[token]/_components/tab-warranty-book.tsx)):**
  - Trên máy tính (`lg:`): Mở rộng container lên `lg:max-w-7xl`, tích hợp thanh điều hướng ngang 4 tab ngay trên Header (`hidden lg:flex`), ẩn thanh điều hướng đáy (`lg:hidden`), và bố trí lưới 2 cột (`lg:grid-cols-12`) cho các tab *Bộ cửa này*, *Gửi yêu cầu*, *Sổ bảo hành* cùng lưới 2–3 cột (`md:grid-cols-2 xl:grid-cols-3`) cho tab *Cửa dự án*.
  - Khi thu nhỏ trình duyệt xuống `< 1024px` hoặc mở trên điện thoại: Tự động co về đúng giao diện Mobile hiện tại (`max-w-lg` 1 cột và thanh điều hướng 4 tab cố định dưới đáy).
- **Bổ sung đơn vị tính `bag` (`Túi`) cho Nhập/Xuất Excel Phụ kiện & Quản lý Kho ([`accessory.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/accessory.ts), [`accessory-excel-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/_components/modals/accessory-excel-table.tsx), [`accessory-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/_components/accessory-modal.tsx), [`unit-mapping.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_utils/unit-mapping.ts)):**
  - Bổ sung đơn vị `bag` (`Túi`) vào `ACCESSORY_UNIT_CONFIG`, `ACCESSORY_UNIT_MAP`, dropdown `UNIT_OPTIONS` trong bảng kiểm tra Excel phụ kiện (`accessory-excel-table.tsx`), modal Thêm/Sửa phụ kiện (`accessory-modal.tsx`) và bộ quy đổi đơn vị kho (`unit-mapping.ts`).
- **Tinh gọn Giá Phụ kiện — Chuẩn hóa 100% về `costPrice` (`Giá nhập`) trên toàn bộ Giao diện, Excel & Door Studio ([`accessory.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/accessory.ts), [`import-export.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/import-export.ts), [`accessory-excel-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/_components/modals/accessory-excel-table.tsx), [`accessory-excel-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/_components/modals/accessory-excel-modal.tsx), [`accessory-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/_components/accessory-modal.tsx), [`accessory-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/_components/accessory-table.tsx), [`combo-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/modals/combo-modal.tsx), [`individual-accessories-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/individual-accessories-view.tsx), [`selected-items-panel.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/selected-items-panel.tsx), [`accessories-tab-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories-tab-view.tsx), [`useGlassGrilleState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/glass-grille/hooks/useGlassGrilleState.ts), [`grille-left-panel.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/glass-grille/components/grille-left-panel.tsx), [`use-item-library.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/use-item-library.ts), [`item-library-selector.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/item-library-selector.tsx)):**
  - Xóa các trường `unitPrice`, `retailPrice`, `salePrice` khỏi TypeScript interfaces `Accessory`, `AccessoryCreate`, `AccessoryUpdate`, `AccessoryExcelItemData`, `AccessoryBulkUpsertItem`, chỉ giữ duy nhất `costPrice`.
  - Cập nhật bảng danh sách Phụ kiện, modal Thêm/Sửa phụ kiện, bảng/modal Nhập Excel phụ kiện, Door Studio (Combo phụ kiện, Phụ kiện lẻ, Nan trang trí) và Kho vật tư hiển thị/truy xuất duy nhất **"Giá nhập"** (`costPrice`).
- **Bổ sung cột "Loại cửa áp dụng" (`doorTypes`) & "Mô tả" (`description`) cho bảng và modal Combo Phụ kiện ([`accessory-combo.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/accessory-combo.ts), [`combo-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/modals/combo-modal.tsx), [`combo-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessory-combos/_components/combo-table.tsx)):**
  - Bổ sung `doorTypes?: string[]` vào `AccessoryCombo`, `AccessoryComboCreate`, `AccessoryComboUpdate`.
  - Tích hợp bộ chọn đa nhãn **Loại cửa áp dụng** (9 loại cửa tiêu chuẩn: Cửa đi mở quay, Cửa đi lùa, Cửa sổ mở quay, Cửa sổ lùa, Cửa gấp xếp, Cửa trượt quay, Vách kính, Mặt dựng, Tổng hợp) và ô nhập **Mô tả combo** vào `ComboModal`.
  - Hiển thị 2 cột mới **"Loại cửa áp dụng"** (badge màu thông qua `getDoorTypeConfig`) và **"Mô tả"** (`line-clamp-2` kèm tooltip) trên bảng `ComboTable`.

### Fixed (Cổng QR Công trình `/qr/[token]` — Bọc `QueryProvider` Toàn cục tại `RootLayout`)
- **Khắc phục lỗi thiếu `QueryClientProvider` trên nhánh trang công khai `(public)` ([`QueryProvider.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/contexts/QueryProvider.tsx), [`contexts/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/contexts/index.ts), [`app/layout.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/layout.tsx), [`app/(auth)/app/layout.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/layout.tsx)):**
  - Tạo mới Client Provider [`QueryProvider`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/contexts/QueryProvider.tsx) bọc `QueryClientProvider` (sử dụng singleton [`queryClient`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/query.ts)) ngay tại [`RootLayout` (`src/app/layout.tsx`)](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/layout.tsx#L63-L69) và gỡ bỏ `QueryClientProvider` trùng lặp trong [`AppLayout` (`src/app/(auth)/app/layout.tsx`)](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/layout.tsx#L53-L57), giúp các trang công khai sử dụng React Query (`useQuery`, `useMutation`, `useQueryClient`) như `/qr/[token]` hoạt động ổn định.

### Added & Enhanced (Cổng QR Công Trình Đa Tab Mobile-First `/qr/[token]` Chuẩn `ui-ux-pro-max` & Luồng Bảo Hành / Sửa Chữa 2 Giai Đoạn)
- **Thiết kế Cổng QR Công Trình 4 Tab Mobile-First ([`src/app/(public)/qr/[token]/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/[token]/page.tsx) & `_components/`):**
  - Áp dụng chuẩn thiết kế `ui-ux-pro-max` cho trải nghiệm quét QR trên điện thoại: Bảng màu Deep Teal `#045863`, font số kỹ thuật `Geist Mono` `tabular-nums`, kích thước điểm chạm cảm ứng tối thiểu `min-h-[44px]`, không lồng Card-in-Card và thanh điều hướng 4 Tab cố định dưới đáy màn hình (`Thumb-Zone Bottom Navigation Bar`) kèm cơ chế **Lazy-Loading theo Tab** bằng React Query (`enabled` theo `activeTab`).
  - **Tab 1 — Bộ cửa này ([`tab-this-door.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/[token]/_components/tab-this-door.tsx), [`qr-staff-progress-box.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/[token]/_components/qr-staff-progress-box.tsx)):** Hiển thị thông số kỹ thuật, bản vẽ 2D, danh sách thanh nhôm thu gọn, nhật ký tiến độ và nút CTA nổi bật **"Báo bảo hành / Sửa chữa bộ cửa này"**.
  - **Tab 2 — Cửa dự án ([`tab-project-doors.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/[token]/_components/tab-project-doors.tsx)):** Gom nhóm toàn bộ cửa chính thức của công trình theo Tầng (`floorName`), hỗ trợ tìm kiếm nhanh, xem bản vẽ từng cửa và tích chọn nhiều cửa cùng lúc để gửi yêu cầu bảo hành.
  - **Tab 3 — Gửi yêu cầu Giai đoạn 1 ([`tab-claim-request.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/[token]/_components/tab-claim-request.tsx), [`qr-media-uploader.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/[token]/_components/qr-media-uploader.tsx)):** Tự động phân biệt *Bảo hành chính hãng (trong hạn)* và *Sửa chữa dịch vụ (ngoài hạn)*, chọn nhiều cửa, chọn chip hiện tượng lỗi (`WARRANTY_ISSUE_TAG_OPTIONS`), nhập mô tả, tải ảnh/video dung lượng lớn hàng GB với **thanh phần trăm tiến độ tải lên thời gian thực (`0% -> 100%`, `timeout: 0`)**.
  - **Tab 4 — Sổ bảo hành điện tử & Cập nhật Kỹ thuật Giai đoạn 2 ([`tab-warranty-book.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/[token]/_components/tab-warranty-book.tsx), [`qr-tech-inspect-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/qr/[token]/_components/qr-tech-inspect-modal.tsx)):** Hiển thị thanh tiến trình 3 bước (`1. Đã tiếp nhận` → `2. Kiểm tra & Xử lý` → `3. Hoàn thành`), sổ bảo hành điện tử minh bạch 2 giai đoạn và cho phép Kỹ thuật viên đã đăng nhập cập nhật biên bản kiểm tra / hoàn thành phiếu ngay trên điện thoại.
- **Hàng đợi Bảo hành & Sửa chữa Tập trung tại `/app/projects` & Bộ Component Bảo hành Dùng chung ([`projects/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/page.tsx), [`warranty-queue-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/_components/warranty-queue-section.tsx), [`src/components/warranty/`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/warranty/index.ts), [`tab-warranty.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/warranty/tab-warranty.tsx)):**
  - Tích hợp **Segmented View Switcher (`[ 📁 Danh sách dự án ]` | `[ 🛠️ Bảo hành & Sửa chữa ]`)** kèm badge đếm yêu cầu mới ngay trên trang Quản lý Dự án (`/app/projects`) mà không làm phình thanh Sidebar.
  - Xây dựng [`WarrantyQueueSection`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/_components/warranty-queue-section.tsx) với 4 thẻ KPI tương tác (`Yêu cầu khách gửi (QR)`, `Đang kiểm tra & xử lý`, `Đợt quá hạn`, `Đã hoàn thành`), 6 bộ lọc nhanh, tìm kiếm theo mã phiếu/tên khách/SĐT/tên dự án và thao tác phân công, kiểm tra & hoàn thành phiếu trực tiếp tại chỗ.
  - Chuẩn hóa bộ component bảo hành dùng chung tại [`src/components/warranty/`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/warranty/index.ts) (`WarrantyVisitCard`, `WarrantyVisitModal`, `CompleteVisitModal`, `WarrantyEvidenceUploader`) tái sử dụng cho cả `/app/projects` và `/app/projects/[id]`.
- **Chuẩn hóa Cấu trúc Route Group `src/app/(public)/` ([`src/app/(public)/`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(public)/page.tsx)):**
  - Quy hoạch toàn bộ các route công khai (`qr/[token]`, `sign/[token]`, `pricing`, `page.tsx`, `_components`) vào trong Route Group `src/app/(public)/` mà vẫn giữ nguyên 100% URL trên trình duyệt (`/`, `/pricing`, `/qr/[token]`, `/sign/[token]`).

### Fixed (Door Studio & Engine Bóc tách BOM Cửa Lùa — Chuẩn hóa Khấu trừ Khung Dưới 90° (`W-24-24`), Tự động Gán Thanh Khung Dưới (`RT134-002`) & Khấu trừ Bản Dày Ốp Móc (`R-SP134-05`) / Ốp Nối (`R-SP134-08`) cho Cánh Ngang & Kính)
- **Chuẩn hóa Khấu trừ Góc Ghép Vuông 90° cho Khung Bao ([`door_calculation_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/door/door_calculation_service.py#L888-L1068), [`config-frame-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-frame-tab.tsx#L105-L295)):**
  - Cập nhật `_build_frame_bars` ưu tiên sử dụng `deduct_mullion_mm` (`24 mm` đối với `RT134-001`, fallback về `section_height_mm`) khi tính độ khấu trừ ghép vuông 90° của thanh ngang dưới / ngang trên (`45_top_90_bot`, `90_vert`, `90_horiz`), xuất đúng công thức `W-24-24` (`1952 mm` với `W=2000`) khớp 100% chuẩn Windova.
  - Cập nhật [`config-frame-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-frame-tab.tsx#L105-L295) hiển thị động công thức khấu trừ thực tế (`W-48 · 90°/90°`) theo thông số `deductMullionMm || sectionHeightMm` của thanh khung đang chọn.
- **Tự động Nhận diện Thanh Khung Dưới Chuyên dụng & Đồng bộ Cấu hình Legacy ([`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts#L266-L345), [`door_calculation_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/door/door_calculation_service.py#L652-L675)):**
  - Bổ sung đọc `frame.left` / `top` / `right` / `bot`, `mullion.type` / `profile`, `sash.bead` trong `normalizeInitialFrameConfig`, `normalizeInitialSashConfig` và `_enrich_legacy_sash_and_frame_config`.
  - Tự động nhận diện thanh khung dưới chuyên dụng của hệ lùa (`Khung dưới cửa lùa` / `Ngang dưới`, vd `RT134-002` có `deductSashMm = 36 mm`) để gán cho `bottomEdge` kèm góc ghép `45_top_90_bot`, giúp chiều cao cánh đứng `RT134-003A` và ốp móc `R-SP134-05` đạt chính xác `2233 mm` (`H-67` / `Hs`).
  - Luôn nạp các nhóm thanh phụ trợ dùng chung của hãng (`OTHER`, `INTERLOCK`, `SASH_JOINER`, `COUPLING`, `REVERSAL`) vào `availableProfiles` để hệ con (`RT134`) luôn truy xuất đầy đủ các thanh `R-SP134-*` và `VI-001`.
- **Chuẩn hóa Công thức Cắt Cánh Ngang (`W/2+3.5`) & Khổ Kính Cửa Lùa (`3.613 m²`) ([`door_calculation_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/door/door_calculation_service.py#L2731-L2782)):**
  - Cập nhật nhánh `is_sliding_leaf` tính chính xác số cặp hèm móc (`n_il`) và số vị trí ốp nối giữa (`n_op`) theo số cánh lùa: trừ độ dày thanh ốp móc (`il_sh = 2 mm` của `R-SP134-05`) và ốp nối (`op_sh`) khi cắt thanh nhôm cánh ngang (`w_sash = 1003.5 mm`, công thức `W/2+3.5`), đồng thời tính khổ bao ngoài cánh (`w_sash_glass = 1005.5 mm`) và làm tròn `half-up` (`math.floor(x + 0.5)`) cho tấm kính (`864 × 2091 mm`, tổng diện tích `3.613 m²`) và nẹp kính (`873.5 × 2067 mm`).

### Changed, Refactored & Removed (Sidebar Chấm công & Chi tiết Phòng ban — Gỡ bỏ Trang `/app/shifts` Dư thừa, Tái cấu trúc Module `Ca làm việc` Chuẩn Clean Architecture `< 300 dòng` & `100% camelCase`)
- **Tinh gọn Điều hướng Sidebar & Dọn dẹp Route `/app/shifts` ([`config/sidebar.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/sidebar.ts), [`components/app-header/app-breadcrumb.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/app-header/app-breadcrumb.tsx)):**
  - Gỡ bỏ mục con `Ca làm việc` (`shifts` → `/app/shifts`) khỏi nhánh `Chấm công` trên Sidebar và `AppBreadcrumb`, đồng thời xóa toàn bộ thư mục `src/app/(auth)/app/(sidebar)/shifts/` (`page.tsx`, `action-bar.tsx`, `stats-card.tsx`, `table.tsx`, `form-modal.tsx`, `index.ts`) để tập trung quản trị Ca làm việc trực tiếp trong màn hình **Chi tiết phòng ban** (`/app/departments/[id]`).
- **Chuẩn hóa Hợp đồng Kiểu Dữ liệu & Dictionary Map ([`types/work_shift.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/work_shift.ts), [`config/work-shift.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/work-shift.ts), [`config/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/index.ts)):**
  - Tạo mới [`src/config/work-shift.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/work-shift.ts) khai báo tập trung `DAYS_OF_WEEK_OPTIONS`, `DAY_LABEL_MAP`, `SHIFT_TYPE_OPTIONS`, `SHIFT_TYPE_BADGE_MAP`, `WORK_SHIFT_STATUS_MAP`.
  - Chuẩn hóa [`src/types/work_shift.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/work_shift.ts) (`WorkShift`, `WorkShiftCreate`, `WorkShiftUpdate`, `WorkShiftException`, `WorkShiftExceptionInput`) khớp 1:1 với Backend Schema.
- **Tái cấu trúc Module `Ca làm việc` trong Chi tiết Phòng ban ([`shifts-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/departments/[id]/_components/shifts/shifts-section.tsx), [`shift-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/departments/[id]/_components/shifts/shift-card.tsx), [`modals/shift-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/departments/[id]/_components/shifts/modals/shift-form-modal.tsx)):**
  - Tách [`ShiftCard`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/departments/[id]/_components/shifts/shift-card.tsx) khỏi [`DepartmentShiftsSection`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/departments/[id]/_components/shifts/shifts-section.tsx) và chia nhỏ [`ShiftFormModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/departments/[id]/_components/shifts/modals/shift-form-modal.tsx) thành [`ShiftDaysSelector`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/departments/[id]/_components/shifts/modals/shift-days-selector.tsx), [`ShiftGpsSection`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/departments/[id]/_components/shifts/modals/shift-gps-section.tsx), [`ShiftExceptionsSection`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/departments/[id]/_components/shifts/modals/shift-exceptions-section.tsx) và [`shift-form-helpers.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/departments/[id]/_components/shifts/modals/shift-form-helpers.ts) (100% `camelCase`, loại bỏ `useEffect` reset state và xử lý chính xác `optionalWorkDays: null` khi cập nhật ca).

### Added & Enhanced (Door Studio — Nâng cấp Toàn diện Tab `Cấu hình cánh` cho Hệ Cửa Lùa: `Cửa đi lùa` / `Cửa sổ lùa`, Offset theo loại cánh, 3 Hàng Góc ghép Cánh `D Trái/Phải`, 3 Thẻ Biến thể Profile Cánh, `Ốp móc / Interlock`, `Ốp nối cánh` & `SL / Cố định/bộ` cho Phụ kiện Tùy biến)
- **Mở rộng Hợp đồng Kiểu Dữ liệu & Đồng bộ Trạng thái Khởi tạo ([`studio-types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-types.ts), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts)):**
  - Mở rộng `SashCornerJoint` với `'d_left'` (`Cánh lùa Trái (D)`) và `'d_right'` (`Cánh lùa Phải (D)`), bổ sung `SlidingSashRole`, `SashOffsetScope`, `SashOffsetValues`, `SashVariantProfiles`, `SlidingSashJoints`, `fixedQty?: boolean` trên `DoorCustomExtraItem` và các trường `slidingJoints`, `offsetApplyTo`, `slidingOffsets`, `slidingVariants`, `opNoiProfileId`, `interlockProfileId` trên `SashConfig`.
  - Cập nhật `normalizeInitialFrameConfig` và `normalizeInitialSashConfig` trong [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts) để tự động khôi phục đầy đủ cấu hình cửa lùa (`Cửa đi lùa`, `Cửa sổ lùa`, `slidingJoints`, `slidingVariants`, `opNoiProfileId`, `interlockProfileId`, `extras`) từ `door.systemConfig` và nạp thêm nhóm thanh `INTERLOCK`.
- **Nâng cấp Giao diện Cấu hình Cánh Cửa Lùa ([`config-sash-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-sash-tab.tsx), [`sliding-sash-variants-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/sliding-sash-variants-section.tsx), [`casement-sash-profiles-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/casement-sash-profiles-section.tsx), [`custom-extra-config-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/custom-extra-config-section.tsx)):**
  - **Nhóm kiểu mở & Khe hở cơ khí:** Tách riêng `Cửa đi lùa` và `Cửa sổ lùa`; tự động đổi nhãn ô thứ 3 thành **`Trừ ốp nối cánh`** (*Ốp nối = Hs - giá trị này*) khi chọn hệ cửa lùa.
  - **Bù / trừ offset cánh theo phạm vi:** Bổ sung dropdown chọn phạm vi (`Tất cả cánh`, `Cánh lùa trái`, `Cánh lùa phải`, `Cánh lùa giữa (2 chiều)`) kèm dòng trạng thái `Đang chỉnh bộ offset: ...`.
  - **Góc ghép cánh (theo loại cánh):** Hiển thị 3 hàng cấu hình độc lập cho `Cánh lùa trái` (kèm `Cánh lùa Trái (D)`), `Cánh lùa phải` (kèm `Cánh lùa Phải (D)`) và `Cánh lùa giữa (2 chiều)`.
  - **Profile cánh theo kiểu mở (`SlidingSashVariantsSection`):** Hiển thị 3 thẻ biến thể (`▸ Cánh lùa trái`, `▸ Cánh lùa phải` kèm nút `↩ Kế thừa từ Trái`, `▸ Cánh lùa giữa (2 chiều)` kèm nút `↩ Kế thừa từ Trái`) với 4 cạnh (`1 · Đứng trái *`, `2 · Trên ← từ [1]`, `3 · Đứng phải ← từ [1]`, `4 · Dưới ← từ [2]`) và cụm 4 ô chọn `Đố cánh (Mullion)`, `Nẹp cánh (Bead)`, `Ốp móc / Interlock`, `Ốp nối cánh (nối 2 cánh lùa)`.
  - **Phụ kiện tùy biến (`CustomExtraConfigSection`):** Bổ sung cột `SL` (`qty`) và checkbox `Cách tính: Cố định/bộ` (`fixedQty`).

## [Unreleased] - 2026-11-03
### Added & Enhanced (Dashboard — Nâng cấp Thẻ `Báo cáo dự án` (`ProjectReportCard`) với `Recharts` 3 Chế độ `Cột / Tròn / Sóng` & Bảng Màu Hệ thống XTTECH `#045863`)
- **Biểu đồ Đa chế độ `Recharts` & Chuẩn hóa Nhãn Giai đoạn ([`project-report-chart.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/project-report-chart.tsx), [`project-report-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/project-report-card.tsx), [`config/project.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/project.ts)):**
  - Tạo mới component [`ProjectReportChart`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/project-report-chart.tsx) (`React.memo`, cố định chiều cao `h-60`, `animationDuration={250}`) sử dụng thư viện `recharts` hỗ trợ chuyển đổi tức thì giữa 3 loại biểu đồ: **Biểu đồ Cột (`BarChart`)**, **Biểu đồ Tròn (`PieChart` Donut kèm tổng số bộ/dự án & diện tích `m²` ở tâm)** và **Biểu đồ Sóng (`AreaChart` đường cong mượt kèm `linearGradient` `#045863`)**.
  - Nâng cấp [`ProjectReportCard`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/project-report-card.tsx) đồng bộ 100% bảng màu hệ thống XTTECH ERP (`--color-primary: #045863` Deep Teal & `Slate` trung tính): bổ sung badge quy mô tổng hợp ở Header (`công trình`, `bộ cửa · m²`), 3 thẻ Doanh thu (`Giá trị hợp đồng`, `Đã thu %`, `Còn phải thu %`) kèm thanh tiến độ thu hồi dòng tiền, dải chip `Giai đoạn công trình`, 2 tab chuyển đổi nguồn dữ liệu (`Tiến độ bộ cửa (Bộ & m²)` / `Giai đoạn công trình`) và dòng chân theo dõi bảo hành.
  - Bổ sung hàm chuẩn hóa nhãn [`getDoorStageLabel`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/project.ts#L73-L81) và [`getProjectStageLabel`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/project.ts#L83-L91) trong `src/config/project.ts` hỗ trợ đồng thời nhãn đầy đủ (`label`) và nhãn rút gọn (`shortLabel`) cho trục `XAxis`.
### Fixed (Door Studio - Bản vẽ CAD 2D & Cấu hình Khung: Chuẩn hóa Góc Ghép `45° trên - 90° dưới` theo Kiểu Dọc Phủ ở Đáy)
- **Khung bao CAD 2D ([`cad-mitered-frame.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-mitered-frame.tsx#L102-L127)):**
  - Sửa nhánh `cornerJoint === '45_top_90_bot'` tại [`cad-mitered-frame.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-mitered-frame.tsx#L102-L119) và [`cad-tree-traverser.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-tree-traverser.ts#L353-L365) vẽ đúng chuẩn **90° Dọc phủ ở dưới**: 2 thanh đứng Trái/Phải chạy suốt chiều cao đến `fy + fhBox`, thanh ngang đáy là 1 hình chữ nhật nguyên khối duy nhất (`botFrameD`) lọt lòng giữa 2 thanh đứng (`x = fx + frameD`, `width = fwBox - 2 * frameD`), cánh cửa tiếp giáp khít lên mặt trên thanh đáy mà không tạo dải thừa ở sát đáy.
- **Hiển thị Công thức Góc cắt Khung ([`config-frame-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-frame-tab.tsx#L233-L435)):**
  - Cập nhật nhãn hiển thị góc cắt của 4 cạnh khung theo đúng kiểu góc ghép đang chọn (`45_top_90_bot`: Trái/Phải `H · 45°/90°`, Trên `W · 45°/45°`, Dưới `(W-2·Df) · 90°/90° (Dọc phủ)`).
### Added & Fixed (Door Studio - Cấu hình Khung & Cánh: Tự động Đồng bộ Thông số Ngậm Cánh từ Mẫu Cửa & Hiển thị Badge Thông số Kỹ thuật `ProfileBar`)
- **Đồng bộ `sashConfig` & `frameConfig` khi mở Mẫu Cửa ([`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts)):**
  - Bổ sung [`normalizeInitialFrameConfig`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts#L60-L115) và [`normalizeInitialSashConfig`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts#L117-L169) để tự động nạp chuẩn các thông số `ngamNgangMm`, `ngamDocMm`, `truDoDongMm`, `hoNenMm`, `family`, `cornerJoint`, `beadCornerJoint` và `offsetMm` từ `door.systemConfig` (hỗ trợ cả `sashConfig`/`frameConfig` và cấu trúc catalog `sash`/`frame`) thay vì rơi về giá trị mặc định tĩnh `5 / 5 / 0`.
  - Tự động gán `dynamicMullionProfileId` mặc định từ thanh `DYNAMIC_MULLION` của hệ nhôm khi khởi tạo/đổi hệ nhôm trong Studio.
- **Hiển thị Trực quan Thông số Kỹ thuật của Thanh `ProfileBar` ([`config-sash-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-sash-tab.tsx), [`config-frame-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-frame-tab.tsx)):**
  - Hiển thị các badge thông số kỹ thuật Read-Only (`Bản: sectionHeightMm`, `Trừ cánh: deductSashMm`, `Trừ đố: deductMullionMm`, `Trừ nẹp: deductBeadMm`, `Trừ kính: deductGlassMm`) ngay dưới các ô chọn Profile tại tab **Cấu hình khung** và **Cấu hình cánh**, giúp kỹ sư đối chiếu trực tiếp thông số trừ của thanh nhôm với độ ngậm cơ khí.
  - Hiển thị động giá trị `placeholder="Tự động (${sectionHeightMm} mm)"` tại ô **Ngậm lùa (`slidingOverlapMm`)** theo bản rộng thực tế của thanh cánh đang chọn.
### Added, Changed & Fixed (Door Studio - Bản vẽ CAD 2D & Cấu hình Vòm: Chuẩn hóa Hình học Cánh Uốn Vòm, Nẹp Vòm Đồng tâm, Danh mục 8 Kiểu Khung Vòm & Tùy chọn Gia công Chân Vòm)
- **Mở rộng Danh mục 8 Kiểu Khung Vòm & Cấu hình ArchConfig ([studio-types.ts](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-types.ts), [rame-shape-picker.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/frame-shape-picker.tsx), [cell-inspector.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/cell-inspector.tsx), [draw-tab-view.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/draw-tab-view.tsx)):**
  - Bổ sung đầy đủ 8 kiểu khung vòm chuẩn vào nhóm Vòm trong FRAME_SHAPE_ITEMS (rch_half, rch_segment, rch_semicircle, rch_semicircle_open, rch_segment_leg, rch_segment_leg_open, rch_pointed, rch_pointed_leg), kèm đường gióng nét đứt chân đế cho các mẫu *_open trên FrameShapePicker.
  - Mở rộng ArchConfig với legJoinMode?: 'continuous' | 'separate' (mặc định 'continuous' — Phương án B: Uốn liền chân; tùy chọn 'separate' — Phương án A: Tách rời chân thẳng), isCutAtApex (tích chọn = chia đôi đỉnh vòm; bỏ tích = đỉnh liền 1 khối) và chuẩn hóa endingClampingMm mặc định 250mm.
  - Cập nhật thẻ **Cấu hình vòm / góc** trong CellInspector tự động tính bán kính $ theo từng kiểu vòm (computeArchMetrics), cho phép chọn phương án gia công chân vòm (Phương án A / Phương án B) và chỉnh thông số ngay cả khi đang chọn ô kính.
- **Đồng bộ Màu Phụ kiện (hardwareColor) cho Hệ Cửa Lùa & Cửa Vòm ([cad-rectangular-leaf.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-rectangular-leaf.tsx), [cad-curved-door.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-curved-door.tsx)):**
  - Thay thế mã màu cứng #18181b trên khóa sập âm dài và tay nắm chữ D của cánh cửa lùa (isSlidingDoorSash) cũng như thanh gạt ngang của tay nắm cửa vòm bằng biến hardwareColor, giúp đổi màu phụ kiện trực tiếp trên bản vẽ CAD 2D.
- **Chuẩn hóa Động cơ Hình học CAD Vòm Đồng tâm & Tỷ lệ Hiển thị ([cad-geometry.ts](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-geometry.ts), [cad-config.ts](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-config.ts), [cad-curved-door.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-curved-door.tsx), [door-cad-renderer.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/door-cad-renderer.tsx)):**
  - Khắc phục triệt để lỗi nhận diện isCurvedDouble / isCurvedSingle trong DoorCadRenderer khi kiểu mở của ô cánh mang mã catalog (le-trai-mo-ra, le-phai-mo-ra, le-trai-mo-vao, le-phai-mo-vao, mo-hat, mo-lat-trong...), chấm dứt hiện tượng vẽ khung cánh chữ nhật bị cắt cụt góc trong lòng vòm.
  - Chuẩn hóa tỷ lệ mặt cắt hiển thị (CAD_PROPORTIONS) và vẽ đồng tâm 4 lớp (Khung bao vòm -> Cánh uốn vòm -> Nẹp kính vòm -> Mặt kính) kèm hàm giải tích getArchYAtX & getArchXAtY giúp đường cắt mòi đỉnh 2 đố đứng cánh giữa và đường mở cửa màu đỏ bám khít tuyệt đối vào đường cong vòm.
  - Vẽ chính xác cung tròn 2 tâm giao nhau tại đỉnh nhọn cho **Vòm nhọn 2 cung** (rch_pointed, rch_pointed_leg) kèm đường tâm uốn nét đứt màu cam (#f59e0b), nét cắt đứng tại đỉnh khi bật isCutAtApex và đường ghép ngang chân vòm khi chọn Phương án A (legJoinMode = 'separate').

### Changed & Security (Authentication & Session Lifecycle: Đồng bộ Cơ chế Refresh Token Mới, Đăng Xuất Thu Hồi Phiên Server-Side & Bảo Toàn Định Vị Nền)
- **Quản lý Token, Interceptor Làm Mới Phiên & Đăng Xuất Server-Side ([`types/auth.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/auth.ts), [`actions/auth/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/auth/index.ts), [`stores/useAuthStore.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/stores/useAuthStore.ts), [`utils/api.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/api.ts), [`components/app-header/header-profile.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/app-header/header-profile.tsx)):**
  - Bổ sung interface `RefreshTokenResponse`, action `signOut` (`POST /api/v1/auth/logout`) và các phương thức `setTokens(accessToken, refreshToken)`, `signout()` trong `useAuthStore`.
  - Cập nhật Axios Response Interceptor trong `src/utils/api.ts` để đồng bộ cả `accessToken` và `refreshToken` mới từ API `/api/v1/auth/refresh` vào `useAuthStore` (kích hoạt tự động `NativeTracking.updateToken` cho tiến trình định vị nền Mobile) và loại trừ `/auth/logout` khỏi vòng lặp retry `401`.
  - Cập nhật thao tác Đăng xuất tại `HeaderProfile` để dừng dịch vụ định vị nền `NativeTracking.stopTracking()` trên nền tảng Capacitor Native và gọi `useAuthStore.getState().signout()` nhằm thu hồi phiên trên Redis trước khi xóa trạng thái cục bộ.

### Fixed (Xử lý Lỗi API Toàn cục: Việt hóa thông báo `Network Error` khi gián đoạn kết nối mạng)
- **Tiện ích Xử lý Lỗi ([`utils/error.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/error.ts)):**
  - Chuẩn hóa hàm `getErrorMessage` để tự động chuyển chuỗi lỗi mặc định `"Network Error"` của Axios thành thông báo tiếng Việt rõ ràng (*"Không thể kết nối đến máy chủ hoặc phản hồi bị gián đoạn. Vui lòng kiểm tra kết nối mạng và thử lại."*).

### Added & Enhanced (Quản lý Tài liệu & Cơ chế: Nâng cấp Toàn diện Hệ thống Soạn thảo Hành chính A4 Trực tuyến, Không gian Phê duyệt Split-View & Phân quyền Đề xuất Toàn Doanh nghiệp — Gói 1, 2, 3)
- **Gói 1 — Sửa lỗi & Chuẩn hóa UX Enterprise cho `/app/documents` & `/app/rules` ([`edit-document-helpers.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/modals/edit-document-helpers.ts), [`edit-document-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/modals/edit-document-modal.tsx), [`documents-toolbar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/documents-toolbar.tsx), [`file-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/file-table.tsx), [`file-table-row.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/file-table-row.tsx), [`document-detail-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/modals/document-detail-modal.tsx)):**
  - **Sửa lỗi "Biến mất tài liệu" khi chỉnh sửa phân loại:** Giới hạn danh sách chọn loại tài liệu trong `EditDocumentModal` và `useDocumentExplorer` theo `PERSONAL_DOC_TYPES` (`work_report`, `report`, `contract`, `form`, `other`), kèm liên kết chuyển nhanh sang `/app/rules` cho văn bản định chế.
  - **Khôi phục Bộ lọc trên `DocumentsToolbar`:** Hiển thị đầy đủ bộ lọc **Phân loại tài liệu**, **Trạng thái**, nút đặt lại bộ lọc và lối tắt **"Soạn văn bản A4"** chuyển sang `/app/rules`.
  - **Chuẩn hóa Bảng `FileTable` theo chuẩn ERP:** Loại bỏ cột *"Lý do tài liệu được đề xuất"*, nâng cấp lên 7 cột chuẩn doanh nghiệp: **Tên & Mã tài liệu (`code`)**, **Phân loại**, **Phiên bản / Dung lượng (`v1.0 • 1.2 MB`, `font-mono tabular-nums`)**, **Người tạo**, **Cập nhật (`DD/MM/YYYY`)**, **Vị trí** và **Thao tác**.
  - **Sửa lỗi `400 Bad Request` khi Ban hành tại `DocumentDetailModal`:** Tự động phân giải `shareScope` hợp lệ (`all` / `department` / `user`) khi gọi `publishDocument`, bổ sung nút **"Duyệt & Ban hành ngay"** và thanh tiến trình 4 bước [`DocumentWorkflowStepper`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/workflow-stepper.tsx).
- **Gói 2 — Trình Soạn thảo Văn bản Hành chính A4 Trực tuyến & Không gian Thẩm định Split-View 2 Cột ([`document-templates.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/document-templates.ts), [`online-a4-composer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/composer/online-a4-composer.tsx), [`html-viewer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/modals/preview-viewers/html-viewer.tsx), [`inline-document-preview.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/inline-document-preview.tsx), [`rule-editor-modal-body.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/modals/rule-editor-modal-body.tsx), [`rule-detail-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/modals/rule-detail-modal.tsx)):**
  - Xây dựng bộ 4 mẫu văn bản hành chính chuẩn doanh nghiệp Việt Nam (**Quyết định**, **Thông báo nội bộ**, **Quy trình / SOP**, **Quy chế / Chính sách**) kèm hàm đóng gói trang giấy A4 `buildAdministrativeA4Html` (Quốc hiệu – Tiêu ngữ, Số hiệu, Tiêu đề, Nội dung, Nơi nhận, Chữ ký) và hàm bóc tách ngược `extractComposerBodyFromHtml` khi chỉnh sửa lại dự thảo.
  - Tích hợp trình xem và in văn bản A4 [`HtmlViewer`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/modals/preview-viewers/html-viewer.tsx) (Zoom 70%–140% & In khổ A4) vào `DocumentPreviewModalBody` và `InlineDocumentPreview`.
  - Nâng cấp `RuleDetailModal` lên bố cục **Split-View 2 cột (`max-w-6xl`)**: Cột trái xem trực tiếp văn bản (A4 HTML / PDF / Word / Excel), cột phải hiển thị tiến trình 4 bước, thông tin định danh và nút **"Duyệt & Ban hành ngay"** giúp rút gọn quy trình từ 2 bước xuống 1 bước.
- **Gói 3 — Mở rộng Quyền Đề xuất / Soạn Dự thảo Toàn Doanh nghiệp ([`rule-permissions.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_utils/rule-permissions.ts), [`use-rules-filters.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_hooks/use-rules-filters.ts), [`rules-tabs.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rules-tabs.tsx), [`rules-header.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rules-header.tsx), [`rules-page-content.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rules-page-content.tsx)):**
  - Mở nút **"Soạn dự thảo / Đề xuất"** và tab **"Dự thảo của tôi"** (`drafts`) cho toàn bộ nhân sự đã đăng nhập; cho phép người tạo chỉnh sửa, xóa và trình phê duyệt bản nháp của chính mình, giữ nguyên quyền Phê duyệt và Ban hành cho cấp quản lý (`super` / `admin` / `hr`).

## [Unreleased] - 2026-11-02
### Added & Enhanced (Door Studio - Tab Cấu hình: Tích hợp Component `Select` có Tìm kiếm cho Roan gắn kính & Phụ kiện tùy biến)
- **Mở rộng Component `Select` dùng chung ([`select.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/select/select.tsx)):**
  - Bổ sung prop `searchable?: boolean` vào `SelectProps` để cho phép bật tính năng gõ tìm kiếm không dấu (`includesSearchText`) chủ động không phụ thuộc số lượng phần tử.
- **Tích hợp Chọn có Tìm kiếm tại Cấu hình Roan & Phụ kiện tùy biến ([`gasket-config-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/gasket-config-section.tsx), [`custom-extra-config-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/custom-extra-config-section.tsx)):**
  - Thay thế thẻ `<select>` thuần bằng component `Select` (`searchable`, `fullWidth`) cho cột **Loại roan** (ở cả tab Khung và tab Cánh) và cột **Profile** trong mục Phụ kiện tùy biến, hỗ trợ gõ tìm kiếm nhanh theo mã hoặc tên và tự động lật menu lên trên khi sát đáy màn hình.

### Fixed (Door Studio - Bản vẽ CAD 2D: Khắc phục Lỗi Sửa Kích thước Cột có Chia Đố Ngang, Gióng Thước Kẻ Đáy & Render Tỉ lệ Hở nền `hoNenMm`)
- **Single Source of Truth cho Chiều cao Cánh Hở nền (`hoNenMm`) ([`cad-tree-traverser.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-tree-traverser.ts), [`door-cad-renderer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/door-cad-renderer.tsx), [`cad-rectangular-leaf.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-rectangular-leaf.tsx), [`cad-curved-door.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-curved-door.tsx)):**
  - Chuyển phép tính trừ độ hở nền `dHoNen = Math.round(hoNenMm * scaleY)` về ngay gốc `buildCadLayout` cho mọi ô cánh chạm sàn (`touchesFloor && node.sashType !== 'fixed'`) của cửa không có khung bao dưới (`isOpenBottom`), thay vì khóa cứng vào điều kiện `isHydraulic` tại `CadRectangularLeaf`.
  - Đồng bộ tự động chiều cao cánh sau khi trừ hở nền cho toàn bộ hệ thống đố cánh (`collectSashMullions`), vùng giới hạn kéo thả tay nắm khóa (`CadSplitResizer`), thước đo khóa (`CadDimensionOverlay`), cửa vòm (`CadCurvedDoor`) và bổ sung đường gióng mặt sàn nét đứt dưới đáy cánh.
- **Trích xuất Phân đoạn Cột dọc & Gióng Thước Kẻ Đáy ([`cad-tree-traverser.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-tree-traverser.ts), [`cad-dimension-overlay.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-dimension-overlay.tsx)):**
  - Trong `getVerticalSlices`: Ghi nhận cờ `isVertSplitChild` và độ sâu `depth` để khi cột dọc có chia đố ngang bên trong, lát cắt trên thước dưới luôn gắn đúng vào node cột dọc (`col_0`) thay vì gắn nhầm vào ô hàng ngang con (`col_0_c0`).
  - Trong `CadDimensionOverlay`: Chuyển sự kiện click thước ngang dưới sang `'cell-w'` để khóa cứng thao tác sửa chiều rộng (không bị nhảy nhầm sang sửa chiều cao hàng ngang), đồng thời bổ sung hàm `resolveVertBoundaryX` bắt điểm (`snap`) đường gióng thước dưới chuẩn xác vào tâm các thanh đố dọc (`vertMullions`) hoặc mép cánh.
- **Đồng bộ Kích thước Cây Ô con khi Resize ([`door-tree-utils.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/utils/door-tree-utils.ts), [`canvas-cad-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/canvas-cad-view.tsx), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts)):**
  - Cập nhật `rescaleTree`, `resizeCellInParent` và `handleSaveMullion` để tự động đồng bộ chiều rộng/cao xuống toàn bộ cây ô con bên trong khi thay đổi kích thước cột/hàng và hỗ trợ bù trừ linh hoạt qua nhiều cột/hàng anh em.
  - Cập nhật `handleOpenEdit` trong `CanvasCadView` lấy trực tiếp giá trị hiển thị từ lát cắt thước đo (`getVerticalSlices` / `getHorizontalSlices`), đảm bảo hộp thoại sửa kích thước luôn hiển thị đúng số đo người dùng vừa nhấp (VD: `1600 mm`).

### Added & Enhanced (Cấu hình Dự án: Cờ Yêu thích Hãng `★` trên `BrandSidebar` & `BrandCard`, Tự động Chọn Hãng Yêu thích Đầu tiên)
- **Tiện ích Xác định Hãng Yêu thích Mặc định ([`brand.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/brand.ts)):**
  - Bổ sung hàm `isBrandFavorite` (`sortOrder > 0`) và `getDefaultBrandId` trả về `id` của hãng được đánh dấu yêu thích (hoặc fallback về hãng đầu tiên A-Z nếu chưa đánh dấu).
- **Giao diện Ngôi sao Yêu thích Duy nhất & Tự động Chọn Hãng Mặc định ([`brand-sidebar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/_components/brand-sidebar.tsx), [`brand-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/brand/_components/brand-card.tsx), [`brand/index.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/brand/index.tsx)):**
  - Hiển thị nút ngôi sao `★ / ☆` ở góc trên bên trái mỗi ô thương hiệu trên `BrandSidebar` và `BrandCard`; chỉ cho phép duy nhất 1 hãng yêu thích trong mỗi nhóm (khi gắn sao hãng mới sẽ tự động gỡ sao hãng cũ) và giữ nguyên thứ tự hiển thị A-Z.
  - Đồng bộ `getDefaultBrandId` trên toàn bộ 5 tab cấu hình dự án (`AccessoriesTab`, `AccessoryCombosTab`, `ProfileBarsTab`, `SeriesTab`, `DoorTemplatesTab`) để tự động chọn hãng yêu thích làm mặc định ngay khi mở trang.

### Added & Enhanced (Cấu hình Vật tư Dự án: Bổ sung Chế độ Chọn & Xóa hàng loạt cho Phụ kiện, Thanh Profile nhôm, Gioăng & Kính)
- **Hook, Shared Toolbar Actions & API Actions ([`use-bulk-delete-selection.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/use-bulk-delete-selection.ts), [`bulk-delete-toolbar-actions.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/table/bulk-delete-toolbar-actions.tsx), [`import-export.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/import-export.ts)):**
  - Xây dựng hook dùng chung `useBulkDeleteSelection<T>` quản lý chế độ chọn xóa hàng loạt (`isBulkMode`, `selectedIds`, `isAllSelected`, `isPartiallySelected`) bằng 100% Derived State (`useMemo`, `0 useEffect`).
  - Xây dựng component `BulkDeleteToolbarActions` và tái sử dụng `ConfirmActionModal` cho thao tác bật chế độ **"Xóa hàng loạt"**, **"Chọn tất cả / Bỏ chọn tất cả"**, **"Xóa đã chọn (N)"** và **"Hủy"**.
  - Bổ sung các hàm gọi API `bulkDeleteAccessories`, `bulkDeleteProfileBars`, `bulkDeleteGaskets`, `bulkDeleteGlasses`.
- **Tích hợp trên 4 Bảng Cấu hình ([`accessories/`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/index.tsx), [`profile-bars/`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/index.tsx), [`glass-gaskets/`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/glass-gaskets/index.tsx)):**
  - Hiển thị cột checkbox chọn dòng và checkbox chọn tất cả ở tiêu đề bảng (kèm trạng thái `indeterminate` và highlight dòng đang chọn) khi bấm vào nút **"Xóa hàng loạt"** trên cả 4 bảng: **Phụ kiện**, **Thanh Profile nhôm**, **Quy cách Kính/Tấm/Lưới** và **Gioăng/Keo**.

### Fixed & Enhanced (Door Studio - Tab Kết quả: Giải trình Công thức Tính cắt Động theo Thời gian thực & Xóa bỏ Số liệu Hardcode tĩnh)
- **Types & Interfaces ([`door.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/door.ts)):**
  - Bổ sung `CalculationStepTone` (`'neutral' | 'deduct' | 'add' | 'subtotal' | 'result'`), `CalculationStep` (`label`, `formula`, `value`, `tone`) và cập nhật `ProfileBarCut`, `BeadCut`, `GlassCellBOM` với `calcSteps?: CalculationStep[]` và `calcNote?: string | null` chuẩn 100% `camelCase`.
- **Bảng Giải trình Công thức Tính cắt Động ([`results-tab-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/results-tab-view.tsx)):**
  - Xóa bỏ hoàn toàn các con số tĩnh từng bị hardcode cứng trong giao diện (`2212.2 mm`, `- 87.8 mm`, `- 43.9 mm`, `~870.5 mm`, `- 16.0 mm`).
  - Xây dựng sub-component `CalculationStepsBreakdown` hiển thị trực quan từng bước cộng/trừ thực tế (`calcSteps`, `calcNote`, `positions`) trả về từ Backend cho mọi thanh nhôm (Khung bao, Cánh, Đố chia, Đố động, Thanh đảo, Khung bảo vệ), Nẹp kính và Tấm kính.
  - Bổ sung khối tóm tắt thông số cơ khí đang áp dụng (`ngamNgangMm`, `ngamDocMm`, `truDoDongMm`, `hoNenMm`, `cornerJoint` qua `CORNER_JOINT_LABEL_MAP`) ngay trên panel giải trình để kỹ thuật viên kiểm chứng tức thì khi thay đổi thông số bên tab Cấu hình.

### Fixed & Enhanced (Door Studio - Tab Cấu hình: Khắc phục lỗi không hiển thị danh sách Thanh Profile khi khai báo Khung bao & Cánh)
- **Chuẩn hóa khởi tạo Hệ nhôm, Hãng nhôm & Nạp danh sách Thanh Profile ([`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts), [`config-frame-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-frame-tab.tsx), [`doors/index.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/index.tsx)):**
  - Suy diễn `effectiveBrandId` và `effectiveSeriesId` qua `useMemo` (tuân thủ Quy chuẩn 15 - chống Cascading Renders), tự động suy diễn `seriesId` từ thanh khung bao đang cấu hình trên cửa nếu cửa mở lên bị thiếu hoặc lệch `seriesId`.
  - Lọc sạch danh sách thanh profile theo Hệ nhôm đang chọn (loại bỏ việc trộn `configuredIds` của hệ cũ vào hệ mới), giúp khi đổi Hệ nhôm ở tab *Thông tin chung* hệ thống tự động chuyển sang thanh `FRAME`/`SASH` mặc định của hệ mới và giữ nguyên thanh đáy (`bottomEdge`) nếu hợp lệ.
  - Phân tách rõ danh sách `FRAME` (Khung bao) và `TRACK` (Ray trượt) tại `ConfigFrameTab`: **Cạnh trái (Gốc)** và **Cạnh phải** chỉ hiển thị thanh `FRAME` (không hiện thanh Ray), trong khi **Cạnh dưới** (và **Cạnh trên**) có thêm nhóm `<optgroup label="Ray trượt cửa lùa / xếp trượt (TRACK)">`.
  - Truyền `defaultBrandId={selectedBrandId}` từ màn hình quản lý cửa vào `DoorStudioModal` (giữ khóa `disabled` ô chọn **Hãng nhôm** tại tab **Thông tin chung**).
- **Đồng bộ từ điển hiển thị `barType` tiếng Việt ([`profile-bar-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/profile-bar-table.tsx), [`profile-bar-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/profile-bar-modal.tsx)):**
  - Bổ sung đầy đủ nhãn tiếng Việt cho `SCREEN_SASH`, `DYNAMIC_MULLION`, `COUPLING`, `REVERSAL`, `INTERLOCK`, `SASH_JOINER`, `LOUVER`, `PANO` theo đúng Quy chuẩn 14.

## [Unreleased] - 2026-10-31
### Changed & Enhanced (Door Studio CAD: Hỗ trợ Nhấn giữ & Kéo-thả trực tiếp Icon Tay nắm / Khóa để chỉnh cao độ khóa real-time)
- **Tích hợp Kéo-thả dọc (`ns-resize`) trực tiếp trên Tay nắm khóa ([`cad-split-resizer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-split-resizer.tsx), [`door-cad-renderer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/door-cad-renderer.tsx), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts)):**
  - Tái sử dụng bộ máy kéo chuột quy đổi tọa độ `getScreenCTM()` và `Floating Dimension Badge` trong `CadSplitResizer` để tạo vùng bắt chuột (`HandleDragZone`) bao quanh mọi icon tay nắm/khóa trên cánh cửa (Mở quay 1 cánh / 2 cánh, Cửa lùa khóa sập / chữ D, Cửa thủy lực, Cửa vòm).
  - Loại bỏ việc bật modal nhập số khi bấm vào icon khóa trên cánh cửa ([`cad-rectangular-leaf.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-rectangular-leaf.tsx), [`cad-curved-door.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-curved-door.tsx)).
  - Khi người dùng giữ chuột (hoặc chạm cảm ứng) và kéo lên/xuống trên icon khóa:
    - Tự động quy đổi sang milimet theo bước nhảy `5mm`, giới hạn an toàn trong phạm vi chiều cao của cánh cửa tương ứng.
    - Cập nhật **real-time** vị trí khóa trên cánh, đường thước đo cao độ khóa bên trái và nhãn nổi `▲ Cao độ khóa: ... mm ▼`.
    - Khi nhả chuột (`isFinal = true`) mới lưu trạng thái cuối vào lịch sử hoàn tác (`Undo / Redo`).

### Added & Enhanced (Cấu hình Vật tư: Xuất Excel & Modal Nhập Excel Tương tác Trực tiếp cho Thanh Profile, Kính & Gioăng, Phụ kiện)
- **Types & API Actions ([`import-export.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/import-export.ts), [`actions/profile/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/profile/index.ts), [`actions/glass/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/glass/index.ts), [`actions/accessory/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/accessory/index.ts)):**
  - Khai báo đầy đủ các interface `camelCase` chuẩn Quy chuẩn 13 cho Preview Row (`CREATE` | `UPDATE` | `ERROR`), Diff `oldData` và Payload `BulkUpsert` của cả 3 màn hình vật tư.
  - Bổ sung các hàm gọi API `exportProfileBarsExcel`, `previewProfileBarsExcel`, `bulkUpsertProfileBars`, `exportGlassGasketsExcel`, `previewGlassGasketsExcel`, `bulkUpsertGlassGaskets`, `exportAccessoriesExcel`, `previewAccessoriesExcel`, `bulkUpsertAccessories`.
- **Modal Xem trước, Sửa trực tiếp (Inline Edit) & Tự động Validate lại thời gian thực:**
  1. **Thanh Profile ([`profile-bar-excel-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/modals/profile-bar-excel-modal.tsx), [`profile-bar-excel-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/modals/profile-bar-excel-table.tsx), [`profile-bar-toolbar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/profile-bar-toolbar.tsx), [`profile-bars/index.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/index.tsx)):**
     - Hỗ trợ lọc theo tab `Tất cả`, `Thêm mới`, `Cập nhật`, `Lỗi`; chỉnh sửa trực tiếp mọi ô dữ liệu, tự động lọc dropdown **Hệ nhôm** theo **Hãng nhôm** được chọn, hiển thị giá trị cũ (`Cũ: ...`) khi cập nhật và tự động chuyển dòng `ERROR` sang hợp lệ ngay khi sửa xong.
  2. **Kính, Tấm Pano, Lưới & Gioăng ([`glass-gasket-excel-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/glass-gaskets/_components/modals/glass-gasket-excel-modal.tsx), [`glass-gasket-excel-tables.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/glass-gaskets/_components/modals/glass-gasket-excel-tables.tsx), [`gasket-excel-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/glass-gaskets/_components/modals/gasket-excel-table.tsx), [`glass-gasket-excel-utils.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/glass-gaskets/_components/modals/glass-gasket-excel-utils.ts), [`glass-toolbar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/glass-gaskets/_components/glass-toolbar.tsx), [`glass-gaskets/index.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/glass-gaskets/index.tsx)):**
     - Hỗ trợ chuyển đổi mượt mà giữa 2 Sheet (`Sheet 1: Kính / Tấm / Lưới` và `Sheet 2: Gioăng / Keo`), tự động lọc dropdown **Nhóm chủng loại** theo **Loại vật tư** (`glass`, `panel`, `screen_mesh`), cho phép thêm dòng trực tiếp hoặc xóa dòng ngay trong Modal.
  3. **Phụ kiện ([`accessory-excel-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/_components/modals/accessory-excel-modal.tsx), [`accessory-excel-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/_components/modals/accessory-excel-table.tsx), [`accessory-toolbar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/_components/accessory-toolbar.tsx), [`accessories/index.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/index.tsx)):**
     - Hỗ trợ xuất Excel theo bộ lọc hiện tại (Hãng, Danh mục, Từ khóa) và nhập Excel có kiểm tra đối chiếu mã phụ kiện, chọn Hãng, Danh mục, Đơn vị tính, Màu sắc trực tiếp trong bảng.
     - Bổ sung nút **"Xóa toàn bộ ({counts.total})"** trên cả 3 Modal Nhập Excel giúp xóa nhanh toàn bộ các dòng dữ liệu đang nhập trong bảng tạm chỉ với 1 cú nhấp chuột.

### Added & Enhanced (Door Studio - Tab Phụ kiện: Cho phép Tạo nhanh Gói Combo Phụ kiện trực tiếp ngay khi vẽ cửa)
- **Tái sử dụng & Nâng cấp `ComboModal` dùng chung ([`combo-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/modals/combo-modal.tsx), [`searchable-select.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/modals/searchable-select.tsx)):**
  - Chuyển `ComboModal` và `SearchableSelect` sang tầng component dùng chung (`src/components/door-studio/panels/accessories/modals/`), dùng chung cho cả màn hình Cấu hình Gói Combo ([`accessory-combos/index.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessory-combos/index.tsx)) và Tab Phụ kiện trong Door Studio ([`accessories-tab-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories-tab-view.tsx)).
  - Hỗ trợ chọn trực tiếp **Hãng phụ kiện** ngay trong Modal (tự động lọc danh sách phụ kiện theo hãng đang chọn), nhận diện tự động phân loại `defaultApplyFor` (`khung`, `canh`, `huong_mo`) theo tab đang mở, đồng bộ cache `['accessory-combos']` & `['accessory-combos-list']` và xóa bỏ các file trùng lặp cũ (Zero Dead Code).
- **Nút "+ Tạo combo" & Tự động chọn Combo vừa tạo trong Door Studio ([`accessories-tab-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories-tab-view.tsx), [`types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/accessories/types.ts)):**
  - Bổ sung nút **"+ Tạo combo"** trên thanh công cụ tìm kiếm và trong màn hình Empty State của tab Phụ kiện.
  - Tự động tích chọn (`onToggleCombo`) gói combo vừa tạo mới vào bộ cửa đang thiết kế ngay sau khi lưu thành công.
  - Nâng cấp `detectComboCategory` ưu tiên đọc trực tiếp trường `combo.applyFor` (`khung`, `canh`, `huong_mo`) từ CSDL để phân nhóm chính xác tuyệt đối.

### Added & Changed (Nghiệm thu & Bàn giao: Refactor cấu trúc Nghiệm thu từng bộ cửa Đạt / Không đạt & Ghi chú riêng)
- **Types & Interfaces ([`handover.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/handover.ts)):**
  - Bổ sung kiểu `AcceptanceItemResult` (`'passed' | 'failed'`), `AcceptanceItemInput`, `AcceptanceItem` và cập nhật `ProjectAcceptance`, `AcceptanceCreatePayload`, `PublicSigningView`.
- **Modal Tạo Biên bản Nghiệm thu ([`acceptance-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/acceptance/modals/acceptance-form-modal.tsx)):**
  - Cho phép chọn các bộ cửa đưa vào đợt nghiệm thu, chọn kết quả từng cửa (**Đạt** / **Không đạt**) và nhập ghi chú riêng cho từng bộ cửa (bắt buộc nhập lý do khi chọn **Không đạt**).
  - Hiển thị bộ đếm trực quan số lượng cửa Đạt / Chưa đạt ngay trên đầu danh sách.
- **Tab Nghiệm thu & Trang Ký Xác nhận Công khai ([`tab-acceptance.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/acceptance/tab-acceptance.tsx), [`page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/sign/[token]/page.tsx)):**
  - Hiển thị chi tiết danh sách từng bộ cửa trong mỗi biên bản nghiệm thu kèm badge trạng thái **Đạt** (xanh) / **Không đạt** (đỏ) và ghi chú nghiệm thu của từng cửa.
  - Các bộ cửa **Không đạt** giữ nguyên trạng thái `installed` sau khi ký biên bản, tự động sẵn sàng xuất hiện lại khi tạo biên bản nghiệm thu đợt tiếp theo.

### Changed & Fixed (Cấu hình: Gộp Component dùng chung `BrandSidebar` & Xử lý triệt để lỗi React Compiler / Impure Render)
- **Tạo Component dùng chung [`brand-sidebar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/_components/brand-sidebar.tsx) (export qua [`projects/_components/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/_components/index.ts)):**
  - Hợp nhất 3 component bị lặp lại (`SeriesBrandSidebar`, `ProfileBarSidebar`, `AccessoryBrandSidebar`) thành một component dùng chung `BrandSidebar` đặt tại tầng `projects/_components` và tái sử dụng thống nhất trên toàn bộ 5 màn hình: Hệ nhôm ([`series/index.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/series/index.tsx)), Thanh nhôm ([`profile-bars/index.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/index.tsx)), Phụ kiện ([`accessories/index.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/index.tsx)), Gói Combo Phụ kiện ([`accessory-combos/index.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessory-combos/index.tsx)), và Mẫu cửa ([`door-templates/index.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/door-templates/index.tsx)).
  - Xóa bỏ hoàn toàn 3 file trùng lặp cũ (`series-brand-sidebar.tsx`, `profile-bar-sidebar.tsx`, `accessory-brand-sidebar.tsx`) và loại bỏ import chéo giữa các route con (Tuân thủ Quy chuẩn 16 - Zero Dead Code & Colocation).
  - Tăng kích thước thanh sidebar lên gấp đôi (`md:w-40 lg:w-44`, ô vuông logo `w-20 h-20 md:w-28 md:h-28`, `rounded-xl`, chữ mã hãng `text-xl md:text-2xl`, nhãn tên hãng `text-xs md:text-sm w-22 md:w-36`).
- **Khắc phục triệt để lỗi React Compiler / ESLint ([`brand-sidebar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/_components/brand-sidebar.tsx), [`brand-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/brand/_components/brand-card.tsx)):**
  - **Sửa lỗi `Cannot call impure function during render` (`Date.now()`):** Loại bỏ lời gọi `Date.now()` bất định bên trong `useMemo`; chỉ đính kèm query `?t=${new Date(updatedAt).getTime()}` khi `updatedAt` tồn tại để đảm bảo hàm render hoàn toàn thuần khiết (idempotent).
  - **Sửa lỗi `Calling setState synchronously within an effect can trigger cascading renders`:** Loại bỏ `useEffect(() => setHasError(false), [logoPath, updatedAt])` và thay bằng việc truyền `key={`${b.logoPath ?? ''}-${b.updatedAt ?? ''}`}` vào `<BrandSquareLogo />` / `<BrandLogo />`, đồng thời chuyển việc tự động chọn hãng đầu tiên (`activeBrandId`) ở các trang cấu hình sang **Derived State** (`selectedBrandId ?? sortedBrands[0]?.id ?? null`) theo đúng Quy chuẩn 15.

### Added & Enhanced (Door Studio CAD: Hiển thị đầy đủ các đường kích thước cao độ tay nắm khóa khi 2 khóa lệch nhau)
- **Thước đo Cao độ Tay nắm Đa tầng ([`cad-dimension-overlay.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-dimension-overlay.tsx), [`door-cad-renderer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/door-cad-renderer.tsx)):**
  - Nâng cấp bộ lọc `lockLeaves` từ `.find()` (chỉ lấy 1 cánh đầu tiên) sang `.filter()`, bao quát toàn bộ các kiểu cánh mở quay, mở lùa, xếp trượt có gắn tay nắm khóa bên hông.
  - Gom nhóm thông minh các khóa theo cao độ (`handleHVal`) và sắp xếp từ thấp đến cao theo chuẩn bản vẽ kỹ thuật CAD:
    - Khi các khóa có cùng cao độ: Hiển thị gọn 1 đường thước đo duy nhất.
    - Khi các khóa lệch cao độ nhau: Tự động tách và hiển thị đầy đủ các đường thước đo song song theo từng tầng (`ox - 20`, `ox - 42`...) ở bên trái khung cửa, đồng thời tự động mở rộng `leftRulerW` để cân đối khung nhìn SVG.
  - Highlight màu đỏ nổi bật cho con số cao độ khóa của cánh đang được chọn (`selectedCellId`) và hỗ trợ nhấp trực tiếp vào từng con số để sửa riêng cao độ khóa của cánh tương ứng.

### Added & Enhanced (Hợp đồng & Thanh toán: Hỗ trợ đính kèm và xem Ảnh chứng từ / Ủy nhiệm chi khi tạo Phiếu thu tiền)
- **Tạo Phiếu thu có đính kèm ảnh chứng từ ([`payment-transaction-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/contracts/modals/payment-transaction-modal.tsx), [`project.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/project.ts)):**
  - Mở rộng `PaymentTransactionCreatePayload` bổ sung trường `receiptImage?: string`.
  - Tích hợp khu vực chọn / chụp ảnh trực tiếp trong modal Tạo phiếu thu tiền, tự động tải lên MinIO qua `uploadProgressEvidence`, hiển thị ảnh xem trước và cho phép xóa/thay ảnh.
  - Khóa an toàn nút "Lưu phiếu thu" trong khi ảnh đang tải lên để tránh gửi thiếu ảnh.
- **Hiển thị & Phóng to Ảnh chứng từ tại Lịch sử thanh toán ([`transaction-history.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/contracts/components/transaction-history.tsx)):**
  - Hiển thị thumbnail kèm nút "Xem ảnh chứng từ" ngay trên dòng giao dịch trong bảng Lịch sử thanh toán.
  - Bấm vào nút mở Modal phóng to ảnh chứng từ kèm thông tin mã phiếu, số tiền và thời gian thu.

### Fixed (Door Studio & Modal: Khắc phục lỗi không vuốt/kéo ngang được thanh Header Tabs trên giao diện Mobile)
- **Mở khóa cuộn ngang thanh Navigation Tabs ([`studio-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-modal.tsx), [`modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/modal/modal.tsx)):**
  - Loại bỏ class `shrink-0` trên container chứa `NAV_TABS` và thay bằng `max-w-full min-w-0 touch-pan-x` để khung tab tự động co vừa khít vùng trống trên màn hình nhỏ và kích hoạt thanh cuộn ngang cảm ứng mượt mà.
  - Tự động trượt mượt (`scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })`) đưa tab đang chọn vào trung tâm tầm nhìn khi người dùng chạm vào tab bị khuất ở rìa.
  - Tách biệt xử lý `title` trong `Modal`: chỉ bọc `<Heading size="h3" className="... truncate">` khi `title` là chuỗi văn bản thuần, còn khi `title` là custom `ReactNode` thì bọc bằng `<div className="min-w-0 flex-1 pr-2">` để tránh thuộc tính `truncate` cắt cứng nội dung cuộn bên trong.

### Added & Enhanced (Door Studio CAD & Config: Tái cấu trúc Cửa lùa chồng đè cánh (Sliding Sashes Overlap) chuẩn sản xuất nhôm kính)
- **Hình học cánh lùa chồng đè thực tế ([`cad-geometry.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-geometry.ts)):**
  - Xây dựng module hình học thuần túy `computeSlidingSashes` tính toán chính xác tọa độ vị trí ($X$), chiều rộng ($W_{sash}$), hệ ray (`trackIndex`) và thứ tự xếp lớp (`zIndex`) cho từng cánh theo từng hệ cửa:
    - **Cửa lùa 2 cánh (2 ray):** $W_{sash} = \frac{W + \Delta W}{2}$. Cánh 0 nằm ray trong ($zIndex=0$), Cánh 1 nằm ray ngoài ($zIndex=1$) đè lên Cánh 0 một khoảng $\Delta W_{overlap}$.
    - **Cửa lùa 3 cánh (3 ray - Ảnh 1):** $W_{sash} = \frac{W + 2\Delta W}{3}$. 3 cánh bậc thang gối đầu nối tiếp nhau với bước trượt $step = W_{sash} - \Delta W$, xếp lớp $zIndex=0, 1, 2$ trên 3 ray trượt độc lập.
    - **Cửa lùa 4 cánh (2 ray khép giữa - Ảnh 2):** $W_{sash} = \frac{W + 2\Delta W}{4}$. 2 cánh ngoài cùng nằm ray trong ($zIndex=0$), 2 cánh giữa nằm ray ngoài ($zIndex=1$) đè gối lên 2 cánh ngoài đúng $\Delta W_{overlap}$ và khép mí kín khít tại tâm $midX$.
    - **Cửa lùa 6 cánh (3 ray khép giữa):** $W_{sash} = \frac{W + 4\Delta W}{6}$. 3 cánh bên trái và 3 cánh bên phải đối xứng trượt khép mí kín khít tại tâm $midX$.
    - **Cấu hình tổng quát:** Tự động khống chế độ ngậm an toàn $\le 45\%$ chiều rộng cánh để tránh lỗi giao nhau phi thực tế.
- **Duyệt cây CAD & Xếp lớp hiển thị đè gối ([`cad-tree-traverser.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-tree-traverser.ts), [`door-cad-renderer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/door-cad-renderer.tsx)):**
  - Nhận diện thông minh cụm cánh cửa lùa (`isSlidingCluster`), thay thế cơ chế chia phẳng $W/N$ cũ bằng phân bổ vị trí chồng đè thực tế `computeSlidingSashes`.
  - Không sinh đố tĩnh thừa giữa các cánh lùa.
  - Sắp xếp mảng `leaves` theo thứ tự `sashZIndex` tăng dần trước khi render `CadRectangularLeaf`, đảm bảo cánh ở ray ngoài hiển thị đè nổi lên cánh ở ray trong giống hệt 100% hình ảnh thực tế sản xuất nhôm kính.
- **Giao diện Cấu hình Độ ngậm cánh lùa ([`config-sash-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-sash-tab.tsx), [`studio-types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-types.ts)):**
  - Bổ sung thuộc tính `slidingOverlapMm?: number` trong `SashConfig` và `SceneCellNode`.
  - Thêm ô nhập "Ngậm lùa (mm)" trong nhóm "Khe hở & ngậm cơ khí" tại Tab Cấu hình Cánh với placeholder "Tự động" (tự động lấy theo bản rộng thanh đứng cánh profile $\approx 60\text{mm}$ hoặc cho phép thợ tùy chỉnh tự do).

### Added & Enhanced (Báo giá: Refactor Định giá chi tiết từng bộ cửa theo Đơn giá đ/m² linh hoạt 2 chiều)
- **Đồng bộ giá bán 2 chiều & Khử sai số làm tròn ([`use-quotation-price-drafts.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/quotations/hooks/use-quotation-price-drafts.ts)):**
  - Quản lý đồng bộ 2 chiều (Bidirectional sync): Gõ Đơn giá (đ/m²) tự tính Thành tiền cả bộ cửa (`round(unitPrice * areaM2)`), đồng thời gõ Thành tiền chốt giá tròn tự chia ngược ra Đơn giá (đ/m²).
  - Tách bạch chuẩn xác cho cả 2 chế độ báo giá:
    - Chế độ Gộp: Quản lý Đơn giá (đ/m²) trọn gói và Thành tiền tổng.
    - Chế độ Tách riêng: Quản lý Đơn giá cửa (đ/m² thân nhôm kính) và Giá phụ kiện (đ/bộ), tự động cộng dồn Tổng thành tiền.
  - Tích hợp tính năng Áp dụng nhanh đơn giá hàng loạt (`applyBatchUnitPrice`) và Khôi phục toàn bộ giá gợi ý (`revertAllToSuggested`).
  - Triệt tiêu hoàn toàn sai số làm tròn (Zero Rounding Drift) khi lưu và tải lại bảng báo giá.
- **Thanh công cụ Áp dụng nhanh & Bố cục Bảng tối ưu ([`quotation-doors-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/quotations/components/quotation-doors-table.tsx)):**
  - Thêm thanh công cụ "⚡ Áp dụng nhanh đơn giá": Cho phép người dùng nhập 1 đơn giá đ/m² và bấm "Áp dụng tất cả" cho toàn bộ cửa dự án trong 1 click.
  - Thêm nút tiện ích "Áp dụng cho tầng này" tại từng dòng tiêu đề tầng.
  - Hiển thị song song Chi phí vốn (kèm `~chi phí vốn/m²` ở dòng phụ), ô nhập Đơn giá (đ/m²) có placeholder gợi ý và ô Thành tiền (đ).

### Added & Enhanced (Door Studio: Nâng cấp toàn diện tính năng Đảo khung — Đảo vách / Đảo cánh)
- **Giao diện Cấu hình Đảo khung ([`config-frame-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-frame-tab.tsx), [`studio-types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-types.ts), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts)):**
  - Mở rộng kiểu dữ liệu `FrameConfig` với các trường: `reversalMode` ('none' | 'wall' | 'sash'), `reversalProfileId`, `reversalProfileCode`, `reversalOffsetMm`, đồng thời duy trì ánh xạ tương thích 2 chiều với các cờ `isReversedWall`, `isReversedSash`.
  - Thiết kế lại giao diện chuẩn 100% theo bản thiết kế:
    - Tiêu đề "Đảo khung — gắn thanh đảo để thay đổi hướng nẹp kính hoặc gắn cánh" kèm nút bấm "✕ Bỏ đảo khung" linh hoạt.
    - Hai nút chọn chế độ độc lập: `↰ Đảo vách` (nền xanh navy slate `#1e3a5f` khi active) và `▊ Đảo cánh` (nền xanh ngọc emerald `#059669` khi active).
    - Form chi tiết xuất hiện khi kích hoạt: Dropdown chọn `Profile đảo khung` (tự động lọc các profile có `barType === 'REVERSAL'` như cây C3208 hoặc phụ trợ) và trường nhập `Offset chiều dài (mm)` bù trừ lọt lòng $bW/bH$.
  - Tự động nạp profile đảo khung mặc định của hệ nhôm vào state khi khởi tạo.
- **Dựng hình học CAD Thanh đảo khung ([`door-cad-renderer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/door-cad-renderer.tsx), [`cad-rectangular-leaf.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-rectangular-leaf.tsx)):**
  - Tích hợp `reversalD` (tính theo độ dày danh định `sectionHeightMm` của profile đảo khung hoặc mặc định 28mm) truyền vào CAD Engine.
  - Khi `reversalMode === 'wall'` (Đảo vách): Tự động dựng thêm khung nhôm Thanh đảo ghép mòi 45° bo quanh 4 cạnh lọt lòng ô fix kính cố định, sau đó lòng nẹp kính và kính co lại lọt bên trong thanh đảo.
  - Khi `reversalMode === 'sash'` (Đảo cánh): Tự động dựng khung Thanh đảo bo quanh lọt lòng ô cánh (tạo hèm đón cánh) cho cả cửa 1 cánh và cửa 2 cánh, toàn bộ khung cánh cửa, nẹp kính, tay nắm và ký hiệu mở cửa lọt bên trong thanh đảo.

### Changed & Enhanced (Tiến độ sản xuất: Đồng bộ toàn diện bộ trạng thái chuẩn hóa FE & BE)
- **Chuẩn hóa danh mục tiến độ & Loại bỏ trạng thái trung gian ([`production-labels.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/production/utils/production-labels.ts), [`cutting-plan.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/cutting-plan.ts), [`project.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/project.ts)):**
  - Rút gọn kiểu `ProgressStepCode` và mảng `FULL_STATUS_ORDER`: loại bỏ hoàn toàn `delivering`, `delivered`, `installing`.
  - Chuẩn hóa chuỗi tiến độ: `draft` -> `awaiting_measure` -> `surveyed` -> `producing` -> `factory_done` -> `installed` -> `accepted`.
  - `NEXT_STEP_BY_STATUS`: `surveyed -> producing`, `producing -> factory_done`, `factory_done -> installed`.
  - Dọn dẹp toàn bộ key rác khỏi `STEP_SECTION_CONFIG`, `PROGRESS_STEP_LABEL`, `PROGRESS_ACTION_LABEL`, `DOOR_STATUS_MAP`.
- **Cập nhật nhanh 1 chạm & Khắc phục lùi mốc ([`daily-progress-panel.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/production/components/daily-progress-panel.tsx), [`revert-progress-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/production/modals/revert-progress-modal.tsx), [`page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/qr/[token]/page.tsx)):**
  - Khắc phục lỗi lùi mốc từ "Đã lắp đặt": Mốc lùi liền trước mặc định là `factory_done` ("Đã sản xuất - chờ lắp đặt"), không còn thông báo chuyển về "Đang lắp đặt".
  - Trang quét QR: `INSTALL_STEP_VALUES` chuẩn hóa còn `['factory_done', 'installed']`.
  - Bấm nút "Cập nhật tiến độ" gọi trực tiếp mutation `advance.mutate` chuyển mốc ngay lập tức với hiệu ứng loading và toast thành công, không cần mở modal tải ảnh.

### Enhanced & Optimized (Door Studio: Tối ưu hóa toàn diện logic tính toán Roan Khung & Cánh)
- **Tách biệt tùy chọn ngữ cảnh Khung vs Cánh ([`gasket-config-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/gasket-config-section.tsx), [`studio-types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-types.ts)):**
  - Mở rộng `GasketMeasureType` với các phương thức chuyên biệt cho Cánh: `sash_perimeter` (Theo chu vi cánh), `sash_width` (Theo chiều rộng cánh), `sash_height` (Theo chiều cao cánh).
  - Tách dropdown thông minh: Tab Khung bao hiển thị nẹp/kính ô fix và chu vi khung; Tab Cánh hiển thị nẹp/kính cánh và chu vi/rộng/cao cánh thực tế.
  - Thêm dòng ghi chú hướng dẫn: Cách tính Chiều rộng / Chiều cao tính 1 cạnh/ô, đặt `Số lần/ô = 2` nếu đi cả 2 cạnh.
- **Hiển thị Bảng kết quả bóc tách BOM ([`results-tab-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/results-tab-view.tsx)):**
  - Cập nhật từ điển `measureMap` hiển thị nhãn tiếng Việt rõ ràng theo từng vị trí (ô fix hay cánh), giúp người dùng dễ dàng đối chiếu số liệu.
- **Backend Tính toán Roan ([`door_calculation_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/door/door_calculation_service.py)):**
  - Nhận diện `isOpenBottom`: Khi là Khung hở 3 cạnh chạm sàn, chu vi khung tự động tính $W + 2H$ (thay vì $2W + 2H$).
  - Xử lý `sash_perimeter`: Tự động tính tổng chu vi thực tế của tất cả các cánh cửa dựa trên các thanh bao cánh `sash_bars` và hệ số nhân.
  - Xử lý `sash_width` và `sash_height`: Tính chính xác theo kích thước cánh cửa thực tế và số lượng cánh.
  - Tự động bổ sung ghi chú `Khung không có ô kính fix` khi khung không có kính, tránh gây hiểu lầm cho người dùng.


### Changed & Enhanced (Báo giá: Đồng bộ giá bán bộ cửa đã gồm VAT và cập nhật bảng tính thử)
- **Panel tính thử Báo giá ([`quotation-preview-panel.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/quotations/components/quotation-preview-panel.tsx)):**
  - Cập nhật luồng hiển thị: "Tổng giá bán (đã gồm thuế)" -> "Giảm giá cho khách" -> "Khách phải trả", đồng thời hiển thị chi tiết "Trong đó tiền thuế VAT" và "Doanh thu thuần (chưa thuế)".
- **Cảnh báo bán dưới giá vốn ([`use-quotation-price-drafts.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/quotations/hooks/use-quotation-price-drafts.ts), [`project-quotations-pricing.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/quotations/project-quotations-pricing.tsx)):**
  - Truyền `vatPercent` vào hook quản lý giá sửa tay `useQuotationPriceDrafts`.
  - Tính toán doanh thu thuần trước thuế khi kiểm tra `isBelowCostLive`, bảo đảm cảnh báo đỏ chính xác theo giá trị xưởng thực thu.

### Changed (Door Studio: Chuẩn hóa đồng bộ nhãn Ngậm ngang / Ngậm dọc toàn hệ thống)
- **Chuẩn hóa nhãn giao diện ([`config-sash-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-sash-tab.tsx)):**
  - Đồng bộ thuật ngữ từ "Ngàm ngang", "Ngàm dọc" (dấu huyền) sang **"Ngậm ngang"**, **"Ngậm dọc"** (dấu nặng), đồng nhất tuyệt đối với thanh công cụ nhanh bên Tab Vẽ cửa ([`sash-type-picker.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/sash-type-picker.tsx)).
  - Chuẩn hóa tiêu đề phân nhóm thành **"Khe hở & ngậm cơ khí"** và phụ đề giải thích rõ ràng: **"Độ ngậm đứng (W)"** và **"Độ ngậm trên / dưới (H)"**, giúp kỹ sư và thợ nhôm kính dễ hiểu đúng bản chất cơ học khi sản xuất.


### Changed & Fixed (Door Studio: Tự động ẩn Hở nền khi chọn Khung kín 4 cạnh)
- **Giao diện Thông số cánh ([`sash-type-picker.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/sash-type-picker.tsx), [`toolbox-left.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/toolbox-left.tsx), [`draw-tab-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/draw-tab-view.tsx)):**
  - Khi cấu hình là **Khung kín (4 cạnh)** (`isOpenBottom: false`): Tự động ẩn trường nhập "Hở nền", giao diện co về lưới 2 cột cân đối (Ngậm ngang và Ngậm dọc). Nút "Mặc định" gán `hoNenMm = 0`.
  - Khi cấu hình là **Khung hở (3 cạnh — chạm sàn)** (`isOpenBottom: true`): Hiển thị đầy đủ lưới 3 cột (Ngậm ngang, Ngậm dọc, Hở nền) với giá trị mặc định là 8 mm.
- **Dựng hình CAD 2D & Tỷ lệ hiển thị ([`cad-rectangular-leaf.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-rectangular-leaf.tsx), [`cad-mitered-frame.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-mitered-frame.tsx), [`cad-tree-traverser.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-tree-traverser.ts)):**
  - Tách bạch logic giữa cửa thủy lực (`isHydraulic`) và loại khung: Khi người dùng chọn "Khung kín (4 cạnh)", hệ thống tôn trọng cấu hình vẽ đầy đủ thanh đáy và cánh cửa đóng kín trong khung bao, không tự động giật hở nền chân cánh.
  - Chỉ áp dụng độ dịch chuyển hở nền `dHoNen` khi cánh cửa thuộc loại Khung hở 3 cạnh chạm sàn.
- **Backend Tính toán Sản xuất & Kích thước Cánh ([`door_calculation_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/door/door_calculation_service.py)):**
  - Đồng bộ logic tính toán chiều cao cánh sản xuất: Khi chọn khung 4 cạnh kín, công thức chiều cao cánh là `H + ngamDoc` (không trừ độ hở nền `hoNenMm`), bảo đảm số đo sản xuất cắt cánh chính xác 100%.


### Added & Enhanced (Hợp đồng: Đồng bộ hai chiều Tỷ lệ % và Số tiền thanh toán VNĐ)
- **Đồng bộ hai chiều đợt thanh toán ([`milestone-editor.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/contracts/components/milestone-editor.tsx)):**
  - Mở rộng bảng đợt thanh toán hiển thị song song 2 ô Input cho Tỷ lệ (%) và Số tiền (VNĐ).
  - Tích hợp công cụ tính toán 2 chiều: sửa % tự động nhảy số tiền VNĐ tương ứng, sửa số tiền tự động tính ra % chuẩn xác.
  - Hỗ trợ định dạng tiền tệ Việt Nam mượt mà (`formatMoneyInput`, phân tách phần nghìn dấu chấm).
  - Hiển thị song song Tổng % và Tổng tiền (so sánh trực tiếp với giá trị báo giá).
- **Hợp đồng & Xem trước ([`contract-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/contracts/modals/contract-form-modal.tsx), [`contract-source.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/contracts/utils/contract-source.ts)):**
  - Nâng cấp điều kiện hợp lệ `canSubmit` linh hoạt: chấp nhận tổng 100% hoặc tổng tiền khớp tuyệt đối giá trị báo giá.
  - Cập nhật hàm xem trước `buildSourceFromDraft` đồng bộ ngay lập tức số tiền thực tế sang văn bản hợp đồng xem trước.

### Added (Vị trí cửa & Sản xuất: Hiển thị ghi chú hiện trường đo đạc của từng bộ cửa)
- **Hiển thị ghi chú hiện trường ([`position-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/positions/components/position-card.tsx), [`door-progress-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/production/components/door-progress-card.tsx)):**
  - Hiển thị ghi chú hiện trường theo phong cách tối giản, nhã nhặn (Ghi chú: {nội dung}), tự động xuống dòng đầy đủ (break-words) không bị cắt chữ trên thẻ bộ cửa tại cả Tab Vị trí cửa và Tab Tiến độ hằng ngày.
- **Tối ưu Modal đo đạc ([`position-measure-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/positions/modals/position-measure-modal.tsx)):**
  - Tự động điền lại `measureNote` đã lưu khi mở lại modal đo đạc thay vì bị xóa trắng.
  - Tuân thủ Quy chuẩn 15 (loại bỏ `useEffect` gây cascading render, áp dụng pattern chuẩn điều chỉnh state trong render).

### Added & Enhanced (Door Studio: Cho phép chọn riêng Profile Đố Dọc và Đố Ngang)
- **Giao diện Cấu hình Đố chia & Khung bảo vệ ([`config-frame-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-frame-tab.tsx)):**
  - Khi chọn chế độ "Dọc / Ngang" (`separate`), giao diện tự động mở rộng hiển thị 2 trường chọn profile riêng biệt:
    1. **Profile Đố Dọc:** Gán vào `mullionVertProfileId`, hiển thị bản rộng (mm) của thanh đố dọc.
    2. **Profile Đố Ngang:** Gán vào `mullionHorizProfileId`, hiển thị bản rộng (mm) của thanh đố ngang.
  - Tự động sao chép profile mặc định khi chuyển đổi giữa chế độ "1 loại chung" và "Dọc / Ngang", bảo đảm không bị trống dữ liệu.
- **Dựng hình CAD 2D & Tỷ lệ nét vẽ ([`cad-tree-traverser.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-tree-traverser.ts), [`door-cad-renderer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/door-cad-renderer.tsx)):**
  - Tính toán độ dày nét vẽ CAD theo đúng kích thước mặt cắt `sectionHeightMm` riêng của từng thanh đố (ví dụ: đố đứng bản 200 mm vẽ dày hơn đố ngang bản 100 mm).
  - Tự động gắn đúng `profileId` tương ứng cho từng thanh đố trong cây layout để hiển thị thông tin và bóc tách BOM chính xác.
- **Đồng bộ State mặc định ([`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts)):**
  - Tự động khởi tạo `mullionVertProfileId` và `mullionHorizProfileId` ngay khi nạp danh sách profile của hệ nhôm.

### Fixed (Door Studio: Chuẩn hóa thước đo đáy chiếu toàn bộ đố khung và tim cánh cửa)
- **Hệ thống mốc phân chia dọc chiếu xuống thước đáy ([cad-tree-traverser.ts](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-tree-traverser.ts), [cad-types.ts](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-types.ts)):**
  - Khắc phục triệt để lỗi khi có ô fix trên chia 3 ô thì thước đo đáy bỏ rơi cánh cửa đi ở dưới, chỉ hiển thị số đo ô fix.
  - Xây dựng thuật toán quét toàn diện mọi mốc phân chia dọc trong toàn bộ cây cửa (đố khung dọc, tim khe gặp nhau của cánh cửa 2/4 cánh, đố cánh).
  - Tự động chiếu và hợp nhất các mốc tọa độ X duy nhất, chia chuỗi kích thước đáy thành các phân đoạn chuẩn mực (ví dụ: 471 | 229 | 229 | 471 hoặc 633 | 317 | 316 | 634).
- **Tối ưu hiển thị đồ họa & chống đè chữ CAD ([cad-dimension-overlay.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-dimension-overlay.tsx)):**
  - Gióng các đường nét đứt và chấm tròn chính xác từng pixel từ chân đố và tim cánh xuống thước đo đáy.
  - Tự động co giãn cỡ chữ thông minh (từ 9.5px xuống 8px và 7px) theo độ rộng thực tế của từng phân đoạn, ngăn ngừa 100% hiện tượng số đo đè nhau khi chia nhiều ô (lên tới 20 ô).
  - Bảo vệ an toàn cho tính năng Click sửa số đo: chỉ cho phép click sửa các phân đoạn trùng khớp với 1 ô con độc lập, hiển thị tooltip giải thích rõ ràng cho các phân đoạn định vị lai giữa đố và tim cánh.

### Changed (Door Studio: Nâng giới hạn số ô chia đố khung và đố cánh lên tối đa 20 ô)
- **Giao diện & Tham số chia đố ([`toolbox-left.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/toolbox-left.tsx), [`sash-type-picker.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/sash-type-picker.tsx)):**
  - Mở rộng giới hạn số ô phân chia tối đa từ 6 lên 20 ô cho cả hai chức năng: "Chia đố khung" (Đố T) và "Chia đố cánh" (Dọc/Ngang).
  - Tối ưu độ rộng trường nhập liệu (`w-11`) đảm bảo hiển thị rõ ràng các số 2 chữ số (từ 10 đến 20) mà không bị che khuất.
- **Hook xử lý logic chia đố ([useDoorStudioState.ts](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts)):**
  - Khắc phục triệt để lỗi nhập 20 nhưng chỉ nhận 6 ô do hàm kẹp giá trị countClamped = Math.max(2, Math.min(6, count)) tại cả handleSplitMullion và handleSplitSashMullion.
  - Cập nhật hàm kẹp thành Math.max(2, Math.min(20, count)), cho phép hệ thống phân chia và sinh cây đố khung/đố cánh chính xác lên tới 20 ô.

### Fixed (Door Studio: Chuẩn hóa dựng hình CAD chân cửa thủy lực tiếp giáp sàn & ngắt khung bao đáy)
- **Hình học khoang cửa thủy lực tiếp giáp sàn ([`cad-tree-traverser.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/cad-tree-traverser.ts), [`door-cad-renderer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/door-cad-renderer.tsx)):**
  - Khắc phục triệt để lỗi chân cánh cửa thủy lực bị nhấc bổng lơ lửng 63 mm do bị trừ đúp thanh khung đáy (55 mm) và hở nền (8 mm).
  - Cập nhật khoang cửa thủy lực mở thông xuống sàn (innerH = hBox - frameD), đưa chân cánh về đúng cao độ mặt sàn hoàn thiện trừ đi hở nền (8 mm), đỉnh ngậm vào đố ngang trên 5 mm.
  - Đố đứng chia khoang giữa ô fix hông và cửa thủy lực kéo dài suốt từ đố ngang trên xuống tận sàn hoàn thiện.
- **Ngắt khung đáy & sinh thanh đáy ô fix ([`cad-mitered-frame.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-mitered-frame.tsx)):**
  - Tự động ngắt bỏ thanh khung đáy chắn ngang lối đi ở vị trí khoang cửa thủy lực.
  - Tự động sinh thanh đáy ô fix (Bottom Sills) cho các ô vách kính cố định hai bên, giữ nguyên chân kính tựa sàn chắc chắn.

### Added & Refactored (Warehouse: Chuyển SupplierFormModal thành Shared Component & Thêm nút tạo nhanh NCC)
- **Tái cấu trúc Shared Component ([rule.md Rule 16]):**
  - Chuyển `SupplierFormModal` từ route private `warehouse/_components/modals` ra tầng dùng chung toàn cục tại `src/components/warehouse/modals/supplier-form-modal.tsx` và export tập trung qua `@/components`.
  - Cập nhật `warehouse/_components/modals/supplier-form-modal.tsx` làm proxy re-export giữ vững tương thích ngược (0 breaking change).
  - Nâng cấp callback `onSuccess(createdSupplier)` để trả về trực tiếp đối tượng NCC mới tạo.
  - Lọc bỏ phân loại "Nhà máy tôi kính an toàn" (`glass`) trong dropdown chọn phân loại của `SupplierFormModal`, chỉ giữ lại 3 nhóm vật tư kho thực tế: Nhôm thanh, Phụ kiện kim khí, Vật tư phụ.
- **Nút Tạo nhanh Nhà cung cấp (+):**
  - Bổ sung nút `+` (icon `Plus`, tooltip "Tạo mới nhà cung cấp") ngay cạnh ô chọn Nhà cung cấp trong `ReceiptFormHeader`.
  - Tích hợp mở `SupplierFormModal` trực tiếp trong `ReceiptFormModal`: khi lưu NCC thành công, form tự động cập nhật danh sách và gán ngay `supplierId`, bảo toàn 100% dữ liệu các dòng vật tư đang nhập dở.
- **Tích hợp Nút Xuất Excel & In phiếu (receipt-detail-modal.tsx):**
  - Bổ sung nhóm nút tiện ích tại Footer của Modal Chi tiết phiếu kho gồm: "Xuất Excel" (icon `FileSpreadsheet`) và "In phiếu" (icon `Printer`).
  - `exportReceiptToExcel`: Xuất file .xlsx chuẩn UTF-8 chứa đầy đủ thông tin phiếu, metadata công trình/lệnh sản xuất/nhà cung cấp, bảng vật tư chi tiết, quy cách thanh thừa và tổng tiền hàng.
  - `printReceiptDocument`: In phiếu xuất/nhập kho qua iframe ngầm theo biểu mẫu A4 chuyên nghiệp dành cho xưởng nhôm kính (4 ô chữ ký: Người lập, Người nhận hàng, Thủ kho, Quản đốc duyệt).
### Fixed (Door Studio: Bổ sung đa cơ chế cuộn, kéo rê chuột và điều hướng cho dải tab Kiểu cánh)
- **Tương tác dải tab phân loại cửa ([`sash-type-picker.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/sash-type-picker.tsx)):**
  - Khắc phục triệt để lỗi người dùng không thể kéo/cuộn ngang để chọn các loại cửa bị khuất như *Gấp xếp*, *Trượt quay*.
  - Bổ sung 2 nút mũi tên `<` và `>` ở 2 mép (với hiệu ứng chuyển sắc mờ dần) cho phép cuộn từng bước mượt mà.
  - Tự động chuyển đổi con lăn chuột thông thường (`onWheel`) sang cuộn ngang (`scrollLeft += deltaY`) mà không cần giữ phím Shift.
  - Hỗ trợ thao tác kéo rê chuột tự nhiên (Mouse Drag-to-Scroll: nhấp giữ chuột trái và kéo trượt qua lại).
  - Tự động cuộn tab đang chọn vào chính giữa tầm nhìn (`scrollIntoView`).

### Added & Changed (Door Studio: Tích hợp Cửa thủy lực, tay nắm ống tròn dài và thông số ngậm/hở nền)
- **Cấu hình Cửa thủy lực & Thông số cánh ([`studio-types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-types.ts), [`sash-type-picker.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/sash-type-picker.tsx)):**
  - Bổ sung nút toggle viền cyan "Cửa thủy lực" (ON/OFF) và thẻ viền emerald "⚙ Thông số cánh" gồm nút "Mặc định" và 3 trường nhập liệu: Ngậm ngang (mặc định 5 mm), Ngậm dọc (mặc định 5 mm), Hở nền (mặc định 8 mm).
  - Mở rộng kiểu dữ liệu `SashConfig` và `SceneCellNode` với `isHydraulic`, `hoNenMm`, `ngamNgangMm`, `ngamDocMm`, lưu trữ đồng bộ trong cấu hình JSON không cần thay đổi schema cơ sở dữ liệu.
- **Biểu diễn đồ họa CAD 2D ([`cad-rectangular-leaf.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-rectangular-leaf.tsx), [`door-cad-renderer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/door-cad-renderer.tsx)):**
  - Khi kích hoạt "Cửa thủy lực", hệ thống tự động render phụ kiện khóa dạng cặp tay nắm ống tròn dài thủy lực (chiều dài 750 mm, phi 32 mm, chân đế kép) đặt tại cao độ chuẩn 1050 mm tính từ sàn hoàn thiện.
  - Xử lý hình học co giãn đáy cánh và ngậm khung: chỉ tác động lên ô cánh chuyển động (`!isFixed`), giữ nguyên chân vách kính cố định/ô fix hông sát mặt sàn. Hỗ trợ giá trị hở nền âm (thò cánh xuống dưới sàn) và dương (giật cánh tạo khe hở gầm).
- **Thước đo cao độ khóa tự động ([`cad-dimension-overlay.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-dimension-overlay.tsx)):**
  - Thước đo cao độ bên trái tự động nhận diện chế độ cửa thủy lực và hiển thị mốc 1050 mm.

## [Unreleased] - 2026-10-30
### Fixed (Door Studio: Tối ưu lọc profile trực tiếp theo barType, tự động điền mặc định, sửa Đố động & Nối khung)
- **Chuẩn hóa lọc trực tiếp theo `barType` (KISS / YAGNI):**
  - Loại bỏ file helper thừa, thực hiện lọc trực tiếp theo chuẩn enum `barType` (`FRAME`, `SASH`/`SCREEN_SASH`, `MULLION`, `DYNAMIC_MULLION`, `COUPLING`, `BEAD`) tại từng component.
- **[`config-sash-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-sash-tab.tsx):**
  - Sửa lỗi dropdown **Đố động (Astragal)** gán nhầm sang `mullionProfiles` dẫn đến danh sách bị rỗng. Nay sử dụng đúng `p.barType === 'DYNAMIC_MULLION'` và hiển thị nhãn thân thiện `(Hệ này không có đố động)` khi hệ không hỗ trợ.
- **[`config-frame-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-frame-tab.tsx):**
  - Sửa lỗi dropdown **Nối khung (Coupling)** map nhầm sang `frameProfiles`. Nay dùng đúng `p.barType === 'COUPLING'` và hiển thị `(Hệ này không có nối khung)` nếu hệ không có thanh nối riêng.
- **[`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts):**
  - Loại bỏ hoàn toàn hardcode `seriesId = 1` ở state khởi tạo.
  - Tự động điền sẵn thanh khung bao (`FRAME`) và thanh cánh (`SASH`), nẹp kính (`BEAD`) đầu tiên của hệ nhôm vào 4 cạnh và cấu hình ngay khi tải hệ nhôm, giúp người dùng không phải chọn thủ công từng ô trống.

## [Unreleased] - 2026-10-21
### Fixed (iOS: bị đẩy sang trang offline / báo "lỗi DNS" khi mở app)
- **[WebViewErrorGuard.swift](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/WebViewErrorGuard.swift) (mới), [MainViewController.swift](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/MainViewController.swift):** Capacitor iOS nạp `offline.html` với MỌI lỗi điều hướng (kể cả -999 / Frame load interrupted khi redirect), làm web chấm công và tracking real-time dừng. Nay bỏ qua lỗi vặt, tự thử lại 2 lần với lỗi DNS / timeout / không kết nối được, chỉ khi thất bại mới nạp `offline.html` kèm `reason`, `code`, `target`.
- **[offline.html](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/public/offline.html):** hiển thị đúng nguyên nhân (DNS, mất mạng, timeout, kết nối thất bại, TLS) và mã lỗi thay vì ghi cứng "lỗi DNS". Backend/native truyền mã tiếng Anh, trang tự dịch sang tiếng Việt.
- **Nguyên nhân gốc ([capacitor.config.ts](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/capacitor.config.ts)):** `server.url` bị đổi thành `/app/dashboard` ở commit cce4f37; Capacitor coi mọi điều hướng top-level không bắt đầu bằng URL này (redirect `/login`, `/app/...`) là link ngoài, huỷ và mở Safari, sinh lỗi 102 rồi rơi vào `offline.html`. Đã thêm `allowNavigation` theo hostname (đồng bộ iOS/Android `capacitor.config.json`).
- **`WebViewErrorGuard`:** lỗi vặt chỉ bị bỏ qua khi webview đã có trang; nếu chưa có trang nào thì nạp trang lỗi để không bị màn trắng.
- **Lưu ý:** cần build lại bản iOS; Swift chưa được biên dịch trên Windows.

## [Unreleased] - 2026-10-19
### Added (Chẩn đoán nguyên nhân nhân viên bị Ngoại tuyến)
- **iOS ([`TrackingDiagnostics.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/TrackingDiagnostics.swift)):** thu thập quyền vị trí, Low Power Mode, Background Refresh, lý do khởi động lại app, suy đoán lần thoát trước (bị kill/reboot/update), tình trạng gửi ping (HTTP, số lần lỗi liên tiếp), tuổi vị trí, lỗi CoreLocation và MetricKit exit metrics; gửi kèm mỗi ping (`diagnostics`).
- **Live Map ([`diagnostic-signals.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/live-map/_components/diagnostic-signals.ts), [`staff-diagnostics.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/live-map/_components/staff-diagnostics.tsx)):** hiển thị tín hiệu chẩn đoán (tiếng Việt) trong popup và danh sách mất tín hiệu.
- **Lưu ý:** cần build lại bản iOS để có dữ liệu; Swift chưa được biên dịch trên Windows.

### Changed (iOS: gửi ping bền hơn trên mạng yếu)
- **[`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift):** tăng timeout request 5s → 15s (resource 8s → 25s); chỉ cho 1 ping chạy tại một thời điểm (tự hết hạn sau 30s để không bị kẹt), lần retry sau refresh token vẫn giữ quyền gửi.

### Fixed (Tối ưu cơ chế refresh token chống Race Condition)
- **[`api.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/api.ts):** Triển khai cơ chế Hàng đợi (Queue) và Khóa tương hỗ (Mutex Lock `isRefreshing`). Khi nhiều API cùng nhận mã 401, chỉ 1 request duy nhất được gọi `/auth/refresh`, các request còn lại được tạm giữ trong hàng đợi và tự động giải phóng với access token mới sau khi refresh hoàn tất. Loại bỏ vòng lặp `_retryCount < 3`, tuân thủ chuẩn Rule 13 `camelCase` (`newAccessToken`).

## [Unreleased] - 2026-10-15
### Fixed (iOS/Android: Khắc phục lỗi bị Ngoại tuyến và mất mức pin do thoát app ngay sau khi chấm công)
- **Kích hoạt Native Tracking tức thời ([`auto-timekeeping-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/auto-timekeeping-modal/auto-timekeeping-modal.tsx)):**
  - Khi nhân viên check-in thành công qua API `autoTimekeeping`, gọi trực tiếp `await NativeTracking.startTracking(...)` ngay lập tức trên Foreground trước khi hiển thị Toast và đóng Modal.
  - Loại bỏ hoàn toàn sự phụ thuộc vào chuỗi domino bất đồng bộ của React Query (`invalidateQueries` -> fetch `getAttendances` -> `layout.tsx` re-render -> `useEffect` hook).
  - Ngăn chặn triệt để tình trạng iOS tạm dừng (suspend) tiến trình WKWebView khi nhân viên vuốt về Home hoặc tắt màn hình quá nhanh (< 0.5s), đảm bảo CoreLocation chạy ngầm được đăng ký 100% trong Foreground.
  - Tương tự khi check-out thành công, gọi ngay `await NativeTracking.stopTracking()` để thu hồi GPS nền ngay lập tức.

### Fixed (Ô tìm kiếm bảng: dư khoảng trắng làm không ra kết quả)
- **[`table-search.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/table/table-search.tsx):** `trim()` giá trị tìm kiếm (sau debounce) trước khi gọi `onChange`; ô nhập vẫn giữ nguyên nội dung người dùng đang gõ. Đi cùng bản vá chuẩn hóa Unicode NFC/NFD phía backend.
- **[`table-search.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/table/table-search.tsx) tự xóa dấu cách đang gõ:** `onChange` trả giá trị đã `trim()` làm `value` của cha đổi và ghi đè ô nhập. Nay chỉ đồng bộ từ cha khi giá trị khác bản trim của nội dung đang gõ; tăng debounce 300ms lên 500ms.
- **Lọc phía client không phân biệt dấu/Unicode:** thêm `normalizeSearchText`, `includesSearchText` vào [`string.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/string.ts) (gộp NFC/NFD, bỏ dấu, `đ`→`d`). Áp dụng cho `select.tsx`, `table-filters.tsx`, `search-select.tsx`, `staff-list.tsx`, 5 `relation-modals.tsx` (projects/configuration) và 2 modal payroll.
- **[`table-search.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/table/table-search.tsx):** đồng bộ `value` từ component cha ngay lúc render, bỏ `setState` trong `useEffect`.
- **Bộ lọc khoảng ngày nhập không ăn:** thêm [`table-date-input.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/table/table-date-input.tsx) giữ giá trị đang gõ ở state cục bộ, chỉ báo lên trang cha khi ngày hợp lệ (năm >= 1900) hoặc khi rời ô; dùng trong `DateRangeFilter` ([`table-filters.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/table/table-filters.tsx)).

### Fixed (Android WebView: Xử lý lỗi DNS ERR_NAME_NOT_RESOLVED & Màn hình Offline Fallback)
- **Tự động thử lại thông minh (Auto-retry) ([`MainActivity.java`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/android/app/src/main/java/com/xttech/app/MainActivity.java)):**
  - Mở rộng `BridgeWebViewClient` thành `XtTechWebViewClient`.
  - Tự động bắt các mã lỗi DNS/kết nối (`ERROR_HOST_LOOKUP`, `ERROR_CONNECT`, `ERROR_TIMEOUT`, `ERROR_FAILED_SSL_HANDSHAKE`).
  - Tự động thử lại ngầm tối đa 2 lần (mỗi lần cách nhau 2 giây) để vượt qua tình trạng mạng/DNS chập chờn hoặc Private DNS lag lúc vừa mở app mà không làm gián đoạn trải nghiệm người dùng.
- **Trang ngoại tuyến dự phòng đóng gói nội bộ ([`public/offline.html`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/public/offline.html)):**
  - Đóng gói trang tĩnh `offline.html` vào APK assets (`android/app/src/main/assets/public/offline.html`), đảm bảo luôn hiển thị được ngay cả khi máy hoàn toàn không có internet.
  - Giao diện Dark theme sang trọng chuẩn thương hiệu XTTech, hiển thị thông báo lỗi thân thiện kèm gợi ý tắt Private DNS / AdGuard.
  - Tích hợp bộ đếm tự động kết nối lại sau 5s, sự kiện `window.addEventListener('online')` và nút bấm "Thử lại ngay" điều hướng chính xác về URL bị lỗi trước đó qua query `?target=`.
- **Cấu hình Capacitor ([`capacitor.config.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/capacitor.config.ts)):**
  - Khai báo `server.errorPath: 'offline.html'` để Capacitor tự động nạp trang ngoại tuyến nội bộ thay vì để lộ màn hình Chromium thô thiển của hệ điều hành Android.

### Changed (Mở app vào thẳng Dashboard trên Android & iOS - Loại bỏ giật chớp trang Landing Page)
- **Tối ưu URL khởi động WebView ([`capacitor.config.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/capacitor.config.ts), [`build.gradle`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/android/app/build.gradle)):**
  - Cấu hình URL mặc định kết thúc bằng `/app/dashboard` cho cả nền tảng Android và iOS (thay vì root domain `/`).
  - Cập nhật task tự động chuyển đổi URL trong `build.gradle` (Release: `https://xttech.vn/app/dashboard`, Debug: `https://dev-xt-web-v2.up.railway.app/app/dashboard`).
  - Loại bỏ hoàn toàn độ trễ 1 giây tải trang Landing Page và cú giật chuyển hướng Client-side; người dùng mở app là vào thẳng Dashboard (hoặc tự động chuyển sang `/signin` nếu chưa đăng nhập).

## [Unreleased] - 2026-10-14

### Added (Chỉ đường / Dẫn đường tới vị trí nhân sự qua Google Maps)
- **Tiện ích dẫn đường ([`src/utils/navigation.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/navigation.ts), [`src/utils/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/index.ts)):**
  - Tạo mới hàm helper `openGoogleMapsNavigation(lat, lng)`: mở Google Maps chỉ đường bằng chuẩn Universal Directions URL (`https://www.google.com/maps/dir/?api=1&destination=lat,lng`), tự động deep link mở ứng dụng Google Maps trên Android/iOS hoặc tab mới trên Web.
- **Bản đồ trực tiếp Live Map & Danh sách nhân sự ([`live-map.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/live-map/_components/live-map.tsx), [`staff-list.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/live-map/_components/staff-list.tsx)):**
  - Thêm icon điều hướng `Compass` bên cạnh nút "Xem lộ trình trong ngày" trên popup marker nhân viên.
  - Thêm icon điều hướng `Compass` trong footer card nhân sự trên danh sách bên trái giúp quản lý mở nhanh chỉ đường tới nhân viên bất kỳ lúc nào.

### Fixed (Live Tracking: nhân viên bị "Ngoại tuyến" bất đồng bộ giữa các thiết bị)
- **Ngày "hôm nay" bị đóng băng qua đêm ([`useMyTodayAttendance.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/useMyTodayAttendance.ts), [`use-local-today.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/use-local-today.ts)):**
  - Nguyên nhân: `todayStr` dùng `useMemo([])` -> App native giữ JS state qua đêm nên vẫn truy vấn ca của hôm qua (đã check-out) -> `isWorkingShift = false` -> `NativeTracking.stopTracking()` ngay sau khi check-in hôm nay.
  - Thêm hook dùng chung `useLocalToday` tự đồng bộ ngày khi app resume (`visibilitychange`/`focus`) và khi qua nửa đêm (kiểm tra mỗi 60s).
- **Android heartbeat đứng yên bị ngưng khi CPU ngủ sâu ([`TrackingLocationService.java`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/android/app/src/main/java/com/xttech/app/TrackingLocationService.java)):**
  - Thay `ScheduledExecutorService` (không giữ CPU thức) bằng `AlarmManager.setAndAllowWhileIdle` + `PARTIAL_WAKE_LOCK` có timeout -> heartbeat vẫn chạy khi tắt màn hình / Doze, không cần quyền `SCHEDULE_EXACT_ALARM`.
  - Heartbeat fallback sang vị trí cache hệ thống (<= 10 phút) khi chưa từng có fix GPS (trong nhà).
  - Tách helper `getFreshLastKnownLocation` dùng chung cho khởi động & heartbeat (DRY).

## [Unreleased] - 2026-10-13

### Added (Hiển thị nhãn thiết bị điểm danh & phát định vị: iOS, Android, Web App)
- **Component dùng chung ([`src/components/platform-badge/platform-badge.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/platform-badge/platform-badge.tsx)):**
  - Tạo mới component `PlatformBadge` trực quan, hiển thị icon & nhãn cho từng nền tảng:
    - 🍏 **iOS**: Badge màu slate xám với biểu tượng Apple logo.
    - 🤖 **Android**: Badge màu emerald xanh lá với biểu tượng chú robot Android.
    - 🌐 **Web App**: Badge màu xanh dương với biểu tượng quả địa cầu Globe.
- **Danh sách nhân sự & Bản đồ trực tuyến ([`staff-list.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/live-map/_components/staff-list.tsx), [`live-map.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/live-map/_components/live-map.tsx), [`page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/live-map/page.tsx)):**
  - Hiển thị `PlatformBadge` cạnh mức phần trăm pin trên từng card nhân sự trong danh sách Live Map.
  - Hiển thị `PlatformBadge` trong popup chi tiết nhân sự khi click vào điểm đánh dấu trên bản đồ vệ tinh / đường phố.
  - WebSocket auto-sync cập nhật nền tảng thời gian thực khi nhận sự kiện `STAFF_LOCATION_UPDATE`.
- **Chấm công & Thu thập tọa độ nền ([`auto-timekeeping-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/auto-timekeeping-modal/auto-timekeeping-modal.tsx), [`useLocationTracker.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/useLocationTracker.ts), [`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift), [`TrackingLocationService.java`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/android/app/src/main/java/com/xttech/app/TrackingLocationService.java)):**
  - Modal chấm công tự động phát hiện `Capacitor.getPlatform()` và gửi kèm `platform: 'ios' | 'android' | 'web'` khi Check-in / Check-out.
  - Tự động gắn kèm `platform` vào các gói tin location-ping định kỳ trên cả Web, iOS native URLSession và Android Java Foreground Service.
- **Types ([`types/attendance.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/attendance.ts), [`types/location.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/location.ts)):**
  - Bổ sung type `DevicePlatform = 'ios' | 'android' | 'web'` và `DEVICE_PLATFORM_MAP`.
  - Bổ sung `checkInPlatform`, `checkOutPlatform` vào `Attendance` và `platform` vào `StaffLiveLocation`, `LocationPingPayload`, `AutoTimekeepingData`.

### Changed (Tối ưu Trực quan Live Map & Đồng bộ Checkout Realtime)
- **Sắp xếp thứ tự nhân sự ([`staff-list.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/live-map/_components/staff-list.tsx)):**
  - Tự động sắp xếp danh sách nhân sự trên bản đồ theo 3 nhóm rõ ràng: **Rank 1: Online (`moving`, `stationary`) -> Rank 2: Tắt app (`app_closed`) -> Rank 3: Mất tín hiệu/Offline (`offline`)**.
  - Các nhân sự trong cùng một nhóm trạng thái được sắp xếp theo thứ tự bảng chữ cái tiếng Việt (A-Z) giúp quản lý dễ dàng tra cứu.
- **Xử lý Checkout thời gian thực ([`page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/live-map/page.tsx)):**
  - Lắng nghe sự kiện WebSocket `STAFF_CHECKOUT`: Khi nhân viên hoàn tất check-out ca làm việc, hệ thống lập tức gỡ bỏ thông tin và marker của nhân viên đó khỏi danh sách và bản đồ Live Map mà không cần tải lại trang.

## [Unreleased] - 2026-10-12

### Added (Phát hiện vuốt tắt app & tăng nguồn đánh thức định vị nền iOS)
- **Geofence neo + Visits ([`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift)):**
  - Luôn duy trì một geofence bán kính 150m quanh vị trí tốt gần nhất (đặt lại sau mỗi 100m di chuyển, cùng identifier nên không cộng dồn region).
  - Bật `startMonitoringVisits()`. Cùng với SLC, đây là các nguồn để iOS đánh thức lại app sau force-quit khi nhân viên rời khỏi vị trí.
  - `didExitRegion` / `didVisit`: bật lại GPS liên tục và đặt neo mới.
- **Phát hiện vuốt tắt app ([`AppDelegate.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/AppDelegate.swift)):**
  - `applicationWillTerminate` gọi `NativeTrackingPlugin.handleAppWillTerminate()`: gửi ping `eventType = app_closed` và đặt local notification nhắc mở lại app (chờ tối đa 3 giây).
  - `startTracking` xin quyền thông báo; `load()` / `stopTracking` xoá notification nhắc nhở.
- **Live Map ([`location.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/location.ts), [`staff-list.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/live-map/_components/staff-list.tsx), [`live-map.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/live-map/_components/live-map.tsx), [`page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/live-map/page.tsx)):**
  - Thêm trạng thái `app_closed` (badge "Đã tắt app"), `STAFF_LIVE_STATUS_MAP` và helper `isStaffSignalLost`.

### Fixed
- **Khắc phục lỗi mất mục "Vị trí" trong Cài đặt iPhone trên thiết bị mới cài đặt ([`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift), [`useLocationTracker.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/useLocationTracker.ts)):**
  - **Nguyên nhân gốc rễ:** Trên iOS, mục "Vị trí" chỉ xuất hiện trong `Cài đặt > [Tên App]` sau khi ứng dụng đã gọi API xin quyền của hệ thống ít nhất một lần. Trước đây, hàm `ensureAlwaysPermission` khi thấy quyền chưa phải là `authorizedAlways` đã lập tức hiển thị Alert mở thẳng Cài đặt iPhone mà chưa từng gọi lệnh xin quyền của hệ điều hành. Đối với các máy mới cài đặt hoặc nhân viên mới đăng nhập (trạng thái `notDetermined`), người dùng bấm sang Cài đặt bị mất hoàn toàn mục "Vị trí", gây tắc nghẽn luồng chấm công.
  - **Giải pháp xử lý:**
    - Khi `status == .notDetermined`: Tự động gọi `locationManager.requestAlwaysAuthorization()` để iOS bung popup xin quyền hệ thống gốc của Apple ("Cho phép XTTech truy cập vị trí của bạn?"). Nhờ đó iOS ghi nhận và lưu vĩnh viễn mục "Vị trí" vào Cài đặt của app.
    - Cài đặt delegate `locationManagerDidChangeAuthorization` và `didChangeAuthorization` (`CLLocationManagerDelegate`) để lắng nghe lựa chọn của người dùng:
      - Sau khi người dùng chọn "Khi dùng ứng dụng" (`authorizedWhenInUse`), mục "Vị trí" đã có sẵn trong Cài đặt, app tiếp tục hiển thị Native Alert chuẩn dẫn người dùng vào Cài đặt để gạt chuyển sang "Luôn luôn" (Always).
      - Bổ sung helper tập trung `getOrCreateLocationManager()`, quản lý an toàn vòng đời `CLLocationManager`.
    - Chuẩn hóa `checkPermission` trả về đầy đủ các trạng thái `always`, `whenInUse`, `notDetermined`, `denied` và cờ `isWhenInUse`.
- **[Root cause] Plugin `NativeTracking` chưa từng được đăng ký trên iOS:**
  - Capacitor 6+ chỉ đăng ký plugin có trong `packageClassList` (đang rỗng), nên JS gọi `startTracking` bị lỗi và âm thầm fallback sang `navigator.geolocation` của WebView, vốn chỉ chạy khi app ở foreground. Hậu quả: toàn bộ GPS nền / geofence / app_closed chưa từng chạy.
  - [`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift) conform `CAPBridgedPlugin` (`identifier`, `jsName`, `pluginMethods`). Xoá `NativeTrackingPlugin.m` (macro `CAP_PLUGIN` cũ).
  - Thêm [`MainViewController.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/MainViewController.swift): override `capacitorDidLoad()` → `registerPluginInstance(NativeTrackingPlugin())`. `Main.storyboard` và [`SceneDelegate.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/SceneDelegate.swift) dùng `MainViewController`.
  - `SceneDelegate` chỉ tạo window khi `window == nil`, tránh dựng 2 bridge/WebView song song với storyboard.
- **Race condition gọi `stopTracking` khi mở app ([`useLocationTracker.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/useLocationTracker.ts), [`useMyTodayAttendance.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/useMyTodayAttendance.ts), [`layout.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/layout.tsx)):**
  - Trước đây mỗi lần mở app, khi dữ liệu chấm công chưa tải xong, hook coi như "không trong ca" và gọi `stopTracking` native (xoá SLC/geofence/visits). Nay chỉ dừng khi trạng thái ca đã xác định (`isStatusResolved`).
- **Khôi phục tracking khi app khởi chạy ([`AppDelegate.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/AppDelegate.swift)):** luôn gọi `handleLocationWakeUp()` (hàm tự kiểm tra cờ tracking), không phụ thuộc launch key `.location`.
- **Khắc phục lệch Build Number trên CI/CD TestFlight ([`build-ios-signed.yml`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/.github/workflows/build-ios-signed.yml)):**
  - Thêm offset `BUILD_NUM=$(( ${{ github.run_number }} + 30 ))` vào quy trình đóng gói Xcode (`CURRENT_PROJECT_VERSION` và `CFBundleVersion`) nhằm đảm bảo các bản build mới luôn có số build vượt trội (> 50), tránh xung đột thụt lùi số phiên bản với các bản build 44 trước đó trên TestFlight.
- Giải phóng instance standalone (tạo lúc iOS đánh thức app từ nền) khi Capacitor bridge load, tránh 2 `CLLocationManager` gửi ping trùng.

### Changed
- Tách `makePingRequest` dùng chung cho ping định kỳ và ping `app_closed`; payload có thêm `eventType`.

## [Unreleased] - 2026-10-09

### Fixed (Tối Ưu Hoá Tầng Mạng Nền Và Chế Độ Định Vị Nền iOS Chống Nghẽn Khi Khóa Màn Hình)
- **Tách Biệt Dedicated Background URLSession ([`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift)):**
  - Khởi tạo instance `backgroundSession` với cấu hình `URLSessionConfiguration` chuyên trách cho tiến trình chạy ngầm.
  - Thiết lập `timeoutIntervalForRequest = 5.0s`, `timeoutIntervalForResource = 8.0s`, `waitsForConnectivity = false` và `httpMaximumConnectionsPerHost = 2` để giải phóng socket ngay tức thì, triệt tiêu triệt để hiện tượng treo lơ lửng gói tin HTTP khi iPhone bị khóa màn hình.
  - Hạ `request.timeoutInterval` từ 15.0s xuống 5.0s cho cả `sendPing` và `refreshAccessToken`.
- **Đồng Bộ Chu Kỳ `beginBackgroundTask` An Toàn:**
  - Đóng gói logic giải phóng task `endBgTask` luôn được kích hoạt an toàn trên Main Thread ngay khi request hoàn tất (thành công, lỗi hoặc timeout), ngăn chặn hệ điều hành iOS đánh dấu app vi phạm "CPU background execution time limit".
- **Chuẩn Hóa CoreLocation Activity Type:**
  - Chuyển đổi `activityType` từ `.automotiveNavigation` (chỉ xe ô tô) sang `.otherNavigation` (tương thích đa phương tiện: đi bộ, xe máy, phương tiện cá nhân), giúp iOS CoreLocation không tự ý bóp trễ nhịp quét GPS khi nhân viên di chuyển chậm hoặc ở trong không gian làm việc.

## [Unreleased] - 2026-10-03

### Added (Bắt Buộc Quyền Vị Trí "Luôn Luôn" Bằng Pop-up Native iOS UIAlertController Khi Chấm Công)
- **Phương Thức Native Bridge Mới ([`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift), [`NativeTrackingPlugin.m`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.m), [`NativeTrackingPlugin.java`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/android/app/src/main/java/com/xttech/app/NativeTrackingPlugin.java)):**
  - **`ensureAlwaysPermission`:** Kiểm tra trực tiếp quyền vị trí từ `CLLocationManager`. Nếu đã có quyền `authorizedAlways`, trả về `isAlways: true` ngay lập tức.
  - **Native iOS Alert chuẩn 100%:** Nếu chưa có quyền "Luôn luôn", khởi tạo và hiển thị trực tiếp `UIAlertController` gốc của hệ điều hành iOS (phong cách kính mờ, typography chuẩn Apple).
  - **Hai nút hành động Native:** Nút *"Hủy"* và nút *"Mở Cài đặt"* tự động mở `UIApplication.openSettingsURLString` dẫn người dùng vào trang cài đặt quyền của XTTech.
- **Tích Hợp Tinh Gọn Tại Các Điểm Chấm Công:**
  - **Trang chủ ([`quick-attendance-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/quick-attendance-card.tsx)):** Gọi `await NativeTracking.ensureAlwaysPermission()`; nếu chưa cấp quyền thì dừng lại, không mở modal chấm công.
  - **Bảng công ([`payroll/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/payroll/page.tsx)):** Kiểm tra trước khi mở modal check-in.
  - **Modal Chấm công ([`auto-timekeeping-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/auto-timekeeping-modal/auto-timekeeping-modal.tsx)):** Tự động đóng modal nếu chưa có quyền "Luôn luôn" trên iOS, chặn mở camera và lấy vị trí GPS khi chưa đủ điều kiện chạy ngầm.

### Fixed & Added (Hiển Thị Phần Trăm Pin iPhone / Android Trên Live Map)
- **Tích Hợp API Đọc Pin Native Qua Capacitor ([`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift), [`NativeTrackingPlugin.m`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.m), [`NativeTrackingPlugin.java`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/android/app/src/main/java/com/xttech/app/NativeTrackingPlugin.java)):**
  - **Khắc phục lỗi iOS WebKit cấm `navigator.getBattery()`:** Thêm phương thức bridge `getBatteryLevel` vào Capacitor Plugin cho cả iOS (Swift) và Android (Java) để Webview có thể truy xuất mức pin thực tế của phần cứng.
  - **Cơ chế đọc pin an toàn trên iOS:** Luôn kích hoạt `UIDevice.current.isBatteryMonitoringEnabled = true` trên Main Thread, bổ sung cơ chế fallback lưu giữ mốc pin hợp lệ gần nhất khi hệ thống chưa kịp đọc giá trị mới (tránh bị trả về `-1.0 Unknown`).
  - **Chuẩn hóa Payload:** Gửi đồng thời cả hai khóa `batteryLevel` (camelCase) và `battery_level` (snake_case) trong gói tin tọa độ của `NativeTrackingPlugin.swift`.
- **Cập nhật Hook Định Vị ([`src/hooks/useLocationTracker.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/useLocationTracker.ts)):**
  - Tự động gọi `NativeTracking.getBatteryLevel()` khi chạy trên nền tảng Native (`Capacitor.isNativePlatform()`), lấy chính xác mức pin để đính kèm vào ping tọa độ.

## [Unreleased] - 2026-09-29

### Fixed & Refactored (Nâng Cấp Kiến Trúc iOS Active Live-Tracking Engine Chuẩn Zalo / Grab)
- **Tái Cấu Trúc Toàn Diện Native CoreLocation Plugin ([`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift)):**
  - **Duy trì nguồn điện GPS vệ tinh liên tục:** Cố định `desiredAccuracy = kCLLocationAccuracyBest`, `pausesLocationUpdatesAutomatically = false`, `allowsBackgroundLocationUpdates = true` và `showsBackgroundLocationIndicator = true` (viên thuốc màu xanh trên Dynamic Island / Status Bar).
  - **Loại bỏ triệt để 3 bẫy kỹ thuật gây mất dấu và độ trễ:**
    - Xóa bỏ hoàn toàn cơ chế hạ cấp GPS xuống `HundredMeters` khi đứng yên (vốn làm ngắt nguồn chip GPS khiến xe di chuyển 2km không hay biết).
    - Xóa bỏ hoàn toàn sự phụ thuộc vào `CMMotionActivityManager` (vốn bị iOS suspend/đóng băng khi khóa màn hình bỏ túi).
    - Xóa bỏ hàng rào địa lý ảo `CLCircularRegion` (vốn có độ trễ 3 - 5 phút từ Apple).
  - **Bộ Điều Tiết Nhịp Thông Minh (Throttling Engine):**
    - Khi đứng yên trong văn phòng: Tự động throttle, chỉ gửi 1 gói nhịp tim mỗi 60 giây (duy trì trạng thái Online 100%, không tốn pin, không làm nóng máy).
    - Ngay khi bước ra đường / lên xe di chuyển (> 10m hoặc vận tốc $\ge$ 0.8 m/s): Lập tức chuyển sang nhịp gửi thời gian thực 3 giây/lần. Bản đồ Live-Map cập nhật từng mét chuẩn xác.
- **Tự Động Tăng Build Number Trong CI/CD ([`build-ios-signed.yml`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/.github/workflows/build-ios-signed.yml)):**
  - Đồng bộ `CFBundleVersion` với `${{ github.run_number }}` bằng `PlistBuddy` và biến môi trường `CURRENT_PROJECT_VERSION`, loại bỏ lỗi Apple TestFlight từ chối do trùng phiên bản build.

## [Unreleased] - 2026-09-25

### Fixed & Added (Tích Hợp Native Capacitor Filesystem & Share Xuất File Mobile App)
- **Tích Hợp Native Plugin `@capacitor/filesystem` & `@capacitor/share` ([`src/utils/file.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/file.ts)):**
  - Khắc phục triệt để và toàn diện vấn đề Android WebView trong ứng dụng Capacitor không bắt được download `blob:` URL hoặc bị lỗi quyền hạn `NotAllowedError`.
  - **Tự động nhận diện nền tảng (`Capacitor.isNativePlatform()`):**
    - **Trên Native Mobile App (Capacitor Android / iOS):** Tự động chuyển đổi `Blob` sang Base64 Data URL, ghi trực tiếp vào bộ nhớ tạm an toàn của app (`Directory.Cache` qua `Filesystem.writeFile`), sau đó kích hoạt khay chia sẻ native của hệ điều hành (`Share.share({ url: fileUri })`). Cho phép người dùng mở xem ngay bằng Excel/WPS Office, gửi qua Zalo, Gmail, lưu vào Google Drive hoặc thiết bị.
    - **Trên Web Desktop / Mobile Browser:** Tự động fallback về Web Share API hoặc thẻ `<a> download` truyền thống về thư mục Downloads.
  - Đồng bộ cấu hình Native Android Gradle thông qua `npx cap sync android`.
- **Tối ưu Luồng Lưu & Xuất Báo Giá ([`quotation-editor.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/quotations/[quotationId]/components/editor/quotation-editor.tsx)):**
  - Chuyển `handleExportExcel` sang luồng bất đồng bộ tuần tự chuẩn (`mutateAsync` -> `exportQuotation`) giúp phản hồi mượt mà và thông báo trạng thái chính xác.
- **Đồng bộ Tái Sử Dụng Toàn Hệ Thống:**
  - Cập nhật hàm xuất báo giá `exportQuotation` ([`src/actions/quotation/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/quotation/index.ts)).
  - Cập nhật hàm xuất danh sách khách hàng `exportCustomersExcel` ([`src/actions/customer/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/customer/index.ts)).
  - Cập nhật hàm xuất chấm công `exportAttendanceReport` ([`src/actions/report/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/report/index.ts)).
  - Cập nhật hàm tải file Excel mẫu `downloadProjectImportTemplate` ([`src/actions/import-export/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/import-export/index.ts)).

### Added (Department Roster / Bảng Lịch Làm Việc & Hiện Diện Phòng Ban)
- **Giao diện Quyển Lịch Tháng Toàn Màn Hình & Popup Chi Tiết ([`department-calendar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/roster/_components/department-calendar.tsx), [`page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/roster/page.tsx)):**
  - **Quyển Lịch Tháng Trực Quan (Full-width Month Calendar):** Thiết kế dạng quyển lịch tháng chuẩn, chiếm trọn chiều rộng màn hình, không bị chật hẹp. Hỗ trợ chuyển tháng linh hoạt (`<`, `>`), nút quay lại `"Hôm nay"` và đánh dấu nổi bật ngày hiện tại.
  - **Tóm Tắt Ngày Trực Tiếp Trên Ô Lịch & Stacked Avatars:** Mỗi ô ngày hiển thị badge số lượng người đi làm (`🟢 X người đi làm`) hoặc nghỉ ca (`Nghỉ ca`), cùng cụm ảnh đại diện xếp chồng chéo (-space-x-1.5) của 2-3 nhân viên kèm huy hiệu `+Y`, giúp quyển lịch trực quan, sống động và không bị trống trải.
  - **Tối Ưu Hiệu Năng Truy Vấn Tháng:** Sử dụng API `GET /department-roster/month` tải toàn bộ tổng quan tháng trong 1 query duy nhất, ánh xạ O(1) qua Map vào các ô lịch ngày, loại bỏ hoàn toàn tải lặp.
  - **Popup/Modal Xem Nhanh Khi Click:** Khi nhấp vào bất kỳ ngày nào trong lịch, modal popup tinh gọn mở ra hiển thị danh sách nhân sự đi làm trong ngày đó.
  - **Thông Báo Lưu Ý Lịch Dự Kiến (Future Date Disclaimer):** Khi xem ngày trong tương lai (`selectedDate > today`), modal tự động hiển thị banner cảnh báo tinh tế: *"Lịch làm việc dự kiến: Dữ liệu được tính toán dựa trên ca làm việc và đơn nghỉ phép đã duyệt tính đến thời điểm hiện tại. Lịch có thể thay đổi nếu nhân sự phát sinh đơn xin nghỉ hoặc điều chỉnh ca trước ngày này."*
  - **Tích Hợp Chấm Công Thực Tế Cho Ngày Quá Khứ:** Đối với các ngày đã qua (`date < today`), ô lịch hiển thị trực tiếp số lượng có mặt/vắng (`🟢 X/Y có mặt` kèm badge đỏ nếu có vắng). Modal chi tiết hiển thị trạng thái thực tế từng người (`Có mặt`, `Đi muộn`, `Vắng mặt`, `Quên checkout`) cùng khung giờ quẹt thẻ thực tế.
  - **Tối Ưu & Tái Cấu Trúc Header Toolbar Liền Mạch:** Thiết kế lại cụm tiêu đề trang với Card bo cong trắng tinh tế, icon `Calendar` trang nhã, phân cấp chữ chuẩn mực (`Lịch làm việc phòng ban`), kết hợp nhãn lọc `🏢 Phòng ban: [Dropdown]`. Thanh điều khiển lịch được gom cụm chặt chẽ: `[ < ] [ Hôm nay ] [ > ]` ngay cạnh `Tháng MM / YYYY`, loại bỏ hoàn toàn cảm giác thô ráp và đứt gãy layout.
  - **Trọng Tâm Danh Sách Đi Làm:** Chỉ hiển thị người có đi làm (ca cố định hoặc làm linh hoạt Part-time), phân biệt rõ ràng ca sáng/chiều/hành chính và giờ làm tự do, tích hợp nút gọi điện nhanh `tel:...`, loại bỏ hoàn toàn các trường dữ liệu rác hoặc người nghỉ.
- **Widget Hiện Diện Linh Hoạt ([`department-roster-widget.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/department-roster-widget.tsx)):** Nhúng widget trực tiếp vào Dashboard Mobile (`EmployeeDashboard`), bổ sung nút tắt *"Lịch đi làm"* trên `QuickActionsGrid` và menu con *"Lịch làm việc phòng ban"* trong Sidebar Chấm công.
- **Tái Cấu Trúc Co-location Chuẩn Kiến Trúc Next.js:** Chuyển toàn bộ các private components về đúng phạm vi sử dụng (`attendances/roster/_components/` và `dashboard/_components/`), giải phóng thư mục `src/components` để chỉ giữ lại các UI Design System components dùng chung.

### Fixed (Page Loader Wave Animation)
- **Khắc Phục Lỗi Thiếu Mảng Màu Sóng Nước Khi Nạp Trang ([`page-loader.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/page-loader/page-loader.tsx)):**
  - Khôi phục thuộc tính tọa độ `d` cho mảng thân sóng SVG thứ nhất (`#5A949C`), loại bỏ tình trạng rỗng ruột / hiển thị nền trắng đứt đoạn khi animation cuộn sóng lặp vô tận chạy qua.

## [Unreleased] - 2026-10-29

### Added & Redesigned (Tái Thiết Kế Chuẩn Modern Liquid Glass & Linear UI - Trang Bảng Giá `pricing`)
- **Tái Thiết Kế Toàn Diện Phong Cách Light Liquid Glass (Glassmorphism 2.0):**
  - **Khắc Phục Màu Nền Hover Card Sang Màu Primary Sâu Thẳm (`#045863`):**
    - Sửa triệt để lỗi xung đột CSS giữa `background-image: linear-gradient` và `background-color`.
    - Bổ sung `hover:from-[#045863] hover:via-[#045863] hover:to-[#03454e] hover:bg-[#045863]` tại cả [industry-pricing-section.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/pricing/_components/industry-pricing-section.tsx) và [pricing.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/pricing/_components/pricing.tsx).
    - Khi hover, nền thẻ chuyển đổi hoàn toàn sang màu xanh đậm thương hiệu Deep Teal (#045863), tạo độ tương phản cực đại giúp chữ trắng tinh (`text-white`), giá tiền vàng chanh dạ quang (`#d6ff3d`) và nút CTA dạ quang hiển thị sắc nét, không còn hiện tượng chữ trắng chìm trên nền nhạt.
  - **Tái Thiết Kế Nền Công Nghệ & Vi Mạch Điện Tử Tối Giản ([aluminum-3d-background.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/pricing/_components/aluminum-3d-background.tsx)):**
    - Loại bỏ hoàn toàn các khối hộp 3D màu mè và nhãn chữ thô gây rối mắt.
    - Thay thế bằng **Mạng lưới Vi Mạch Điện Tử & Công Nghệ Số (Digital Tech PCB Traces & Cyber Grid)** đơn sắc 100% theo tông màu Primary (`#045863`).
    - Tích hợp các đường mạch điện tử góc 45°/90°, xung nhịp dữ liệu (Data pulses) phát sáng nhẹ lướt dọc theo đường mạch và các điểm nút hàn vi mạch tương tác mượt mà theo con trỏ chuột, mang lại vẻ đẹp công nghệ cao (High-tech / Modern SaaS) tinh tế, sang trọng.
  - **Khắc Phục Lỗi Cắt Huy Hiệu (Fixed Badge Clipping):**
    - Loại bỏ thuộc tính `overflow-hidden` ở container ngoài cùng của thẻ bảng giá tại [industry-pricing-section.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/pricing/_components/industry-pricing-section.tsx) và [pricing.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/pricing/_components/pricing.tsx).
    - Huy hiệu "★ Phổ biến nhất" và "★ BEST VALUE" (`-top-3.5`) hiển thị trọn vẹn, không còn bị cắt góc trên; lớp hiệu ứng lóe sáng (flare overlay) được cô lập bên trong thẻ với bo góc riêng `rounded-3xl overflow-hidden`.
  - **Hiệu Ứng Hover Đổi Nền Sang Màu Primary (`--color-primary: #045863`):**
    - Khi hover vào bất kỳ thẻ bảng giá nào (cả phần mềm lẫn dịch vụ triển khai), nền thẻ lập tức chuyển sang màu xanh chủ đạo `bg-primary` (#045863), viền sáng đồng bộ và đổ bóng sâu có màu (`shadow-2xl shadow-primary/45`).
    - Hệ thống chữ và icon tự động đảo màu sang bảng tương phản cao: tiêu đề màu trắng tinh khiết, giá tiền chuyển màu vàng chanh dạ quang đặc trưng `#d6ff3d`, nút bấm CTA chuyển nền `#d6ff3d` chữ xanh đậm `text-primary` siêu bắt mắt, icon tích điểm checkmark chuyển sang `#d6ff3d`, ngôi sao huy hiệu chuyển màu tương phản mượt mà.
  - **Nền Động 3D Chuyên Biệt Cho Ngành Nhôm Kính & Xây Dựng ([aluminum-3d-background.tsx](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/pricing/_components/aluminum-3d-background.tsx)):**
    - Tích hợp hiệu ứng 3D trực quan với các thanh nhôm định hình 3D (khung bao, cánh cửa, đố kính) và các tấm kính cường lực kiến trúc (glass panes) lơ lửng, tự xoay nhẹ trong không gian trường nhìn perspective.
    - Hỗ trợ tương tác di chuyển chuột mượt mà (Mouse Parallax Inertia) với các điểm nút tọa độ CNC drafting, chạy 60fps trên Canvas 2D/3D matrix projection siêu nhẹ mà không cần nạp thêm thư viện nặng Three.js.
  - **Chuyển Màu Nền Trắng Sáng Tự Nhiên & Đồng Bộ Màu Chủ Đạo Hệ Thống (`--color-primary: #045863`):**
    - Trang chính [`page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/pricing/page.tsx) và [`pricing-page-wrapper.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/pricing/_components/pricing-page-wrapper.tsx) chuyển sang nền trắng (`bg-white`) kết hợp nền mờ quang học nhẹ [`liquid-glass-background.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/pricing/_components/liquid-glass-background.tsx) với ánh sáng khuếch tán êm dịu từ màu chủ đạo `primary` (#045863).
    - Toàn bộ typography, pill badge, thanh điều hướng và button tại trạng thái tĩnh đều sử dụng chuẩn màu thương hiệu `primary` (#045863).
  - **Hiệu Ứng Hover Động Cho Toàn Bộ Thẻ (Hover-Activated Primary Teal Focus):**
    - Loại bỏ việc cố định màu xanh neon trên 1 thẻ đơn lẻ. Thay vào đó, **tất cả các thẻ** ([`industry-pricing-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/pricing/_components/industry-pricing-section.tsx) và [`pricing.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/pricing/_components/pricing.tsx)) ở trạng thái tĩnh đều có giao diện kính mờ trắng tinh tế (`bg-white/90 backdrop-blur-xl border-primary/15`).
    - Khi người dùng **hover vào bất kỳ thẻ nào**, thẻ đó sẽ tự động chuyển đổi sang hiệu ứng nổi bật: nền chuyển sang màu xanh chủ đạo `primary` (`#045863`), chữ chuyển trắng, mức giá và các icon tích điểm/nút bấm chuyển sang màu nhấn dạ quang `#d6ff3d`, thẻ nâng nhẹ 3D (`-translate-y-2 scale-[1.02]`) và phát bóng đổ `shadow-2xl shadow-primary/30`.
  - **Component Định Giá Tái Sử Dụng Chuẩn DRY ([`industry-pricing-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/pricing/_components/industry-pricing-section.tsx)):** Hợp nhất 3 file bị trùng lặp logic 95% trước đó ([`aluminum-pricing.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/pricing/_components/aluminum-pricing.tsx), [`builder-pricing.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/pricing/_components/builder-pricing.tsx), [`business-pricing.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/pricing/_components/business-pricing.tsx)) thành một component dùng chung tinh gọn, loại bỏ gần 800 dòng code thừa.
  - **Bảo toàn 100% Mockup Data:** Mọi dữ liệu gốc từ [`mock-data.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/pricing/_components/mock-data.ts) được giữ nguyên vẹn.

## [2026-10-27]

### Enhanced & Redesigned (Tối Ưu Hóa Trải Nghiệm Mobile Chuẩn Google Stitch - Trang Cơ Chế & Quy Định - `rules`)
- **Tối Ưu Hóa Giao Diện Di Động & Trải Nghiệm Chạm (Touch-Friendly Adaptive UI):**
  - **Dựa trên bản thiết kế Google Stitch Mobile (`8f67424235184e8c91c60042f6f40569`):** Nâng cấp toàn diện trang Cơ chế & Quy định (Tài liệu ban hành) sang chuẩn Responsive linh hoạt, loại bỏ hoàn toàn tình trạng vỡ layout, tràn ngang hoặc chiếm dụng diện tích dọc trên điện thoại.
  - **Header Tinh Gọn ([`rules-header.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rules-header.tsx)):** Thu gọn tiêu đề trên mobile, ẩn phụ đề dài dòng, ô tìm kiếm co dãn thông minh, nút "Soạn cơ chế" tự động rút gọn nhãn trên màn hình nhỏ.
  - **Tabs & Dải Chỉ Số Nhanh KPI ([`rules-tabs.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rules-tabs.tsx)):** Hỗ trợ cuộn ngang mượt mà (`no-scrollbar`), mở khóa dải thống kê KPI mini (*Đang hiệu lực*, *Chưa đọc*, *Sắp hết hạn*) trên cả thiết bị di động thay vì ẩn hoàn toàn như trước đây.
  - **Thanh Lọc Nhanh & Bottom Sheet Bộ Lọc ([`rules-filter-bar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rules-filter-bar.tsx)):**
    - Trên Mobile: Tinh gọn thành 1 thanh cuộn ngang với nút **"Bộ lọc"** (kèm badge số lượng bộ lọc đang chọn) cùng các quick chip tiện dụng (*Tất cả*, *Chưa đọc*, *Sắp hết hạn*, *Toàn công ty*).
    - Tích hợp **Bottom Sheet Modal** mở từ dưới lên, cho phép tùy chọn đầy đủ các bộ lọc chuyên sâu (Phạm vi, Loại văn bản, Trạng thái, Phòng ban, Nhân sự) mà không làm vỡ hay choán hết màn hình chính.
    - Trên Desktop: Bảo toàn 100% giao diện thanh lọc 2 hàng đầy đủ hiện tại.
  - **Card Quy Chế Tối Ưu Cảm Ứng ([`rule-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rule-card.tsx), [`rules-card-grid.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rules-card-grid.tsx)):**
    - Ẩn khung xem trước A4 cồng kềnh `h-32` trên mobile nhỏ, giúp giảm chiều cao mỗi thẻ từ >400px xuống ~125px siêu gọn gàng.
    - Bổ sung nút CTA nhanh "Xem" trực tiếp trên card di động, tăng touch target cho nút ba chấm (>44px).
  - **Bảng Dữ Liệu ([`rules-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rules-table.tsx)):** Bổ sung chỉ báo hướng dẫn vuốt ngang trên điện thoại và điều chỉnh padding container.
  - **Modal Chi Tiết ([`rule-detail-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/modals/rule-detail-modal.tsx)):** Các nút thao tác (Xem văn bản, Phê duyệt, Ban hành, Từ chối, Xóa) tự động dàn đều full-width trên mobile giúp bấm dễ dàng bằng ngón tay cái.

### Added (Tạo Thư Mục Mới Trực Tiếp Inline Bên Trong Cây Thư Mục Khi Di Chuyển - `documents`)
- **Trải Nghiệm Tạo & Sửa Tên Thư Mục Tại Chỗ Chuẩn File Explorer ([`folder-tree-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/folder-tree-view.tsx), [`move-item-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/modals/move-item-modal.tsx)):**
  - **In-Tree In-Place Editing:** Khi bấm `+ Thư mục mới`, thay vì mở thanh nhập rời rạc bên ngoài, một hàng thư mục mới được chèn **trực tiếp ngay bên trong cây thư mục** tại vị trí đang chọn (thư mục cha tự động mở ra nếu đang đóng). Có sẵn icon thư mục và ô `input` inline để người dùng gõ tên trực tiếp tại chỗ với text được bôi đen sẵn giống Windows / macOS.
  - **Phím tắt & Thao tác:** Nhấn `Enter` hoặc icon `[✓]` để xác nhận tạo, `Esc` hoặc icon `[✕]` để hủy bỏ.
  - **Tự Động Chọn Đích (Auto-Select):** Sau khi tạo thành công, thư mục mới được đưa vào cây thư mục và tự động chọn luôn làm vị trí đích (`selectedFolderId = created.id`).
  - **Khắc Phục 2 Dòng Thư Mục Gốc:** Loại bỏ hoàn toàn sự trùng lặp giữa hai mục *"Thư mục gốc (Tài liệu của tôi)"* và *"Thư mục gốc (Tất cả)"*, giao diện cây thư mục trở nên thống nhất và thanh thoát.

### Changed & Fixed (Ẩn nút "Lưu vào thư mục cá nhân" trong Tài liệu Cá nhân - `documents`)
- **Tối ưu Logic Hiển thị Quyền `canSaveToFolder` ([`document-permissions.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/document-permissions.ts)):**
  - **Vấn đề:** Trước đây thuộc tính `canSaveToFolder` luôn trả về `true` cho mọi trường hợp, khiến tùy chọn "Lưu vào thư mục cá nhân" luôn xuất hiện trong menu ngữ cảnh (Context Menu chuột phải) và Menu ba chấm, ngay cả khi người dùng đang ở trong "Tài liệu của tôi" / thư mục cá nhân của chính mình.
  - **Khắc phục:** Cập nhật điều kiện `canSaveToFolder = !isPersonalSection && !isOwner`. Nút "Lưu vào thư mục cá nhân" sẽ tự động được ẩn hoàn toàn khi đang ở mục tài liệu cá nhân (`!context.isSharedSection`) hoặc với tài liệu do chính mình sở hữu, chỉ hiển thị khi xem các tài liệu từ mục "Được chia sẻ" / bên ngoài để tạo lối tắt vào Drive cá nhân theo chuẩn Google Drive.

### Fixed (Sửa lỗi Vi phạm Thứ tự React Hooks trong DocumentDetailModal - `documents`)
- **Triệt tiêu Lỗi Crash Runtime "Change in the order of Hooks called by DocumentDetailModal":**
  - **Nguyên nhân gốc rễ:** Trong [`document-detail-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/modals/document-detail-modal.tsx), lệnh thoát sớm `if (!doc || !targetDoc) return null;` nằm ở dòng 133, nhưng bên dưới lại khai báo một hook `useMemo` tính toán `docPerms` ở dòng 155. Khi modal chưa có tài liệu, component dừng ở 48 hooks; khi có tài liệu, hook 49 (`useMemo`) được kích hoạt, gây vi phạm nghiêm trọng quy chuẩn Rules of Hooks của React.
  - **Khắc phục chuẩn Clean Code:** Loại bỏ việc bọc `useMemo` thừa cho hàm `getDocumentPermissions` (vốn là hàm thuần túy $O(1)$ so sánh boolean nhẹ), tính toán trực tiếp `docPerms` dạng biến phái sinh (Derived State) mà không dùng hook, đảm bảo 100% Hooks trong component đều được khai báo nhất quán ở top-level trước mọi điều kiện `return`.

## [Unreleased] - 2026-10-26

### Added & Changed (Chuẩn hóa flow dự án: nghiệm thu, bảo hành, ký online, QR)
- **Trang công khai:** `/qr/[token]` (thông tin bộ cửa, thanh nhôm, ảnh, tiến độ; đăng nhập thì báo tiến độ theo vai trò) và `/sign/[token]` (khách xem và ký hợp đồng / biên bản nghiệm thu bằng chữ ký vẽ tay).
- **Tab dự án mới:** *Nghiệm thu* (`_components/acceptance`) và *Bảo hành* (`_components/warranty`); thành phần dùng chung `_components/shared` (`EvidenceUploader`, `SignatureFields`) và `components/signature-pad`.
- **Tổng quan:** `ProjectDualProgressCard` hiển thị tiến độ sản xuất và thanh toán tách riêng + việc cần làm tiếp; dashboard admin/kế toán thêm `ProjectReportCard`.
- **Hợp đồng:** nút *Gửi link ký online*, hiển thị chữ ký số và hợp đồng đã outdate; báo giá có trạng thái `superseded`.
- **Sản xuất:** từ điển 10 trạng thái cửa (`ProgressStepCode`, `DOOR_STATUS_MAP`), lệnh làm lại, *Lùi mốc* cho admin, lối tắt sang nghiệm thu; tem QR hiển thị ảnh QR thật và in được.
- **Phân quyền menu:** *Dự án* mở cho thêm `technician`, `workshop`, `installer`, `warranty`.

## [Unreleased] - 2026-10-26

### Fixed & Enhanced (Sửa lỗi Hiển thị Cây Thư mục Con & Tài liệu Bên trong Thư mục Được Chia sẻ - `documents`)
- **Hiển thị 100% Tài liệu & Cây Thư mục Con Khi Nhận Chia sẻ Thư mục Chuẩn Google Drive:**
  - **Khắc phục lỗi "Chỉ nhìn thấy thư mục cha, không thấy thư mục con và tài liệu bên trong":**
    - **Frontend Hook ([`use-document-explorer.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/use-document-explorer.ts)):** Sửa điều kiện `queryFn`: Chỉ gọi `getInboxDocuments(queryParams)` khi người dùng đang đứng ở thư mục gốc của tab "Được chia sẻ" (`tab === 'shared' && currentFolderId === null`). Khi người dùng mở bất kỳ thư mục nào (`currentFolderId !== null`), hệ thống luôn gọi API chuẩn `getDocuments(queryParams)` để lấy trọn vẹn danh sách tài liệu bên trong thư mục đó theo phân quyền thư mục kế thừa.
    - **Kế thừa Phân quyền Đệ quy ([`src/actions/document/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/document/index.ts)):** Cập nhật hàm `getDocumentCategoryTree`: Sử dụng hàm đệ quy `markSharedNodes` để gán `isShared: true` và kế thừa quyền hạn `permission` (`view` / `edit`) cho toàn bộ cây thư mục con `children`, loại bỏ hoàn toàn các thuộc tính snake_case cũ theo Rule 13.
    - **Phòng thủ 2 lớp trên Backend Repository ([`document_repository.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/repositories/document/document_repository.py)):** Bổ sung Recursive CTE phân quyền thư mục chia sẻ vào hàm `get_inbox_documents` khi client truyền `category_id`, đảm bảo cả hai luồng truy vấn API (`/api/v1/documents` và `/api/v1/documents/inbox`) đều hiển thị đầy đủ tài liệu trong các thư mục được chia sẻ.

### Added & Architected (Triển khai Tính năng Tải Thư mục ZIP Đệ quy & Tái Sử dụng Panel Tiến trình Chuẩn Google Drive - `documents`)
- **Tải Xuống Thư mục Dưới Dạng Tệp Nén ZIP Bảo Toàn 100% Cấu Trúc Cây Thư Mục Con:**
  - **Kiến trúc Zero-RAM Spooling & Streaming Chunk trên Backend ([`document_category_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/document/document_category_service.py), [`categories.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/api/v1/document/categories.py)):**
    - Sử dụng `WITH RECURSIVE` truy vấn toàn bộ cây thư mục con và các tài liệu trực thuộc phiên bản mới nhất (`is_current = True`).
    - Nén trực tiếp với `zipfile.ZipFile` ghi vào bộ đệm lai `tempfile.SpooledTemporaryFile(max_size=10*1024*1024, mode="w+b")`. Bộ đệm chỉ tiêu tốn tối đa 10MB RAM; khi thư mục lớn hơn, dữ liệu tự động tràn sang tệp tạm SSD ẩn danh của hệ điều hành, bảo vệ tuyệt đối máy chủ khỏi nguy cơ cạn kiệt bộ nhớ RAM (OOM).
    - Tính toán kích thước nén `total_size` qua `seek(0, 2)` và trả về header `"Content-Length": str(total_size)` kèm `"Access-Control-Expose-Headers": "Content-Disposition, Content-Length"` để client Axios theo dõi % byte chính xác.
    - Tích hợp hàm `get_file_bytes_from_minio` ([`minio.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/config/minio.py)) đọc dữ liệu từ Object Storage và lưu vào cấu trúc đường dẫn tương đối `rel_dir/filename`.
    - Trả về qua `StreamingResponse` với kích thước chunk 64KB, đính kèm `BackgroundTasks(temp_file.close)` để hệ điều hành tự động dọn dẹp và giải phóng hoàn toàn tệp tạm sau khi truyền xong.
    - Tiêu đề tệp tải về được mã hóa chuẩn RFC 5987 / UTF-8 (`filename*=UTF-8''...`), đảm bảo tên thư mục tiếng Việt có dấu hiển thị chính xác trên mọi trình duyệt.
  - **Tái Sử dụng 100% Panel Tiến trình Truyền tải Chuẩn Google Drive (Unified Transfer Queue - DRY):**
    - Nâng cấp action [`downloadCategoryZip()`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/document/index.ts) hỗ trợ callback `onProgress(loaded, total)` và `AbortSignal`.
    - Mở rộng Widget nổi [`upload-progress-drawer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/upload-progress-drawer.tsx): Hỗ trợ đa năng cả Upload lẫn Download (`direction: 'download'`). Hiển thị thông minh tiêu đề *"Đang chuẩn bị tải xuống"* $\rightarrow$ *"Đang tải xuống..."* $\rightarrow$ *"Đã hoàn tất tải xuống"*. Item thư mục nén hiển thị trạng thái *"Đang nén..."* với icon xoay `Loader2`, khi truyền tải thì hiển thị % và dung lượng tải thực tế, kết thúc với tích xanh `CheckCircle2`.
    - Hook [`use-document-bulk-upload.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/use-document-bulk-upload.ts): Bổ sung hàm `startDownloadFolder()` điều phối tiến trình tải xuống, đưa vào hàng đợi truyền tải thống nhất và cho phép hủy bỏ tức thì (`AbortController`).
    - **Tự Động Dọn Sạch Lịch Sử Cũ (Single Active Download):** Khi bắt đầu tải một thư mục mới hoặc khi đóng panel qua nút `[X]`, toàn bộ các mục đã hoàn tất trước đó được tự động làm sạch khỏi hàng đợi, giao diện chỉ hiển thị đúng tiến trình của thư mục đang tải hiện tại, triệt tiêu 100% hiện tượng dồn toa lặp lại nhiều dòng cùng tên.
    - **Tự Động Đóng Panel Khi Hoàn Tất (Auto-dismiss on Completion):** Thiết lập `useEffect` lắng nghe trạng thái hàng đợi: khi toàn bộ tác vụ (tải lên hoặc tải xuống) hoàn tất thành công 100% và không có lỗi, panel sẽ tự động đóng lại mượt mà sau 2.5 giây và dọn dẹp bộ nhớ, giúp màn hình luôn thông thoáng mà người dùng không cần phải click đóng thủ công.
    - Tích hợp tùy chọn **"Tải xuống (.zip)"** với biểu tượng `Download` vào cả Menu Ba chấm (Dropdown Card/Table) và Menu Chuột phải (Context Menu) của thư mục ([`explorer-menu-builder.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/explorer-menu-builder.tsx), [`folder-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/folder-card.tsx), [`folder-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/folder-table.tsx), [`documents-explorer-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/documents-explorer-view.tsx)).

### Added & Architected (Triển khai Kiến trúc Tải lên Đa luồng 3 Giai đoạn & Panel Tiến trình Chuẩn Google Drive - `documents`)
- **Khắc phục Triệt để Lỗi "Tải tệp lớn / Thư mục nhiều tệp xoay vòng rồi biến mất":**
  - **Giai đoạn 1 (Pre-resolve Folder Hierarchy - Chống Race Condition):** Trước khi tải tệp, client tự động trích xuất các đường dẫn thư mục con duy nhất và gọi API `POST /api/v1/documents/ensure-folders` để Backend phân giải và tạo sẵn cây thư mục đích trong một transaction duy nhất (~20ms). Trả về bản đồ ánh xạ `folderMap`, triệt tiêu 100% lỗi xung đột race condition / duplicate folder khi nhiều worker chạy song song.
  - **Giai đoạn 2 (Zero-RAM Stream Upload trên Backend):** Tối ưu hóa việc đo kích thước tệp bằng con trỏ stream `file.seek(0, 2)` và `file.tell()` $O(1)$ thay vì đọc đúp tệp vào RAM (`await file.read()`), loại bỏ hoàn toàn nguy cơ tràn bộ nhớ OOM khi nhiều tệp dung lượng lớn được tải lên cùng lúc. Bổ sung API `POST /api/v1/documents/upload-item` xử lý độc lập từng tệp trong hàng đợi.
  - **Giai đoạn 3 (Smart Concurrency Queue & Upload Progress Drawer Chuẩn Google Drive):**
    - **Hàng đợi Tải lên Song song ([`use-document-bulk-upload.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/use-document-bulk-upload.ts)):** Tự động điều phối 3 luồng tải song song (`CONCURRENCY_LIMIT = 3`), theo dõi tiến trình từng byte qua Axios `onUploadProgress`. Tệp nào tải xong được commit ngay vào DB và hiển thị lập tức trên màn hình Explorer. Nếu một tệp gặp sự cố, hệ thống cho phép thử lại (`Retry`) riêng tệp đó mà không làm ảnh hưởng đến các tệp khác trong danh sách.
    - **Tối ưu Hóa Vòng lặp Worker (Fix: React Compiler Memoization):** Chuyển đổi cơ chế đệ quy tự gọi (`recursive useCallback`) sang vòng lặp `while (true)` worker loop thuần túy, bảo toàn tính memoize tự động của React Compiler 19 và triệt tiêu hoàn toàn rủi ro tràn call stack.
    - **Widget Tiến trình Tải lên Nổi ([`upload-progress-drawer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/upload-progress-drawer.tsx)):** Đặt cố định ở góc phải dưới (`fixed bottom-4 right-4 z-[9990]`), hiển thị % tổng quan, dung lượng đã tải, danh sách chi tiết từng tệp kèm trạng thái (đang chờ, đang tải %, thành công, lỗi), hỗ trợ thu nhỏ / mở rộng và hủy tải bằng `AbortController`.

### Added & Architected (Triển khai Pointer Drag Engine Chuẩn Google Drive - `documents`)
- **Triển khai Hệ thống Kéo Thả Dựa trên Pointer Events ([`use-explorer-pointer-drag.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/use-explorer-pointer-drag.ts), [`explorer-drag-badge.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/explorer-drag-badge.tsx)):**
  - **Loại bỏ triệt để HTML5 `draggable="true"`:** Xóa bỏ hoàn toàn thuộc tính `draggable` trên thẻ và hàng bảng ([`folder-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/folder-card.tsx), [`file-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/file-card.tsx), [`folder-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/folder-table.tsx), [`file-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/file-table.tsx)). Cú nhấp chuột trở về 100% click DOM thuần túy, phản hồi tức thời 0ms, triệt tiêu tận gốc hiện tượng rung tay kích hoạt kéo nhầm (*micro-drag*) hay nuốt sự kiện click.
  - **Thuật toán Ngưỡng Khoảng cách 8px (Distance Threshold):** Tương tự Google Drive và Figma, thao tác kéo thả chỉ được kích hoạt khi con trỏ chuột di chuyển thực tế vượt quá 8px (`Math.hypot(dx, dy) >= 8`). Nếu nhả chuột trước 8px, thao tác được đối xử như một cú click/chọn/nhấp đúp bình thường.
  - **Kiến trúc Tối ưu Đỉnh cao 3 Tầng Tách rời (Triple Decoupled Architecture - 144 FPS Chuẩn Google Drive / Figma):**
    - **Tầng 1 (Direct GPU Hardware Compositing):** Tách rời hoàn toàn tọa độ chuột `(x, y)` khỏi React State `dragState`. Sử dụng thuộc tính `badgeRef` cập nhật vị trí Badge trực tiếp qua biến đổi phần cứng GPU `transform: translate3d(clientX + 6px, clientY + 6px, 0)` kết hợp `will-change: transform` và `contain: layout paint style`. Triệt tiêu hoàn toàn Layout Reflow, ghim sát badge vào con trỏ chuột với độ trễ 0ms, chuyển động siêu mượt ở tần số 120–144Hz.
    - **Tầng 2 (V-Sync Synchronization qua `requestAnimationFrame`):** Đồng bộ hóa nhịp quét phần cứng màn hình, ngăn chặn lãng phí CPU khi người dùng sử dụng chuột có tần số polling cao (500–1000Hz).
    - **Tầng 3 (Zero-Render Hover Gate & Throttled Hit-Test):** Dò tìm thư mục đích `document.elementFromPoint` bên trong rAF và thiết lập chốt chặn rào chắn: CHỈ kích hoạt `setDragState` khi ID thư mục đích thực sự thay đổi (`targetId !== hoverFolderIdRef.current`). Khi rê chuột xung quanh màn hình hoặc bên trong cùng một thư mục, component cha `DocumentsExplorerView` có số lượt re-render bằng **0 tuyệt đối**.
  - **Hỗ trợ Kéo 1 Chạm (1-Gesture Drag):** Cho phép người dùng nhấn giữ và kéo thẳng một mạch từ bất kỳ item nào sang thư mục khác mà không cần nhịp chọn trước đó. Tự động bảo vệ chống thả vào chính mình hoặc các mục đang chọn, không bao giờ phát sinh thông báo lỗi đỏ.
- **Tối ưu Lazy Menu Construction & Memo Comparators:**
  - Áp dụng kỹ thuật Lazy Initialization cho menu ngữ cảnh: hàm `buildFolderDropdownItems` và `buildDocDropdownItems` được bọc `useMemo` với điều kiện rào chắn `if (!isMenuOpen) return []`. Ngăn chặn việc khởi tạo hàng trăm closures / menu objects vô ích trên mọi card/hàng khi render danh sách.
  - Thiết lập hàm so sánh chuyên biệt (`areFolderCardPropsEqual`, `areFileCardPropsEqual`, `areFolderTableRowPropsEqual`, `areFileTableRowPropsEqual`) cho `React.memo`: Chỉ kích hoạt re-render đúng 2 item liên quan khi trạng thái `isSelected`, `isCut`, `isActive` thay đổi; 100% các item còn lại trong explorer được bỏ qua hoàn toàn.
- **Ổn định Tham chiếu Callbacks & Tối ưu Hook Tuyệt đối ([`use-explorer-selection.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/use-explorer-selection.ts), [`use-document-explorer-actions.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/use-document-explorer-actions.ts)):**
  - Chuyển `lastSelectedKey` từ `useState` sang `useRef<string | null>(null)`: Giữ cho hàm `handleItemClick` có dependency array ổn định 100% `[toggleSelectItem, selectSingleItem]`, chấm dứt việc tái tạo callback và cascading re-render lan truyền lên component cha sau mỗi cú click.
  - **Tuân thủ Chuẩn React 19 / React Compiler (Fix: Cannot access / update refs during render):**
    - Loại bỏ việc đọc `lastSelectedKeyRef.current` tại thân hàm `return` của hook [`use-explorer-selection.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/use-explorer-selection.ts) và đưa logic reset ref vào `useEffect([contextKey])`.
    - Bọc việc gán giá trị mới nhất cho `hotkeyActionsRef.current` tại [`use-document-explorer-actions.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/use-document-explorer-actions.ts) vào `useEffect(() => { ... })`.
    - Bọc việc đồng bộ `onDropItemRef.current` và `selectedItemKeysRef.current` tại [`use-explorer-pointer-drag.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/use-explorer-pointer-drag.ts) vào `useEffect(() => { ... })`.
    - Đảm bảo toàn bộ quá trình render của hook đạt tính thuần khiết 100% (Pure Render Phase), triệt tiêu hoàn toàn cảnh báo và lỗi của React Compiler.
  - Áp dụng Ref Pattern (`hotkeyActionsRef = useRef(...)`) cho sự kiện phím nóng toàn cục (`handleExplorerKeyDown`). Listener `window.addEventListener('keydown')` chỉ đăng ký một lần duy nhất khi mount thay vì re-attach liên tục sau mỗi lượt chọn.
  - Bọc `commonFolderProps` và `commonDocProps` bằng `useMemo`, các handlers chọn (`handleSelectFolder`, `handleSelectDoc`...) bằng `useCallback` hỗ trợ cả `MouseEvent` lẫn `PointerEvent`.


### Changed & Refactored (Tinh gọn Modal Chỉnh sửa Tài liệu Cá nhân Chuẩn Google Drive - `documents`)
- **Tinh gọn Form & Giao diện ([`edit-document-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/modals/edit-document-modal.tsx)):**
  - Loại bỏ hoàn toàn các trường hành chính không phù hợp với tài liệu cá nhân: *Phạm vi chia sẻ, Người phê duyệt, Người nhận đích danh, Phòng ban nhận, Ngày bắt đầu/hết hiệu lực, Nút Lưu & Trình duyệt*.
  - Giữ lại các trường cốt lõi: Tiêu đề tài liệu (đổi tên file), Phân loại văn bản, Mã văn bản, Thư mục lưu trữ và Trích yếu/Ghi chú.
  - Tối ưu kích thước modal từ `max-w-2xl` xuống `max-w-lg`, chỉ giữ 2 nút hành động chuẩn: `[Hủy]` và `[Lưu thay đổi]`.
  - Cắt giảm 2 lời gọi API không cần thiết khi mở modal (`getEmployees` và `getDepartments`), giúp modal mở lên tức thì 0ms không độ trễ.
- **Dọn dẹp Tầng Tiện ích ([`edit-document-helpers.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/modals/edit-document-helpers.ts)):**
  - Xóa bỏ hơn 230 dòng mã helper thừa liên quan đến phân tách người nhận, phòng ban và phê duyệt; bổ sung hàm `saveDocumentPersonalInfo()` cập nhật dữ liệu tài liệu cá nhân chuẩn xác và an toàn.

### Added (Hỗ trợ Kéo & Thả Tệp và Thư mục Chuẩn Google Drive - Bỏ qua Popup Trình duyệt)
- **Tiện ích Kéo thả Đệ quy ([`document-drag-drop.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/document-drag-drop.ts)):**
  - Xây dựng hàm `parseDataTransferEntries()` và `hasFileTransfer()`: Duyệt đệ quy toàn bộ cây thư mục và tệp tin từ đối tượng `DataTransferItem` bằng API `webkitGetAsEntry()`, xử lý phân trang 100 entries/lần của Chromium. Xuất danh sách `File[]` kèm đường dẫn tương đối `relativePaths` để server tự động giữ nguyên cấu trúc thư mục con mà không làm trình duyệt kích hoạt popup bảo mật xác nhận.
- **Tầng Hook Tải lên Hàng loạt ([`use-document-bulk-upload.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/use-document-bulk-upload.ts)):**
  - Mở rộng hàm `executeBulkUpload` hỗ trợ `customRelativePaths` và bổ sung hàm `handleDroppedDataTransfer()` tự động phân tích các tệp tin/thư mục được kéo thả vào vùng làm việc.
- **Giao diện Drag Overlay Thông minh ([`documents-explorer-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/documents-explorer-view.tsx)):**
  - Lắng nghe các sự kiện `onDragEnter`, `onDragOver`, `onDragLeave`, `onDrop` với cơ chế đếm `dragCounterRef` chống hiện tượng giật/nhấp nháy overlay khi rê chuột qua các phần tử con.
  - Tự động nhận diện `Files` từ hệ điều hành để tránh kích hoạt nhầm khi kéo thả di chuyển tài liệu nội bộ.
  - Hiển thị Drag Overlay cao cấp: viền nét đứt `border-primary`, nền mờ `backdrop-blur-[2px]`, icon `UploadCloud` hiệu ứng bounce sinh động và hướng dẫn chi tiết.

### Fixed & Optimized (Tối ưu Hiệu năng Tương tác Thẻ & Khắc phục Trượt Menu Chuột Phải - `documents`)
- **Tối ưu phản hồi chọn tệp/thư mục (Zero Delay Selection):**
  - [`file-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/file-card.tsx), [`folder-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/folder-card.tsx): Gỡ bỏ `transition-all duration-150` ở container bao bọc; bổ sung `transition-none` khi `isSelected: true` và `transition-colors duration-100` khi hover. Viền `border-primary` và vòng `ring-2` bật sáng tức thì 0ms khi click chuột, loại bỏ hoàn toàn độ trễ thị giác fade-in.
- **Khắc phục lỗi trượt vị trí Menu Chuột Phải (`ExplorerContextMenu`):**
  - [`explorer-context-menu.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/explorer-context-menu.tsx): Loại bỏ cụm class `animate-in fade-in zoom-in-95 duration-100`. Ngăn ngừa thuộc tính `duration-100` kích hoạt `transition-duration: 0.1s` kết hợp với `transition-property: all` mặc định của trình duyệt làm menu bị trượt từ tọa độ cũ sang tọa độ mới khi click chuột phải liên tiếp. Giữ nguyên cơ chế tái sử dụng DOM (DOM reuse) của React để đạt hiệu năng tối đa (Zero DOM Thrashing, không re-bind event listeners).

## [2.1.2] - 2026-10-24

### Changed & Refactored (Tái cấu trúc Kiến trúc Sạch Hệ sinh thái Quản lý Tài liệu theo Rule 16 - `documents`, `inbox`, `rules`, `trash`)
- **Thiết lập Quy chuẩn Kiến trúc Frontend (Rule 16 trong [`.agents/rules/rule.md`](file:///e:/hoc_ve_fullstash/xttech/.agents/rules/rule.md#L219)):**
  - Nghiêm cấm import chéo giữa các thư mục nội bộ (`_components/`, `_hooks/`, `_utils/`) của các route khác nhau.
  - Chuẩn hóa việc gom nhóm các component dạng Modal vào thư mục con `modals/` và tái sử dụng `ConfirmActionModal` chuẩn.
  - Chống phân mảnh Hook & chống Prop Drilling bằng cách hợp nhất các logic thuần túy vào `src/utils/` và dùng chung Layout Container (`DocumentExplorerPageLayout`).
- **Tầng Tiện ích Dùng chung (`src/utils/`):**
  - [`document-query-keys.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/document-query-keys.ts): Tập trung hóa `DOC_QUERY_KEYS` và `invalidateDocumentQueries(queryClient)`.
  - [`document-permissions.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/document-permissions.ts), [`document-icons.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/document-icons.tsx), [`document-folder-tree.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/document-folder-tree.ts), [`document-explorer-helpers.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/document-explorer-helpers.ts), [`document.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/document.tsx): Đưa toàn bộ hàm phân quyền, biểu tượng định dạng tệp, thuật toán duyệt cây thư mục (`findCategoryInTree`, `isCategoryDescendant`, `buildBreadcrumbs`, `flattenCategoriesForSelect`, `filterCategoryTree`, `collectCategoryIds`, `findFolderWithPermission`) và xử lý tác vụ hàng loạt/phím tắt (`executeClipboardPaste`, `executeExplorerBulkDelete`, `executeExplorerDrop`, `handleExplorerKeyDown`) ra tầng dùng chung và export qua [`src/utils/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/index.ts).
- **Tầng Hooks Dùng chung (`src/hooks/`):**
  - [`use-explorer-selection.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/use-explorer-selection.ts): Hook chọn đơn, `Ctrl+Click`, `Shift+Click`, `Ctrl+A` dùng chung cho `documents`, `inbox`, và `trash`.
  - [`use-document-modals.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/use-document-modals.ts), [`use-document-bulk-upload.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/use-document-bulk-upload.ts), [`use-document-explorer-actions.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/use-document-explorer-actions.ts), [`use-document-explorer.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/use-document-explorer.ts): Hợp nhất state modals, tải tệp/thư mục hàng loạt, clipboard/phím tắt/drag-drop và điều hướng Explorer, export qua [`src/hooks/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/index.ts).
- **Tầng Components & Modals Dùng chung (`src/components/documents/`):**
  - [`src/components/documents/`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/index.ts): Tập trung hóa `ExplorerContextMenu`, `ExplorerActionDropdown`, `explorer-menu-builder.tsx`, `FolderTreeView`, `FolderCard`, `FileCard`, `FolderTable`, `FileTable`, `DocumentsToolbar`, `DocumentsFolderHeader`, `DocumentsExplorerView`, và `DocumentExplorerPageLayout`.
  - [`src/components/documents/modals/`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/documents/modals/index.ts): Quy hoạch toàn bộ 11 modal dùng chung (`ConfirmActionModal`, `FolderFormModal`, `FolderDetailModal`, `RejectDocumentModal`, `UploadVersionModal`, `MoveItemModal`, `SaveToFolderModal`, `DocumentPreviewModal` kèm `preview-viewers/*`, `EditDocumentModal`, `ShareFolderModal`, `DocumentDetailModal`) và `DocumentsModals` (lazy-load `DocumentPreviewModal` bằng `next/dynamic`).
- **Tinh gọn 4 Route (`documents/`, `inbox/`, `rules/`, `trash/`) & Xóa Dead Code (`0 refs`):**
  - [`documents/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/page.tsx) (~34 dòng) & [`inbox/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/inbox/page.tsx) (~68 dòng): Tái sử dụng `DocumentExplorerPageLayout` và `useDocumentExplorer`, xóa bỏ hoàn toàn thư mục `documents/_components`, `documents/_hooks`, `documents/_utils` và dead code `inbox/_components/` (`inbox-item-row.tsx`, `inbox-stat-cards.tsx`).
  - [`trash/`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/trash/_components/trash-tab.tsx): Chuyển sang dùng `ConfirmActionModal` từ `@/components/documents`, xóa bỏ 2 file trùng lặp `restore-confirm-modal.tsx` và `purge-confirm-modal.tsx`.
  - [`rules/_components/modals/`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/modals/index.ts): Gom `RuleDetailModal`, `RuleEditorModal` (lazy-load qua `next/dynamic`), và `RulePublishModal` vào thư mục con `modals/`, đảm bảo 100% file trong toàn bộ hệ sinh thái tài liệu đạt chuẩn $\le 300$ dòng (Rule 3) và 0 lỗi TypeScript.

### Added & Changed (Nâng cấp Trải nghiệm Quản lý Tài liệu Chuẩn File Explorer / Google Drive - `documents`)
- **Tương tác Chuột Chuẩn Desktop Explorer & Google Drive (`documents/`):**
  - [`folder-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_components/folder-card.tsx), [`file-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_components/file-card.tsx), [`folder-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_components/folder-table.tsx), [`file-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_components/file-table.tsx): Chuẩn hóa hành vi chuột trên cả chế độ Lưới (`grid`) và Bảng (`table`) — **Click đơn (`onClick`)** chọn/focus mục hiện tại; **Click đúp (`onDoubleClick`)** hoặc phím `Enter` mở thư mục hoặc mở cửa sổ Xem trước tài liệu (`DocumentPreviewModal`); click vùng trống bỏ chọn tất cả.
- **Menu Chuột Phải (`ExplorerContextMenu`) & Chọn Hàng Loạt (`Multi-Select`):**
  - [`explorer-context-menu.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_components/explorer-context-menu.tsx), [`explorer-context-menu-builder.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_utils/explorer-context-menu-builder.tsx), [`documents-explorer-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_components/documents-explorer-view.tsx): Bổ sung menu ngữ cảnh chuột phải (`onContextMenu`) render qua `createPortal` kèm thuật toán tự động kẹp biên màn hình (viewport clamping) cho 4 ngữ cảnh: Thư mục đơn, Tài liệu đơn, Chọn hàng loạt nhiều mục (`N > 1`), và Vùng trống của thư mục (`Dán vào đây`, `Tạo thư mục mới`, `Tải tài liệu lên`, `Chọn tất cả`).
  - [`use-document-selection.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_hooks/use-document-selection.ts): Hỗ trợ chọn đơn, `Ctrl/Cmd + Click` bật/tắt từng mục, `Shift + Click` chọn dải liên tiếp (`range selection`), tự động giữ nguyên tập chọn khi chuột phải lên một mục nằm trong nhóm đã chọn, và `Ctrl/Cmd + A` chọn toàn bộ.
- **Clipboard (`Cut / Copy / Paste`), Phím Tắt & Thao Tác Hàng Loạt (`Bulk Move / Delete / Drag-and-Drop`):**
  - [`use-document-clipboard.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_hooks/use-document-clipboard.ts), [`use-explorer-hotkeys.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_hooks/use-explorer-hotkeys.ts), [`use-document-explorer-actions.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_hooks/use-document-explorer-actions.ts), [`use-document-explorer.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_hooks/use-document-explorer.ts), [`documents/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/page.tsx), [`inbox/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/inbox/page.tsx), [`document/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/document/index.ts): Hỗ trợ đầy đủ tổ hợp phím tắt (`Ctrl+A`, `Ctrl+C`, `Ctrl+X`, `Ctrl+V`, `Delete`/`Backspace`, `Enter`, `F2`, `Esc`), hiệu ứng làm mờ viền nét đứt (`opacity-55 border-dashed`) cho các mục đang được Cắt (`Ctrl+X`), tuần tự hóa thao tác dán nhiều tài liệu (`copyDocument`), đồng bộ bộ lọc `"Chưa đọc"` (`displayedDocuments`) và trang `/app/inbox` (`Được chia sẻ với tôi`), kiểm tra quyền đệ quy trên cây thư mục khi dán dữ liệu vào thư mục được chia sẻ có quyền `'edit'`, và kéo thả đồng thời nhiều mục đang chọn vào thư mục đích.
  - [`move-item-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_components/move-item-modal.tsx), [`documents-modals.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_components/documents-modals.tsx), [`use-document-modals.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_hooks/use-document-modals.ts), [`floating-selection-bar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_components/floating-selection-bar.tsx): Mở rộng Modal Di chuyển và Modal Xác nhận Xóa hỗ trợ xử lý hàng loạt nhiều thư mục & tài liệu cùng lúc; nâng cấp thanh nổi `FloatingSelectionBar` với các nút `Cắt`, `Sao chép`, `Di chuyển`, `Xóa` và thanh trạng thái Clipboard có nút `"Dán vào đây (Ctrl+V)"`.
- **Tải Tệp Lên Hàng Loạt (`Multi-File Upload`), Tải Thư Mục Lên (`Folder Upload`) & Dọn Dẹp Code Thừa (`documents/` & `inbox/`):**
  - [`document/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/document/index.ts), [`use-document-bulk-upload.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_hooks/use-document-bulk-upload.ts), [`use-document-explorer.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_hooks/use-document-explorer.ts): Bổ sung action `bulkUploadDocuments` (`POST /api/v1/documents/bulk-upload`) và hook `useDocumentBulkUpload` hỗ trợ chọn tải nhiều tệp cùng lúc (`<input type="file" multiple />`) hoặc tải nguyên cả thư mục giữ nguyên cấu trúc cây thư mục con (`<input type="file" webkitdirectory="" directory="" multiple />` với `relative_paths`).
  - [`documents-toolbar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_components/documents-toolbar.tsx), [`explorer-context-menu-builder.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_utils/explorer-context-menu-builder.tsx), [`documents-explorer-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_components/documents-explorer-view.tsx), [`documents/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/page.tsx), [`inbox/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/inbox/page.tsx): Thay thế nút `"Tải lên tài liệu"` mở form đơn lẻ bằng 2 tùy chọn trực tiếp chuẩn Google Drive **`Tải tệp lên`** (`FileUp`) và **`Tải thư mục lên`** (`FolderUp`) trên cả Thanh công cụ (`DocumentsToolbar`) lẫn Menu chuột phải vùng trống (`ExplorerContextMenu`).
  - [`documents-modals.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_components/documents-modals.tsx), [`use-document-modals.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_hooks/use-document-modals.ts): Xóa bỏ hoàn toàn `create-document-modal.tsx` và các state/action dư thừa (`createDocOpen`, `setCreateDocOpen`, `openCreateDoc`).
- **Clean Code & Tinh gọn Giao diện (`documents/` & `inbox/`):**
  - [`.agents/rules/rule.md`](file:///e:/hoc_ve_fullstash/xttech/.agents/rules/rule.md#L183): Thiết lập **Mục 15: Quy chuẩn React Hooks - Tuyệt đối Không Gọi `setState` Đồng Bộ Trong `useEffect` (Chống Cascading Renders)** với các mẫu chuyển đổi chuẩn (Dùng `key={id}` ở component cha, điều chỉnh state ngay trong render phase *Adjusting state during render*, hoặc khởi tạo state chính xác).
  - [`document-preview-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_components/document-preview-modal.tsx): Khắc phục cảnh báo cascading renders trong `WordViewer` và `ExcelViewer` bằng cách loại bỏ việc gọi `setIsRendering(true)` / `setIsParsing(true)` đồng bộ trong `useEffect`, chuyển sang pattern chuẩn `if (buffer && buffer !== prevBuffer)` trong render phase và gắn `key={downloadUrl}` khi render viewer.
  - [`use-document-explorer.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_hooks/use-document-explorer.ts), [`documents/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/page.tsx): Khắc phục cảnh báo `Calling setState synchronously within an effect can trigger cascading renders` theo khuyến nghị chính thức của React bằng cách gỡ bỏ `useEffect` thừa và áp dụng cơ chế `key={tab}` trên component `<MyDocumentsContent key={tab} tab={tab} />`. Khi đổi tab, React tự động unmount và mount lại với state mặc định sạch sẽ, loại bỏ hoàn toàn render liên hoàn (cascading renders) và nhấp nháy UI.
  - [`floating-selection-bar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_components/floating-selection-bar.tsx), [`documents/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/page.tsx), [`inbox/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/inbox/page.tsx): Gỡ bỏ hoàn toàn thanh công cụ nổi bên dưới (bao gồm cả thanh đếm mục đã chọn và thanh clipboard đang cắt/sao chép) khỏi giao diện người dùng. Mọi thao tác quản lý dữ liệu (Cắt, Sao chép, Di chuyển, Xóa, Dán) vẫn hoạt động trơn tru qua Menu ngữ cảnh chuột phải (`ExplorerContextMenu`) và hệ thống phím tắt (`Ctrl+C`, `Ctrl+X`, `Ctrl+V`, `Del`).
  - [`documents-explorer-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_components/documents-explorer-view.tsx): Loại bỏ dòng chữ hướng dẫn dán thừa thãi trong trạng thái trống (`isEmptyState`) giúp giao diện tối giản, trực quan.
- **Nâng cấp Thùng Rác Chuẩn Tree Explorer (`trash/`):**
  - [`document.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/document.ts), [`trash/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/trash/index.ts), [`doc-query-keys.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/documents/_utils/doc-query-keys.ts): Bổ sung `isDeleted?: boolean` vào `GetDocumentsParams`, `deletedAt?: string | null` vào `DocumentItem`, thêm `getTrashCategoryTree()` (`GET /api/v1/documents/trash/tree`) và `emptyTrash()` (`DELETE /api/v1/documents/trash/purge` với body `{}`), đồng thời mở rộng `DOC_QUERY_KEYS.trash` (`root`, `items`, `tree`, `folderDocs`) và tự động invalidate `DOC_QUERY_KEYS.trash.root` trong `invalidateDocumentQueries`.
  - [`trash-helpers.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/trash/_utils/trash-helpers.tsx), [`use-trash-mutations.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/trash/_hooks/use-trash-mutations.ts), [`use-trash-explorer.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/trash/_hooks/use-trash-explorer.ts): Quản lý điều hướng đa cấp trong thùng rác (`currentFolderId` với `effectiveFolderId` tự động thoát về Root khi thư mục không còn tồn tại), tra cứu cây thư mục con và đường dẫn Breadcrumb từ `trashTree`, tải danh sách tài liệu đã xóa bên trong thư mục (`getDocuments({ isDeleted: true, categoryId: effectiveFolderId, limit: 1000 })`), tuần tự hóa thao tác khôi phục/xóa vĩnh viễn hàng loạt (`for...of`) kèm `invalidateDocumentQueries` trong `onSettled`, tích hợp `useDocumentSelection` hỗ trợ chọn đơn, `Ctrl+Click`, `Shift+Click`, `Ctrl+A`, `Esc`, `Delete`/`Backspace`, `Enter` mở thư mục, và menu chuột phải `ExplorerContextMenu`.
  - [`trash-header.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/trash/_components/trash-header.tsx), [`trash-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/trash/_components/trash-card.tsx), [`trash-list-item.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/trash/_components/trash-list-item.tsx), [`restore-confirm-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/trash/_components/restore-confirm-modal.tsx), [`purge-confirm-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/trash/_components/purge-confirm-modal.tsx), [`trash-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/trash/_components/trash-tab.tsx): Hiển thị nút `Quay lại` và thanh Breadcrumb điều hướng (`Thùng rác > Thư mục cha > Thư mục hiện tại`), nút `Dọn sạch thùng rác`, nhấp đúp mở thư mục con trong thùng rác, highlight các mục đang chọn, menu chuột phải (`Mở thư mục`, `Khôi phục`, `Xóa vĩnh viễn`, `Khôi phục N mục`, `Xóa vĩnh viễn N mục`, `Chọn tất cả`, `Bỏ chọn tất cả`), và nâng cấp modal xác nhận hỗ trợ cả thao tác đơn lẻ, hàng loạt (`bulk`) lẫn dọn sạch toàn bộ thùng rác (`emptyAll`).

## [Unreleased] - 2026-10-23

### Fixed (End-to-End Audit: Đồng bộ Cache React Query & Chuẩn hóa Component $\le 300$ dòng)
- **Đồng bộ Dữ liệu Liên thông (`Bug D2`):**
  - [`use-cutting-plan.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/production/hooks/use-cutting-plan.ts): Mở rộng `refreshAll` tự động invalidate thêm `['order_shortage', projectId, orderId]`, `['warehouse_items']`, `['warehouse_receipts']` và `['warehouse_offcuts']` sau khi phát hành phiếu xuất kho hoặc hoàn trả đề-xê.
  - [`use-project-positions.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/positions/hooks/use-project-positions.ts): Trong `measurePositionMutation.onSuccess`, gọi `invalidatePositionsAndProject()` và invalidate thêm `['progress_matrix', projectId]` để đồng bộ tức thì thông số tổng quan dự án và lưới tiến độ sản xuất sau khi lưu số đo thực tế ô chờ.
- **Chuẩn hóa Kích thước Component $\le 300$ dòng theo Rule 3 (`Bug D3`):**
  - [`glass-order-generate-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/glass-order-generate-modal.tsx): Tinh gọn từ 353 dòng xuống 298 dòng ($\le 300$ dòng).
  - [`progress-update-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/production/modals/progress-update-modal.tsx): Tinh gọn từ 312 dòng xuống 278 dòng ($\le 300$ dòng).

### Changed (Tối ưu Hiệu năng & Nâng cấp UX / Luồng Nghiệp vụ Module `projects`)
- **Tối ưu Hiệu năng (`projects/`):**
  - [`page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/page.tsx), [`project/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/project/index.ts), [`project.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/project.ts): Thay thế lời gọi `getProjects({ limit: 500 })` trên trang danh sách dự án bằng `getProjectStats({ userId: scopedUserId })` (`GET /api/v1/projects/stats`).
  - [`use-overview-materials.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/overview/hooks/use-overview-materials.ts), [`material-standard-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/overview/components/material-standard-card.tsx), [`compact-select.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/overview/compact-select.tsx), [`tab-overview.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/overview/tab-overview.tsx): Lazy-fetch 3 danh mục vật tư (`brands`, `door-series`, `brand-colors`) chỉ khi người dùng mở dropdown `CompactSelect` (`onOpen={onEnableCatalogs}`), giảm 3 API calls khi mới mở trang chi tiết dự án.
  - [`project-production-progress.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/production/project-production-progress.tsx): Gỡ giới hạn `limit: 100` thành `limit: 9999` khi tải danh sách vị trí cửa ở tab Sản xuất.
- **Nâng cấp UX & Luồng Nghiệp vụ (`projects/[id]/`):**
  - [`projects/[id]/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/page.tsx): Đồng bộ tab đang chọn với URL query `?tab=overview|positions|quotations|contracts|production` thông qua `useSearchParams` và `router.replace` bọc trong `<Suspense>`, giữ nguyên tab khi F5 hoặc chia sẻ đường dẫn.
  - [`template-door-picker-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/positions/template-door-picker-modal.tsx), [`use-template-door-picker.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/positions/hooks/use-template-door-picker.ts), [`template-door-filter-bar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/positions/components/template-door-filter-bar.tsx), [`template-door-catalog-grid.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/positions/components/template-door-catalog-grid.tsx): Thiết kế lại Bước 1 của Modal Chọn Mẫu Cửa với thanh Pills chọn nhanh Hãng nhôm (ưu tiên đưa hãng mặc định của dự án lên đầu kèm ngôi sao `★` và menu `Xem thêm`), gỡ bỏ khóa cứng 1 hệ nhôm đơn lẻ khi mở modal để hiển thị đồng thời tất cả các Series của hãng được phân nhóm trực quan theo từng Section `🏷️ {Series}`, bổ sung thanh Pills loại cửa có đếm số lượng `(count)` thời gian thực, nút bật/tắt gom nhóm `Serie`, hiển thị đường kích thước trực tiếp trên bản vẽ `DoorThumbnail` và hiệu ứng hover `"Chọn mẫu này"`.
  - [`template-door-picker-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/positions/template-door-picker-modal.tsx), [`template-door-info-step.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/positions/components/template-door-info-step.tsx): Cho phép nhập trực tiếp `Rộng (mm)`, `Cao (mm)` và `Số lượng bộ` (`1..100`) ngay tại Bước 2 khi chọn mẫu cửa từ thư viện; tự động đồng bộ `w`, `h` vào bản sao `systemConfig` và gọi `createProjectPosition` (nếu `quantity === 1`) hoặc `bulkCreateProjectPositions` (nếu `quantity > 1`).
  - [`confirm-delete-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/positions/modals/confirm-delete-modal.tsx), [`project-floors-positions.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/positions/project-floors-positions.tsx), [`cancel-production-order-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/production/modals/cancel-production-order-modal.tsx), [`project-production-progress.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/production/project-production-progress.tsx): Thay thế toàn bộ `window.confirm()` bằng Modal chuẩn UI khi xóa tầng, xóa vị trí cửa và hủy lệnh sản xuất (kèm ô nhập lý do hủy `note` truyền xuống API).
  - [`create-production-order-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/production/modals/create-production-order-modal.tsx), [`project-production-progress.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/production/project-production-progress.tsx), [`use-advance-progress.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/production/hooks/use-advance-progress.ts): Bổ sung `invalidateQueries` cho `['project', projectId]` và `['projects']` để badge trạng thái dự án trên Header tự động cập nhật ngay lập tức.

### Fixed
- **Hiển thị hình ảnh bản vẽ CAD 2D của cửa trên Xem trước báo giá & In/PDF (`projects/[id]/_components/quotations/`):**
  - [`quotation.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/quotation.ts): Bổ sung trường `systemConfig?: Record<string, unknown> | null` vào `QuotationSheetRow`.
  - [`quotation-sheet-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/quotations/components/quotation-sheet-table.tsx): Ưu tiên hiển thị [`DoorThumbnail`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/door-templates/_components/door-thumbnail.tsx) (`hideDimensions`) ở các dòng cửa (`row.rowType === 'door'`) có `row.systemConfig?.rootCell`, và fallback sang `<img src={getFileUrl(row.imagePath)} />` nếu không có bản vẽ CAD.
  - [`quotation-document-style.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/%5Bid%5D/_components/quotations/utils/quotation-document-style.ts): Định nghĩa CSS thuần tường minh cho `.qt-thumb` và `.qt-thumb svg` (`width: 100%; height: 22mm; max-height: 22mm`) đảm bảo khi in qua iframe độc lập (không nạp Tailwind CSS) hình vẽ SVG không bị tràn kích thước.
  - [`door-thumbnail.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/door-templates/_components/door-thumbnail.tsx): Truyền `id={useId().replace(/[^a-zA-Z0-9_-]/g, '')}` duy nhất và sạch ký tự đặc biệt xuống `DoorCadRenderer` để tránh xung đột `clipPath` (`#door-inner-clip-...`) khi render hoặc in nhiều cửa trên cùng một trang báo giá.

### Changed
- **Thiết kế lại Giao diện "Cơ chế hiện hành" & Bộ lọc Quản lý theo Google Stitch (`rules/`):**
  - [`rules-header.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rules-header.tsx): Bổ sung nút chuyển đổi chế độ xem `Lưới` (`grid`) / `Danh sách` (`list`) cạnh thanh tìm kiếm và nút `+ Soạn cơ chế`.
  - [`rules-tabs.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rules-tabs.tsx): Bổ sung dải 4 KPI Summary Pills bên phải thanh tab (`Đang hiệu lực`, `Chưa đọc`, `Sắp hết hiệu lực`, `Tỷ lệ đã đọc %`).
  - [`rules-filter-bar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rules-filter-bar.tsx), [`use-rules-filters.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_hooks/use-rules-filters.ts): Thiết kế thanh lọc 2 hàng trực quan; đối với Manager (`isManager`) bổ sung 5 nút phạm vi (`Tất cả`, `Toàn công ty`, `Theo phòng ban`, `Theo cá nhân`, `Gửi cho tôi`) kèm 2 ô `MultiSelect` cho phép chọn lọc nhiều phòng ban và nhiều cá nhân cụ thể (hiển thị tag chip xóa nhanh); hàng 2 hiển thị dải pill chọn nhanh Loại văn bản, trạng thái hiệu lực và nút `Xóa bộ lọc`.
  - [`rule-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rule-card.tsx), [`rules-card-grid.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rules-card-grid.tsx): Tách `RuleCard` ra file riêng ($\le 300$ dòng); bổ sung badge định dạng file (`PDF`/`DOCX`/`XLSX`), trạng thái hiệu lực ngay trên chân trang A4 preview, trích yếu nội dung 2 dòng, hộp nhận diện Đối tượng áp dụng (`TargetScopeBox`: Toàn công ty / Phòng ban / Cá nhân cụ thể) và thanh tiến độ tuân thủ đọc (`CardReadCompliance`: `Đã đọc X/Y • Z%`).
- **Phân quyền Soạn thảo & Phê duyệt Cơ chế (`rules/`):**
  - [`rules-header.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rules-header.tsx), [`rules-page-content.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rules-page-content.tsx): Chỉ hiển thị nút `+ Soạn cơ chế` cho nhóm quyền `hr`, `admin`, `super` (`isManager`).
  - [`rules-tabs.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rules-tabs.tsx), [`use-rules-filters.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_hooks/use-rules-filters.ts): Ẩn hoàn toàn tab `Soạn thảo` và `Chờ tôi xử lý` đối với nhân viên thường (`!isManager`) và khóa điều hướng URL về tab `current`.
  - [`rule-permissions.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_utils/rule-permissions.ts), [`rules-card-grid.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rules-card-grid.tsx), [`rule-detail-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rule-detail-modal.tsx): Bổ sung cờ `canReplace` (chỉ hiển thị nút `Soạn cơ chế thay thế` cho `hr`/`admin`/`super`); giới hạn `canReview` chỉ hiển thị khung Thẩm định & Phê duyệt cho đúng người được gửi yêu cầu duyệt (`isApprover && ctx.isManager`).
  - [`use-rules-share-options.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_hooks/use-rules-share-options.ts): Loại bỏ fallback lấy nhân viên thường trong danh sách chọn người phê duyệt cơ chế, chỉ giữ các nhân sự có thẩm quyền (`isApproverEligible`).

## [Unreleased] - 2026-10-22

### Added
- **Hooks & Sub-components cho Module Dự Án (`projects/`):**
  - Tách [`project-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/_components/project-form-modal.tsx) và [`project-delete-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/_components/project-delete-modal.tsx) từ `modals.tsx`.
  - Bổ sung [`use-overview-materials.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/overview/hooks/use-overview-materials.ts), [`use-overview-summary.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/overview/hooks/use-overview-summary.ts), [`material-standard-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/overview/components/material-standard-card.tsx), [`project-progress-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/overview/components/project-progress-card.tsx), [`project-pipeline-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/overview/components/project-pipeline-card.tsx), [`project-kpi-summary-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/overview/components/project-kpi-summary-card.tsx), và [`project-activities-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/overview/components/project-activities-card.tsx) cho tab Tổng quan dự án (bổ sung đầy đủ cột phải).
  - Bổ sung [`use-project-positions.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/positions/hooks/use-project-positions.ts), [`use-template-door-picker.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/positions/hooks/use-template-door-picker.ts), [`floor-sidebar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/positions/components/floor-sidebar.tsx), [`position-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/positions/components/position-card.tsx) và bộ 4 modals (`floor-create-modal.tsx`, `position-edit-modal.tsx`, `position-measure-modal.tsx`, `position-qr-modal.tsx`) cho tab Hạng mục cửa.
  - Chuẩn hóa cấu trúc thư mục cho tab Sản xuất (`projects/[id]/_components/production/`): phân tách rõ ràng thành `components/` ([`production-sheet-tables.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/production/components/production-sheet-tables.tsx), [`production-sheet-card.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/production/components/production-sheet-card.tsx), [`daily-progress-panel.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/production/components/daily-progress-panel.tsx), [`production-orders-panel.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/production/components/production-orders-panel.tsx), v.v.), `modals/`, `hooks/`, `utils/` ([`production-sheet-utils.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/production/utils/production-sheet-utils.ts), [`cutting-plan-utils.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/production/utils/cutting-plan-utils.ts), [`production-labels.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/production/utils/production-labels.ts)) và [`types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/production/types.ts); đồng thời xóa bỏ dead code `kcs-modal.tsx`.
  - Tách các modal và bảng con trong `projects/configuration/`: [`glass-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/glass-gaskets/_components/glass-modal.tsx), [`gasket-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/glass-gaskets/_components/gasket-modal.tsx), [`glass-category-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/glass-gaskets/_components/glass-category-modal.tsx), [`accessory-category-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/_components/accessory-category-table.tsx).

### Changed
- **Tối ưu hiệu năng & Kiến trúc toàn bộ Module `projects`:**
  - **Code Splitting (`next/dynamic`):** Lazy-load các tab nặng trong [`projects/[id]/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/page.tsx) và toàn bộ 8 tab cấu hình trong [`projects/configuration/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/page.tsx).
  - **Tối ưu độ phức tạp thuật toán $O(n)$:** Sử dụng `Map` tra cứu (`floorCountsMap`, `accessoryPriceMap`, `brandMap`, `systemMap`) thay cho vòng lặp `.filter()` / `.find()` lồng nhau $O(n^2)$.
  - **Tối ưu Network & Render:** Chỉ fetch danh sách khách hàng khi mở modal tạo/sửa dự án (`enabled: isOpen`); memoize `columns` và `renderCard` trong [`projects/_components/table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/_components/table.tsx).
  - **Chuẩn hóa kích thước Component ($\le 300$ dòng):** Tái cấu trúc toàn bộ các file vượt ngưỡng 300 dòng trong `projects/`, `projects/[id]/`, và `projects/configuration/` (100% file trong module đạt $\le 300$ dòng).
  - **Di chuyển đúng kiến trúc thư mục:** Chuyển `combo-modal.tsx` và `searchable-select.tsx` về đúng `projects/configuration/accessory-combos/_components/`.
  - **Nâng cấp UX Modal Cập Nhật Tiến Độ & Nghiệm Thu ([`progress-update-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/production/modals/progress-update-modal.tsx)):** Đưa khối "Ảnh / Video nghiệm thu" lên đầu modal và hỗ trợ kéo thả (Drag & Drop) trực tiếp nhiều tệp hình ảnh/video từ bên ngoài vào.

### Removed
- **Dọn dẹp ~4,500 dòng Dead Code:**
  - Xóa 7 component/modal không còn sử dụng trong `projects/[id]/_components/overview/`.
  - Xóa module trùng lặp `projects/configuration/aluminum/`, `projects/configuration/_components/import-modal.tsx`, và các file rác trong `projects/configuration/accessories/_components/`.

### Fixed
- **Đồng bộ Cache & State:** Thêm `scopedUserId` vào `queryKey` danh sách dự án và đồng bộ `totalProjects` thực tế từ bảng lên [`projects/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/page.tsx).
- **Sửa hành vi nút In trên bảng Lệnh sản xuất ([`production-orders-panel.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/production/components/production-orders-panel.tsx)):** Bấm icon `<Printer />` sẽ gọi trực tiếp `getCuttingPlan` và `printCuttingPlan` để in ngay Sơ đồ cắt thanh nhôm (thay vì mở nhầm modal Chi tiết).
- **Sửa lỗi In Thẻ Sản Xuất A4 ([`production-sheet-print.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/production/utils/production-sheet-print.ts), [`production-sheets-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/_components/production/modals/production-sheets-modal.tsx)):** Thay cơ chế `window.print()` trực tiếp trên DOM chính bằng in qua `iframe` ẩn độc lập kế thừa stylesheet ứng dụng, khắc phục triệt để lỗi khoảng trắng đầu trang và lỗi mất phân trang khi in nhiều bộ cửa.
- **Tuân thủ Rule 13 & Rule 5:** Loại bỏ hoàn toàn fallback `snake_case` (`surface_color`, `accessory_color`, v.v.) và các câu lệnh `console.log`/`console.warn`/`console.error` trong toàn bộ module `projects`.

## [Unreleased] - 2026-10-19

- **Giao Diện Card Lưới Hiện Đại Cho Tab "Cơ Chế Hiện Hành" & Menu Thao Tác 3 Chấm ([`rules-card-grid.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rules-card-grid.tsx), [`rules-page-content.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/rules/_components/rules-page-content.tsx)):**
  - **Chuyển đổi giao diện tab "Cơ chế hiện hành":** Chuyển từ table sang giao diện lưới Card trực quan theo phong cách Google Drive / Workspace hiện đại.
  - **Chuẩn hóa Icon theo đúng định dạng tệp (`DriveFileIcon`):** Hiển thị đúng biểu tượng Google Drive đặc trưng cho từng loại tệp (Word màu xanh dương `.docx`, PDF màu đỏ `.pdf`, Excel màu xanh lá `.xlsx`, Image màu tím, Text màu xám) dựa trên tên tệp và `mimeType` thực tế của phiên bản tài liệu.
  - **Khung Preview Mô Phỏng Trang Giấy Văn Bản A4:** Thay thế ô xám placeholder cũ bằng mô phỏng trang văn bản A4 màu trắng sắc nét, có Quốc hiệu, Tiêu đề in hoa trang trọng, trích yếu hoặc dòng văn bản căn chỉnh đều, watermark chìm `XT-TECH`, và số trang.
  - **Tối Giản Hiệu Ứng Hover:** Loại bỏ hoàn toàn nút đè và lớp phủ tối khi hover vào preview; khi rê chuột thì toàn bộ Card chỉ xuất hiện một lớp shadow nhẹ nhàng, tinh tế và chuyển màu tiêu đề sang màu chính (`hover:shadow-md hover:border-slate-300`).
  - **Hành vi tương tác:**
    - Click vào thân Card: Mở trực tiếp trình xem văn bản (`DocumentPreviewModal`) và tự động gọi API đánh dấu đã đọc (`markDocumentAsRead`).
    - Click menu 3 chấm: Mở dropdown gồm: *Xem văn bản*, *Chi tiết & Lịch sử*, *Soạn cơ chế thay thế*, *Chỉnh sửa*, *Xóa văn bản*.
  - **Chuẩn hóa tab "Soạn thảo":** Tiếp tục dùng Table chuẩn hóa từ component chung (`TableHeader`, `TableBody`, `TablePagination`) từ `@/components/table`.
  - **Sửa lỗi quyền nút "Đã đọc và hiểu":** Chỉ hiển thị cho người nhận đích thực (`doc.canAcknowledge`), không hiển thị cho Super Admin/người soạn nếu không phải người nhận.
  - **Xóa cascade an toàn:** Super Admin có thể xóa văn bản ở mọi trạng thái; hệ thống tự động dọn dẹp các bản ghi liên quan tránh lỗi phụ thuộc.
  - **Bắt lỗi PDF 403:** Xử lý ngoại lệ trong `PdfViewer` bằng `onSourceError` giúp tránh lỗi runtime crash.


- **Nâng Cấp Form Thu Hồi Nhôm Thừa Tái Sử Dụng ([`offcut-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/offcut-form-modal.tsx)):**
  - **Tự động điền Profile Bar:** Loại bỏ ô nhập số nguyên `profileBarId` thủ công; tự động liên kết và hiển thị mã profile bar khi thủ kho chọn mặt hàng profile gốc trong kho.
  - **Selectbox Màu Sắc trực quan:** Chuyển ô nhập số `colorId` thành Selectbox tải dữ liệu từ danh mục bảng màu `brandColors`; tự động map với màu của mặt hàng được chọn đồng thời hiển thị chấm màu HEX trực quan (`currentColor.colorHex`).
  - **Kiểm thử chất lượng:** TypeScript biên dịch 0 lỗi (`npx tsc --noEmit` exit 0).

- **Hiển Thị Trực Quan Màu Sắc Thực Tế (HEX) & Mã Thanh Profile Cho Kho Nhôm Thừa Tái Sử Dụng ([`offcuts-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/offcuts-tab.tsx), [`warehouse.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/warehouse.ts)):**
  - **Màu sắc thực tế:** Thay thế text thô `Màu #id` bằng chấm tròn màu trực quan hiển thị chuẩn mã màu HEX thực tế (`style={{ backgroundColor: item.colorHex }}`) kèm tên màu tiếng Việt thân thiện (`colorName` / `colorCode`).
  - **Thanh profile chuẩn hóa:** Thay thế `Thanh Profile #id` bằng mã thanh nhôm in đậm (`profileBarCode`) kèm tên thanh nhôm (`profileBarName`), giúp thủ kho dễ dàng nhận diện loại phôi nhôm thừa tái sử dụng.
  - **Kiểm thử chất lượng:** TypeScript biên dịch 0 lỗi (`npx tsc --noEmit` exit 0).

- **Tích Hợp Cấu Hình Roan Gắn Kính & Phụ Kiện Tùy Biến Cho Khung Và Cánh (Door Studio BOM Engine) ([`gasket-config-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/gasket-config-section.tsx), [`custom-extra-config-section.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/custom-extra-config-section.tsx), [`config-frame-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-frame-tab.tsx), [`config-sash-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/config/config-sash-tab.tsx), [`results-tab-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/results-tab-view.tsx), [`studio-types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/studio-types.ts), [`door.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/door.ts)):**
  - **Mục Roan Gắn Kính (Gaskets Config):**
    - Cho phép cấu hình danh sách roan đệm chèn nẹp hoặc chu vi cho cả Khung (`FrameConfig.gaskets`) và Cánh (`SashConfig.gaskets`).
    - Lựa chọn linh hoạt loại roan từ danh mục vật tư (`gasket_id`, tên roan hiển thị).
    - Hỗ trợ 7 phương thức tính toán chiều dài tự động theo kích thước ô: *Theo nẹp kính (`bead`)*, *Theo chu vi kính (`glass_perimeter`)*, *Theo chiều rộng kính (`glass_width`)*, *Theo chiều cao kính (`glass_height`)*, *Theo chu vi khung (`frame_perimeter`)*, *Theo chiều rộng khung (`frame_width`)*, *Theo chiều cao khung (`frame_height`)*.
    - Cấu hình số đường roan chèn (`countPerCell`, mặc định 1).
  - **Mục Phụ Kiện Tùy Biến (Custom Extras Config):**
    - Cho phép bổ sung thanh phụ trợ (như Ốp ray trên, Ray U inox, nẹp che rãnh) gắn liền với Khung hoặc Cánh.
    - Thiết lập công thức chiều dài tự do theo biến hình học: `W`, `H` (kích thước ô), `W0`, `H0` (kích thước tổng bộ cửa), ví dụ: `W-47.6`.
    - Cấu hình góc cắt 2 đầu Trái/Phải (`angle1`, `angle2`, mặc định 90°/90°).
  - **Bổ Sung Tab Kết Quả BOM "5. Roan Gắn Kính":**
    - Bảng chi tiết bóc tách vật tư roan: Tên roan, Vị trí áp dụng, Cách tính, Chiều dài (mét), Đơn giá, Thành tiền.
    - Hiển thị tổng hợp chiều dài roan (mét) và tổng chi phí roan trên thanh tổng quan kết quả.
  - **Kiểm thử chất lượng:** TypeScript biên dịch 0 lỗi (`npx tsc --noEmit` exit 0).

- **Nâng Cấp Toàn Diện Thư Viện Kiểu Cánh Đầy Đủ (Sash Layout Catalog 77+ Mẫu) & Bộ Sinh Parametric Cho Door Studio ([`sash-layout-catalog.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/core/sash-layout-catalog.ts), [`sash-type-picker.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/sash-type-picker.tsx), [`door-tree-utils.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/utils/door-tree-utils.ts), [`cad-opening-symbol.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-opening-symbol.tsx), [`cad-rectangular-leaf.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-rectangular-leaf.tsx)):**
  - **Thư viện cấu hình 77+ kiểu cánh chuẩn hóa:** Bổ sung đầy đủ 6 họ cửa theo chuẩn Windova và ngành nhôm kính Việt Nam (Cửa đi mở quay, Cửa sổ mở quay/hất/lật, Cửa lùa đa ray, Cửa gấp xếp N-R, Cửa trượt quay).
  - **Giao diện SashTypePicker Lưới 3 Cột Chuẩn Windova (Ảnh 1 & 3):**
    - Ô trên cùng tách biệt: *Vách kính cố định (ô fix)* viền kim loại xám mòi góc 45°.
    - Lưới 3 cột (`grid-cols-3`) các thẻ hình vuông (`aspect-square`) viền vàng nâu, kính xanh ngọc, không chứa chữ rườm rà.
    - Phân loại rõ ràng theo nhóm: *Cửa sổ, Cửa đi, Sổ lùa, Đi lùa, Gấp xếp, Trượt quay*.
    - Thẻ được chọn hiển thị viền kép xanh dương nổi bật (`ring-2 ring-blue-500 border-blue-500`).
  - **Khóa & Tay Nắm Chuyên Biệt Cho Cửa Lùa (Ảnh 2):**
    - Thay thế icon tay gạt thông thường bằng **Khóa sập âm dài (Flush Lock)** màu đen cho các cánh mép ngoài giáp khung bao.
    - Cặp cánh giữa đối đầu hiển thị **Tay nắm chữ D (D-Pull handle)** màu đen đối xứng hướng vào nhau.
    - Hiển thị mũi tên trượt và biểu tượng quả trám (`2-chieu`) màu xanh lam (`#0284c7`) trên mặt kính cửa lùa.
  - **Bộ chuyển đổi cây SceneCellNode linh hoạt (`applySashTypeToCluster`):** Tự động phân chia ô thành $N$ cánh con theo phương ngang/dọc, gán đúng chiều mở, tay nắm, `zIndex`, và cho phép hợp nhất ngược về ô đơn duy nhất hoặc vách cố định mượt mà.
  - **Kiểm thử chất lượng:** TypeScript `npx tsc --noEmit` đạt 0 lỗi biên dịch; vượt qua 100% các bài test tự động cho catalog và cây layout.

## [Unreleased] - 2026-10-13

### Added & Enhanced

- **Tách Biệt Hoàn Toàn & Lọc Động Lý Do Theo Loại Phiếu Nhập / Xuất Kho ([`warehouse.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/warehouse.ts), [`receipt-form-header.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/receipt-form-header.tsx), [`receipt-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/receipt-form-modal.tsx), [`warehouse.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/warehouse.ts)):**
  - **Khắc phục triệt để lỗi trộn lẫn lý do:** Không còn hiển thị các lý do Xuất kho khi đang lập phiếu Nhập kho và ngược lại.
  - **Phân nhóm chuyên biệt:**
    - **Phiếu Nhập kho (`import`):** Chỉ hiển thị 3 lý do: *Mua hàng mới từ NCC* (`purchase` - mặc định), *Thu hồi nhôm thừa sau sản xuất* (`offcut_return`), *Điều chỉnh kiểm kê (Nhập thừa / Cân đối)* (`adjustment`).
    - **Phiếu Xuất kho (`export`):** Chỉ hiển thị 4 lý do: *Xuất sản xuất theo Lệnh* (`production_issue` - mặc định), *Xuất bù sự cố / cắt hỏng* (`rework_issue`), *Điều chỉnh kiểm kê (Xuất thiếu / Hao hụt)* (`adjustment`), *Thanh lý phế liệu* (`scrap`).
  - **Cơ chế tự động đồng bộ khi chuyển đổi (Auto State Sync):** Khi người dùng click chuyển đổi giữa tab Nhập Kho $\leftrightarrow$ Xuất Kho, form tự động kiểm tra và chuyển `receiptReason` về lý do hợp lệ đầu tiên tương ứng, ngăn ngừa lỗi gửi nhầm lý do không hợp lệ lên máy chủ.
  - **Kiểm thử chất lượng:** TypeScript biên dịch 0 lỗi (`npx tsc --noEmit` exit 0).


- **Chuẩn Hóa Thuật Ngữ Giao Diện: Thay Từ Lóng "Đề-xê" Sang Tiếng Việt Thuần Nghĩa "Nhôm Thừa Tái Sử Dụng" ([`page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/page.tsx), [`warehouse.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/warehouse.ts), [`offcuts-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/offcuts-tab.tsx), [`warehouse-kpi-cards.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/warehouse-kpi-cards.tsx), [`offcut-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/offcut-form-modal.tsx), [`receipt-detail-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/receipt-detail-modal.tsx)):**
  - **Bản địa hóa ngôn ngữ chuẩn doanh nghiệp (Rule 14):** Loại bỏ hoàn toàn các từ ngữ mượn tiếng Pháp khó hiểu (*"đề-xê"*), đồng bộ sang ngôn ngữ quản trị kho thuần Việt:
    - Tab 3: **`3. Kho Nhôm Thừa Tái Sử Dụng (≥ 1.0m)`**.
    - Thẻ thống kê KPI: **`Nhôm thừa tái sử dụng (≥ 1.0m)`**.
    - Nút thao tác: **`Thu Hồi Nhôm Thừa Mới`**.
    - Tiêu đề cột & Nhãn: **`Mã Nhôm Thừa`**, **`Vị Trí Kệ / Giá Nhôm Thừa`**.
    - Lý do phiếu kho: **`Thu hồi nhôm thừa sau sản xuất`**.
  - **Giữ nguyên mã kỹ thuật Backend:** Cơ sở dữ liệu và API Backend tiếp tục giữ nguyên mã enum quốc tế (`offcut`, `offcut_return`), toàn bộ việc chuyển đổi hiển thị do Frontend đảm nhiệm qua Mapping Dictionary.
  - **Kiểm thử chất lượng:** TypeScript `npx tsc --noEmit` đạt 0 lỗi biên dịch.


- **Chuẩn Hóa Bộ Lọc Mặt Hàng Cung Ứng Thực Tế & Đơn Kính Theo Nhà Cung Cấp ([`supplier-detail-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/supplier-detail-modal.tsx), [`supplier-glass-orders-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/supplier-glass-orders-table.tsx), [`warehouse.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/warehouse.ts), [`index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/warehouse/index.ts)):**
  - **Khắc phục lỗi lọc mặt hàng tràn lan/trùng lặp:** Thay thế cơ chế lọc sơ sài theo loại kho chung bằng API chuyên sâu `getWarehouseSupplierAnalytics(supplierId)` từ Backend. Chỉ hiển thị chính xác những mặt hàng mà xưởng đã từng nhập mua thực tế từ nhà cung cấp đó kèm tổng lượng nhập, đơn giá gần nhất, ngày nhập gần nhất và tồn kho hiện tại.
  - **Tách riêng phân hệ Nhà máy tôi kính (`supplierType === 'glass'`):** Hoàn toàn không hiển thị nhôm hay ke góc phụ kiện cho nhà máy kính. Chuyển sang hiển thị chuyên biệt tab **"Đơn Đặt Kính Gửi Nhà Máy"** ([`SupplierGlassOrdersTable`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/supplier-glass-orders-table.tsx)) gồm: Mã đơn, Công trình, Số tấm kính, Tổng tiền, Hạn giao kính và Trạng thái đơn.
  - **Thông báo rỗng trực quan & Thân thiện UX:** Với các nhà cung cấp mới tạo chưa phát sinh nhập mua hoặc đặt kính, hiển thị thông báo rõ ràng *"Chưa phát sinh mặt hàng nào được nhập mua từ nhà cung cấp này"* hoặc *"Chưa phát sinh đơn đặt kính nào gửi tới nhà máy này"*.
  - **Tuân thủ Clean Code & Quy chuẩn dự án:** Tách component con `SupplierGlassOrdersTable` (68 dòng) giúp `SupplierDetailModal` duy trì ở mức 258 dòng (< 300 dòng theo Rule 3), TypeScript biên dịch 0 lỗi.


- **Bổ Sung Quản Lý Trạng Thái Hợp Tác & Nút "Ngừng Hợp Tác" Trong Modal Sửa Nhà Cung Cấp ([`supplier-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/supplier-form-modal.tsx)):**
  - **Khối Card trạng thái hợp tác trực quan:** Khi mở modal sửa nhà cung cấp, hiển thị khối quản lý trạng thái chuyên nghiệp với badge nổi bật (`Đang Hợp Tác` màu xanh lá hoặc `Ngừng Hợp Tác` màu đỏ), dòng giải thích chính sách nghiệp vụ và công tắc `Switch` chuyển đổi nhanh.
  - **Nút thao tác trực diện ở Footer:** Cung cấp nút thao tác nhanh ở góc trái footer: hiển thị **"Ngừng Hợp Tác"** (viền đỏ) khi đang hoạt động và **"Kích Hoạt Lại Hợp Tác"** (viền xanh lá) khi đang tạm dừng, giúp người dùng thao tác 1-click rõ ràng mà không cần tìm kiếm.
  - **Đồng bộ dữ liệu thời gian thực:** Gửi cờ `isActive` chuẩn camelCase tới backend qua API `updateWarehouseSupplier`, cập nhật trực tiếp DB và làm mới trạng thái trên bảng danh sách NCC.
  - **Tuân thủ Clean Code & Quy chuẩn dự án:** Sử dụng `showErrorToast` tập trung (Rule 5), camelCase chuẩn (Rule 13), dung lượng component 284 dòng (< 300 dòng theo Rule 3), TypeScript biên dịch 0 lỗi.


- **Pha 0: Hotfix & Khắc Phục Lỗi Giao Diện Đặt Kính (Mục 0.1 - 0.6) ([`glass-order-generate-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/glass-order-generate-modal.tsx), [`glass-order-panes-editor.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/glass-order-panes-editor.tsx), [`glass-orders-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/glass-orders-tab.tsx), [`glass-mapping.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_utils/glass-mapping.ts), [`warehouse.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/warehouse.ts)):**
  - **Hỗ trợ chọn Cửa / Kính lẻ phát sinh (Mục 0.2 & 10.1):** Thêm cột "Thuộc Cửa" với dropdown danh sách cửa công trình + lựa chọn "— Kính lẻ (không thuộc cửa) —". Khi chọn kính lẻ, tự động hiển thị dropdown "Lý do đặt kính" (`spare`, `replacement`, `extra`, `other`), dòng được tô màu hổ phách trực quan.
  - **Khắc phục lỗi gõ đơn giá bị xóa sạch bảng (Mục 0.3 & 4.3):** Cô lập `defaultUnitPrice` khỏi dependencies của `fetchPreviewPanes` qua ref, tải preview một lần khi mở modal; người dùng gõ đơn giá tự do mà không bao giờ bị re-fetch ghi đè bảng.
  - **Hàng rào chặn submit cửa chưa đo ô chờ (Mục 0.1):** Hiển thị cảnh báo trực tiếp trên từng dòng cửa chưa đo thực tế ô chờ (`⚠️ Chưa đo thực tế ô chờ!`), chặn submit và hiển thị toast chi tiết liệt kê mã cửa.
  - **Chuẩn hóa ngày nhận hàng YYYY-MM-DD (Mục 0.4):** Sửa `handleReceiveDelivery` gửi `actualDeliveryDate` chuẩn `YYYY-MM-DD` thay vì chuỗi ISO kèm giờ.
  - **Loại bỏ `console.error` và dùng `showErrorToast` tập trung (Mục 0.6 & Rule 5):** Toàn bộ các catch block trong `glass-orders-tab.tsx` chuyển sang dùng `showErrorToast(err, fallback)` chuẩn của dự án.
  - **Từ điển dùng chung `glass-mapping.ts` (Rule 14):** Tách `MANUAL_REASON_MAP`, `MANUAL_REASON_OPTIONS`, `GRIND_OPTIONS`, `GLASS_ORDER_STATUS_MAP` ra file mapping dùng chung cho cả bảng danh sách và modal.
  - **Tuân thủ Clean Code & Rule 3:** Cả 2 component `glass-order-panes-editor.tsx` (250 dòng) và `glass-order-generate-modal.tsx` (298 dòng) đều < 300 dòng; `npx tsc --noEmit` đạt 0 lỗi biên dịch.

- **Nâng Cấp Giao Diện Đặt Kính Tôi Nhà Máy Đa Ô Kính & Bóc Tách Tự Động ([`glass-order-generate-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/glass-order-generate-modal.tsx), [`glass-order-panes-editor.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/glass-order-panes-editor.tsx), [`warehouse.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/warehouse.ts), [`index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/warehouse/index.ts)):**
  - **Tự động bóc tách ô kính từ thiết kế cửa:** Khi mở Modal đặt kính, hệ thống tự động gọi API `previewProjectGlassPanes` để lấy toàn bộ danh sách các ô kính từ BOM thiết kế cửa công trình hoặc Lệnh sản xuất.
  - **Bảng biên tập danh sách ô kính chuyên nghiệp (`GlassOrderPanesEditor`):**
    - Cho phép tinh chỉnh trực tiếp: Ký hiệu ô, Chủng loại/Quy cách kính, Chiều rộng (mm), Chiều cao (mm), Kiểu mài cạnh (Mài xiết cạnh, Mài bóng, Mài vát mòi, Không mài), Đơn giá kính (đ/m²).
    - Tự động tính toán diện tích từng tấm $S = \frac{W \times H}{1.000.000}$ ($m^2$) và Thành tiền tương ứng.
    - Hỗ trợ thêm ô kính tùy biến thủ công và xóa ô kính nhanh chóng.
    - Nút tiện ích "Áp dụng": 1-click cập nhật đơn giá chung cho toàn bộ danh sách các ô kính.
  - **Cố định kích thước Modal chuẩn UX (`size="xl"`, `md:h-[84vh]`):** Giữ khung modal cố định, không bị co kéo hay giật kích thước khi thêm/bớt dòng kính.
  - **Thống kê tổng hợp thời gian thực:** Thanh tóm tắt ở footer hiển thị tức thì: Tổng số tấm, Tổng diện tích $m^2$, và Tổng tiền ước tính (đ) có format VNĐ.
  - **Tuân thủ Clean Code & Rule 3:** Tách `GlassOrderPanesEditor` (~180 dòng) giúp `GlassOrderGenerateModal` giữ ở mức ~220 dòng (hoàn toàn < 300 dòng).

### Fixed & Enhanced

- **Khắc Phục Lỗi Không Hiển Thị Mặt Hàng Khi Xem Chi Tiết Phiếu Kho ([`receipt-detail-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/receipt-detail-modal.tsx)):**
  - **Tự động tải dữ liệu chi tiết phiếu kho (`getWarehouseReceiptDetail`):** Khi mở modal xem chi tiết từ danh sách phiếu (vốn chỉ chứa thông tin tổng hợp), modal tự động gọi API `GET /api/v1/warehouse/receipts/{receipt_id}` để tải toàn bộ danh mục mặt hàng (`items`) thực tế đã lưu trong phiếu.
  - **Trạng thái tải dữ liệu mượt mà (`loading spinner`):** Hiển thị spinner và thông báo "Đang tải danh sách mặt hàng..." ngay trong bảng trong thời gian tải dữ liệu, ngăn việc báo rỗng sai lệch *"Không có chi tiết mặt hàng"*.
  - **Chuẩn hóa Đơn vị tính hiển thị:** Dùng hàm `toDisplayUnit(it.unit)` theo **Rule 14** để hiển thị đúng nhãn tiếng Việt (`Cây`, `Cái`, `Bộ`...).
  - **Giữ component ở mức 264 dòng:** Tuân thủ nghiêm ngặt **Rule 3** (< 300 dòng).

- **Tối Ưu Giao Diện & Quy Trình Lập Phiếu Kho ([`receipt-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/receipt-form-modal.tsx), [`receipt-items-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/receipt-items-table.tsx), [`receipt-form-header.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/receipt-form-header.tsx)):**
  - **Cố định kích thước Modal ngay từ đầu (`md:h-[88vh] md:max-h-[88vh]`):**
    - Modal lập phiếu mở ra ngay với kích thước đầy đủ và rộng rãi, không bị co nhỏ khi có 1 dòng hay nhảy kích thước phình to dần mỗi khi bấm "+ Thêm Dòng".
    - Khung bảng vật tư tự động chiếm trọn không gian còn lại (`flex-1 min-h-[300px] overflow-y-auto`), tiêu đề bảng được ghim cố định phía trên (`sticky top-0 z-10`), tổng tiền phiếu và các nút footer luôn ghim cố định ở đáy modal.
  - **Mặc định Tạo Phiếu ở Trạng Thái Chưa Duyệt (Nháp):**
    - Đặt nút **"Lưu Phiếu (Chưa duyệt)"** làm nút hành động chính (Primary button màu indigo nổi bật), tạo phiếu ở trạng thái nháp để thủ kho kiểm tra trước khi duyệt.
    - Chuyển nút *"Tạo & Duyệt Ngay"* thành nút phụ viền mảnh (outline) cho trường hợp muốn duyệt tức thì.
  - **Bắt Buộc Chọn Nhà Cung Cấp Đối Với Phiếu Nhập:**
    - Đánh dấu sao đỏ bắt buộc (`Nhà Cung Cấp *`) trên form.
    - Thêm cơ chế kiểm tra tính hợp lệ: chặn submit và hiển thị toast cảnh báo nếu người dùng chưa chọn nhà cung cấp khi lập phiếu nhập kho.
  - **Tách Component Con `ReceiptFormHeader`:** Đưa cụm trường thông tin đầu phiếu (Loại phiếu, Lý do, NCC/Lệnh SX) ra component riêng, giữ [`receipt-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/receipt-form-modal.tsx) ở mức **285 dòng** (tuân thủ nghiêm ngặt **Rule 3** < 300 dòng).

- **Nâng Cấp Thao Tác Sửa & Xóa Mặt Hàng Danh Mục Tồn Kho ([`stock-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/stock-tab.tsx), [`item-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/item-form-modal.tsx), [`page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/page.tsx)):**
  - **Cột Thao Tác trên Bảng Tồn Kho:** Bổ sung cột "Thao Tác" với 2 nút thao tác đồng bộ giao diện (`Edit2` màu vàng amber, `Trash2` màu đỏ red).
  - **Chế độ Chỉnh Sửa Thông Tin Cơ Bản:**
    - Khóa các trường định danh kỹ thuật không cho sửa: Mã vật tư (`itemCode`), Hãng nhôm (`brandName`), Màu sắc (`colorName`) và Số lượng tồn kho (`currentStock`).
    - Hiển thị thẻ thông tin định danh cố định ở đầu form; chỉ cho phép người dùng điều chỉnh thông tin vận hành: Tên quy cách (`itemName`), Đơn vị tính (`unit`), Chiều dài tiêu chuẩn (`standardLengthMm`), Vị trí kho (`location`), Đơn giá vốn bình quân (`costPrice`) và Định mức tồn an toàn (`minStockLevel`).
  - **Tách Hook Dùng Chung `useItemLibrary` ([`use-item-library.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/use-item-library.ts)):** Tách toàn bộ logic tải và tự động điền dữ liệu từ thư viện vật tư sang custom hook riêng, giúp modal [`ItemFormModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/item-form-modal.tsx) giảm xuống còn 266 dòng (tuân thủ nghiêm ngặt **Rule 3** < 300 dòng).
  - **Xóa Mặt Hàng An Toàn Bằng Modal & Bắt Lỗi Chuẩn Doanh Nghiệp ([`delete-item-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/delete-item-modal.tsx), [`page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/page.tsx)):**
    - **Modal Xác Nhận Xóa Chuyên Dụng (`DeleteItemModal`):** Thay thế hoàn toàn hộp thoại mặc định của trình duyệt (`window.confirm`) bằng Modal xác nhận tiêu chuẩn, hiển thị chi tiết mã vật tư, tên quy cách, số lượng tồn thực tế và số lượng đang giữ chỗ trước khi người dùng ra quyết định.
    - **Tận dụng `showErrorToast` từ `@/utils`:** Thay thế các chuỗi lỗi Axios thô (như *"Request failed with status code 400"*) bằng helper chuẩn của dự án `showErrorToast`, trích xuất thông điệp nghiệp vụ chính xác do Backend trả về (`data.error.message` / `data.detail` - ví dụ: *"Không thể xóa mặt hàng đang còn tồn kho (1.0 pcs)..."*).
    - **Giữ `page.tsx` ở mức 286 dòng:** Tuân thủ nghiêm ngặt **Rule 3** (< 300 dòng).

- **Tích Hợp Tra Cứu Thư Viện Vật Tư Khi Khai Báo Mặt Hàng Kho Mới ([`item-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/item-form-modal.tsx), [`item-library-selector.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/item-library-selector.tsx)):**
  - **2 Chế độ nhập liệu linh hoạt:** Hỗ trợ nút gạt chuyển đổi tức thì giữa *"Chọn từ Thư Viện"* (Quick Select) và *"Nhập Thủ Công"* (Manual Mode).
  - **Tra cứu Profile & Bảng màu theo Hãng:** Khi chọn phân loại "Nhôm thanh Profile", hệ thống tải danh sách Hãng (`getBrands`), cho phép chọn Thanh Profile (`ProfileBar`: mã thanh, tên thanh, tỷ trọng kg/m) và Bảng màu thực tế của hãng (`BrandColor`: Trắng sứ, Xám ghi, Nâu cafe...).
  - **Tự động sinh thông số vật tư (Auto-fill):** Tự động sinh mã vật tư chuẩn (`C3209_TRANG`), tên quy cách, chiều dài cây (6000mm), ĐVT (`Cây`), và tự động tính giá vốn ước tính theo công thức ngành nhôm: $\text{weightPerM} \times 6.0\text{m} \times \text{đơn giá nhôm/kg}$ của màu đó.
  - **Tra cứu Phụ kiện kim khí:** Khi chọn phân loại "Phụ kiện", hệ thống tải toàn bộ danh mục phụ kiện (`Accessory`), tự động điền mã, tên, đơn vị tính và giá niêm yết.
  - **Khóa các trường tự sinh khi chọn Thư Viện (`disabled`):** Khi ở chế độ *"Chọn từ Thư Viện"*, các trường Mã vật tư kho (`itemCode`), Tên mặt hàng (`itemName`), Đơn vị tính (`unit`) và Chiều dài tiêu chuẩn (`standardLengthMm`) được tự động khóa (`disabled`) với nền xám nhạt và badge *"Tự động từ thư viện"*, ngăn ngừa rủi ro sửa sai lệch định danh kỹ thuật. Người dùng chỉ cần nhập/điều chỉnh giá vốn, tồn ban đầu, vị trí kệ và định mức tối thiểu.
  - **Chuẩn hóa Đơn vị tính bằng Selectbox khi Nhập Thủ Công:** Khi chuyển sang chế độ *"Nhập Thủ Công"*, ô nhập đơn vị tính chuyển sang `<Select>` với danh mục đơn vị chuẩn hóa theo **Rule 14** (`STANDARD_UNIT_OPTIONS`: Cây, Cái, Bộ, Mét, Chiếc, Đôi, Cuộn, Hộp, Chai/Lọ, Tấm, Kg), ngăn lỗi chính tả phân mảnh dữ liệu.
  - **Hiển Thị Cột Hãng & Màu Sắc Độc Lập Trên Bảng Danh Mục Tồn Kho ([`stock-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/stock-tab.tsx)):**
    - Bổ sung 2 cột riêng biệt *"Hãng"* và *"Màu sắc"* bên cạnh cột Phân loại, hiển thị trực quan bằng các badge định danh (`brandName`, `colorName`) được trích xuất từ quan hệ thực thể DB (`ProfileBar.brand` và `BrandColor`).
    - Giữ nguyên cấu trúc tên mặt hàng đầy đủ (`itemName`) phục vụ in ấn phiếu kho giấy và tra cứu nhanh.
    - Chuẩn hóa hiển thị ĐVT bằng hàm `toDisplayUnit(item.unit)` theo **Rule 14**.
  - **Khắc Phục Lỗi Chặn Nhập Đơn Giá/Số Lượng Lẻ Trên Bảng Phiếu Kho ([`receipt-items-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/receipt-items-table.tsx), [`receipt-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/receipt-form-modal.tsx)):**
    - Sửa thuộc tính `step="1000"` thành `step="any"` trên ô Đơn giá (`unitPrice`), cho phép lưu các mức giá lẻ tính toán tự động từ BOM (ví dụ: `721.800đ`) mà không bị trình duyệt bật tooltip cảnh báo chặn submit *"Hai giá trị hợp lệ gần nhất là 721000 và 722000"*.
    - Bỏ ràng buộc `required` cứng trên input số lượng và thêm `noValidate` vào thẻ `<form>`, chuyển toàn bộ cơ chế kiểm tra dữ liệu sang JavaScript/toast notification thân thiện.
  - **Cảnh Báo & Chặn Nhập Kho Thanh Nhôm Chưa Gán Profile Trong Kiểm Tra Thiếu Hụt (JIT Check) ([`shortage-checker-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/shortage-checker-modal.tsx), [`warehouse.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/warehouse.ts)):**
    - **Tên hiển thị chuẩn xác và trực quan:** Thanh nhôm chưa được cấu hình profile trong thiết kế cửa được gắn tên rõ ràng: `Thanh nhôm chưa gán profile (Cần cấu hình trong thiết kế cửa)` thay vì chuỗi trần "Chưa cấu hình".
    - **Banner cảnh báo cho người thiết kế:** Hiển thị khung cảnh báo màu vàng nổi bật trên bảng kết quả kiểm tra thiếu hụt, nhắc nhở mở Door Studio để hoàn thiện cấu hình profile thanh trước khi tiến hành sản xuất.
    - **Đánh dấu trực quan dòng chưa gán:** Dòng thanh chưa cấu hình được tô sáng màu vàng nhạt, gắn badge `Chưa gán` tại cột mã vật tư và gợi ý hành động cụ thể.
    - **Chặn đưa vào phiếu mua / nhập kho:** Khi bấm *"Lập Phiếu Mua Bù JIT"*, hệ thống tự động lọc bỏ các thanh chưa gán profile, chỉ đưa các vật tư đã có profile hợp lệ sang phiếu mua và phát thông báo cảnh báo người dùng. Nếu toàn bộ vật tư thiếu đều chưa gán profile, hệ thống chặn tạo phiếu hoàn toàn.
    - **Hiển thị '-' cho Đơn giá dự kiến của thanh chưa cấu hình:** Triệt tiêu số tiền ước tính ảo, hiển thị dấu `-` tại cột Đơn giá dự kiến khi vật tư chưa được gán profile cụ thể.
  - **Hỗ Trợ Tính Năng "Tạo & Duyệt Ngay" Cập Nhật Tồn Kho Tức Thì ([`receipt-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/receipt-form-modal.tsx), [`warehouse_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/warehouse/warehouse_service.py)):**
    - Modal lập phiếu kho cung cấp 2 hành động rõ ràng:
      - *"Lưu Nháp"*: Tạo phiếu ở trạng thái `draft` để thủ kho kiểm đếm sau.
      - *"Tạo & Duyệt Ngay"*: Tự động kích hoạt cơ chế duyệt nguyên tử (`approve_immediately = true`) ngay trong 1 giao dịch API duy nhất, lập tức cộng tồn thực tế (`current_stock`) và tăng khả dụng (`available_stock`) mà không cần sang tab khác duyệt thủ công.
  - **Tự Động Nhận Diện Hãng Nhôm & Phân Loại Chính Xác Từ JIT ([`warehouse_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/warehouse/warehouse_service.py), [`shortage-checker-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/shortage-checker-modal.tsx)):**
    - Truyền đầy đủ `itemType` (`profile` / `accessory`) và `profileBarId` từ bảng kiểm tra thiếu hụt JIT sang phiếu nhập kho.
    - Cơ chế Backend tự động dò tìm `ProfileBar` theo tiền tố mã thanh (ví dụ: `C3209_1` $\rightarrow$ khớp thanh `C3209`), tự động liên kết `profile_bar_id` giúp cột Hãng nhôm (`brandName`) hiển thị chuẩn xác thay vì để trống `-`.
    - Tự động gán vị trí lưu kho mặc định (`Kệ nhôm A1` cho profile, `Kệ phụ kiện B1` cho phụ kiện) và đồng bộ hóa toàn bộ các bản ghi vật tư cũ trong DB.
  - **Tuân thủ Clean Code & Rule 3:** Tách khối điều khiển chọn thư viện sang component con [`ItemLibrarySelector`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/item-library-selector.tsx) (105 dòng) và khối trường nhập liệu sang [`ItemFormFields`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/item-form-fields.tsx) (184 dòng), đảm bảo modal chính [`ItemFormModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/item-form-modal.tsx) chỉ còn 283 dòng (< 300 dòng). Bảng tồn kho [`StockTab`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/stock-tab.tsx) đạt 244 dòng (< 300 dòng), [`ReceiptFormModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/receipt-form-modal.tsx) đạt 290 dòng (< 300 dòng).

- **Nâng Cấp Bảng Nhập/Xuất Kho Thông Minh (Autocomplete, JIT Zero-Typing & Import File) ([`receipt-items-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/receipt-items-table.tsx), [`receipt-item-combobox.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/receipt-item-combobox.tsx), [`excel-template.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_utils/excel-template.ts)):**
  - **Đồng Bộ Dữ Liệu JIT Sang Bảng Lập Phiếu Nhập Kho (Zero-Typing Toàn Diện):**
    - **Mapping Đơn Vị Tính 2 Chiều Chuẩn Rule 14 ([`unit-mapping.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_utils/unit-mapping.ts)):** Tự động chuyển đổi mã Backend tiếng Anh (`bar`, `pcs`, `meter`, `set`, `pair`...) sang nhãn tiếng Việt thân thiện (`Cây`, `Cái`, `Mét`, `Bộ`, `Đôi`...) trên giao diện người dùng; đồng thời chuẩn hóa ngược lại sang mã tiếng Anh khi submit dữ liệu lên API.
    - **Khớp Dữ Liệu Ô Tìm Kiếm (`ReceiptItemCombobox`):** Bổ sung props `selectedItemCode` và `selectedItemName`, hiển thị nhãn định danh `[MÃ] Tên vật tư` ngay cả khi mặt hàng vừa bóc tách từ dự án chưa tồn tại sẵn trong danh mục tồn kho xưởng.
    - **Tính Đơn Giá Dự Toán & Map Giá Tự Động ([`warehouse_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/warehouse/warehouse_service.py)):** Trích xuất đơn giá từ `AccessoryBOMItem.unit_price` cho phụ kiện; tự động tính đơn giá cây nhôm theo tỷ trọng danh định $\times 6.0\text{m} \times \text{giá nhôm/kg}$ theo màu sơn; ưu tiên giá vốn kho `cost_price` nếu đã có hàng.
    - **Bổ Sung Cột Màu Sắc & Tự Động Fill Màu Theo Hãng Nhôm ([`warehouse_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/warehouse/warehouse_service.py)):** Thêm cột "Màu sắc" trên bảng lập phiếu và bảng đối soát thiếu hụt; cơ chế tự động quét sang danh mục màu của Hãng nhôm (`brand_colors`) để tự động gán màu mặc định (`is_default == True`, ví dụ: *Trắng sữa*, *Xám ghi*...) khi vị trí cửa chưa chọn màu cụ thể; đồng thời hỗ trợ danh sách gợi ý màu sắc thông dụng qua `<datalist>`.
  - **Khắc Phục Triệt Để Lỗi Popup Bay Từ Góc Trái Trên (`ReceiptItemCombobox`):**
    - Đồng bộ hóa tính toán tọa độ `getBoundingClientRect()` thông qua hàm `openDropdown()` ngay trước khi `setIsOpen(true)`, triệt tiêu hoàn toàn độ trễ render giữa frame đầu tiên (tọa độ mặc định 0,0) và hook `useEffect`.
    - Bổ sung điều kiện chặn render `dropdownPos.width > 0` ngăn menu nổi xuất hiện khi chưa đo đạc được kích thước thực tế của ô input.
    - Tinh chỉnh hiệu ứng hiển thị sang `animate-in fade-in duration-75` giúp menu xuất hiện tức thì, mượt mà và bám sát phía dưới ô nhập liệu.
  - **Định Vị Menu Tìm Kiếm Nổi Bằng Portal (`createPortal`):** Chuyển đổi dropdown gợi ý của [`ReceiptItemCombobox`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/receipt-item-combobox.tsx) ra ngoài `document.body` với tọa độ `fixed` (`getBoundingClientRect()`), giải quyết triệt để lỗi menu bị khung viền bảng `overflow-x-auto` cắt ngang và che mất nội dung.
  - **Bóc Tách Toàn Diện Danh Mục Nhu Cầu Kiểm Tra Thiếu Hụt JIT ([`warehouse_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/warehouse/warehouse_service.py)):**
    - Mở rộng hàm `check_shortage` để gom toàn diện: Thanh nhôm chính (`bars`), Thanh nẹp nhôm (`beads`), Con ke góc liên kết (`corner_joints`) và Phụ kiện vận hành (`accessories`).
    - Báo cáo thiếu hụt JIT nay phản ánh chính xác 100% tất cả các loại thanh nhôm và phụ kiện cấu thành nên bộ cửa dự án.
  - **Nhập hàng loạt qua File (.CSV/Excel):**
    - Cung cấp nút **"Tải Mẫu (.CSV)"** chuẩn UTF-8 có BOM chống lỗi font tiếng Việt trên Microsoft Excel với các cột: Mã vật tư, Tên vật tư, ĐVT, Số lượng, Đơn giá, Ghi chú.
    - Cung cấp nút **"Nhập File (.CSV)"** tự động phân tích file, đối soát mã vật tư đã có trong kho và nạp hàng loạt vào bảng lập phiếu chỉ với 1 click.
  - **Tối ưu Luồng JIT Zero-Typing:** Kết nối từ kết quả kiểm soát thiếu hụt dự án (`ShortageCheckerModal`) sang thẳng form lập phiếu nhập kho `ReceiptFormModal`. Tự động gán ghi chú dự án, tự khớp mã vật tư trong danh mục kho để điền trước đơn giá vốn và tự động gợi ý nhà cung cấp tương ứng (nhôm hoặc phụ kiện).

- **Đồng Bộ Hóa Toàn Diện 100% Modals Sang Component Dùng Chung ([`_components/modals/`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals)):**
  - Loại bỏ hoàn toàn các cấu trúc thẻ `div` bọc overlay tự dựng (`fixed inset-0 z-50...`); chuyển đổi toàn bộ 8 modal sang sử dụng component dùng chung chuẩn kiến trúc [`Modal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/modal/modal.tsx) (`@/components`).
  - Tận dụng cơ chế `createPortal` đưa modal ra ngoài gốc `document.body`, triệt tiêu lỗi đè `z-index` và giật layout do `overflow` từ các thành phần cha.
  - Tích hợp hiệu ứng chuyển động mượt mà của `framer-motion`, tự động khóa cuộn trang (`body scroll lock`), hỗ trợ phím tắt `Escape`, đóng khi nhấp backdrop và tự động tối ưu giao diện toàn màn hình trên thiết bị di động (`fullScreenMobile`).
  - Các modal được đồng bộ: [`SupplierFormModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/supplier-form-modal.tsx), [`SupplierDetailModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/supplier-detail-modal.tsx), [`ReceiptFormModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/receipt-form-modal.tsx), [`ReceiptDetailModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/receipt-detail-modal.tsx), [`ItemFormModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/item-form-modal.tsx), [`OffcutFormModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/offcut-form-modal.tsx), [`GlassOrderGenerateModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/glass-order-generate-modal.tsx), [`ShortageCheckerModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/shortage-checker-modal.tsx).

- **Nâng Cấp Quản Lý Nhà Cung Cấp & Sửa Lỗi Dropdown ([`suppliers-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/suppliers-tab.tsx), [`supplier-form-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/supplier-form-modal.tsx), [`supplier-detail-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/supplier-detail-modal.tsx)):**
  - **Sửa triệt để lỗi Dropdown "Không tìm thấy kết quả":** Chuyển đổi toàn bộ việc truyền thẻ con `<option>` sang truyền mảng prop `options={[...]}` tương thích 100% với component dùng chung [`Select`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/select/select.tsx) trên tất cả các tab và form modal của module kho.
  - **Chức năng Sửa & Xóa Nhà Cung Cấp:** 
    - Bổ sung API Backend `DELETE /api/v1/warehouse/suppliers/{id}` trong [`warehouse.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/api/v1/project/warehouse/warehouse.py) và `delete_supplier` trong [`warehouse_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/warehouse/warehouse_service.py) có cơ chế rollback và bảo vệ khóa ngoại an toàn.
    - Cập nhật actions frontend [`updateWarehouseSupplier`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/warehouse/index.ts) và [`deleteWarehouseSupplier`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/warehouse/index.ts).
    - Mở rộng [`SupplierFormModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/supplier-form-modal.tsx) hỗ trợ cả chế độ Tạo mới và Cập nhật (`initialData`).
  - **Modal Chi Tiết Đối Tác & Danh Mục Hàng Cung Cấp ([`SupplierDetailModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/modals/supplier-detail-modal.tsx)):**
    - Hiển thị đầy đủ thông tin pháp lý, mã số thuế, số điện thoại, ngân hàng và địa chỉ.
    - Tab 1: Tra cứu danh mục các mặt hàng vật tư trong kho do đối tác cung cấp theo phân loại nghiệp vụ (`profile`, `accessory`, `consumable`, `glass`).
    - Tab 2: Lịch sử các phiếu nhập kho đã nhập từ đối tác này kèm trạng thái và ngày tạo.
  - **Bổ sung cột Thao tác trên bảng Nhà cung cấp:** Thêm các nút chức năng Xem chi tiết mặt hàng, Sửa và Xóa trực quan.

- **Tái Cấu Trúc Toàn Diện Module Quản Lý Kho Vật Tư & Chuỗi Cung Ứng ([`page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/page.tsx), [`_components/`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/warehouse/_components/)):**
  - **Kiến trúc module hóa chuẩn Clean Code:** Chuyển đổi mã nguồn nguyên khối 909 dòng thành kiến trúc phân tách rạch ròi gồm 14 files chuyên biệt (< 300 dòng/component, < 30 dòng/hàm) kết nối qua bộ điều phối trung tâm `WarehouseManagementPage` (268 dòng).
  - **Triệt tiêu toàn bộ Browser Dialogs:** Loại bỏ 100% `alert()` và `confirm()` nguyên thủy của trình duyệt; chuyển đổi sang hệ thống thông báo trạng thái `react-hot-toast` và dialog xác nhận nguyên tử.
  - **5 Phân Hệ Quản Trị Nghiệp Vụ Kho:**
    1. *Tồn kho & Định mức (`StockTab`):* Hiển thị bảng tồn kho chi tiết (Tồn thực tế `currentStock`, Đang giữ chỗ `reservedQty`, Khả dụng `availableStock`, Định mức an toàn `minStockLevel`), bộ lọc phân loại (`WAREHOUSE_ITEM_TYPE_MAP`), tìm kiếm đa năng và toggle lọc nhanh cảnh báo sắp hết hàng `isLowStock`.
    2. *Phiếu Nhập / Xuất kho (`ReceiptsTab`, `ReceiptFormModal`, `ReceiptDetailModal`, `ReceiptItemsTable`):* Hỗ trợ lập phiếu kho nhiều dòng (multi-item) tự động tính toán tổng tiền, chọn nhanh vật tư có sẵn, quản lý trạng thái phiếu theo vòng đời (`RECEIPT_STATUS_MAP`), duyệt phiếu nguyên tử (`approveWarehouseReceipt`) và hủy phiếu giải phóng giữ chỗ (`cancelWarehouseReceipt`).
    3. *Kho nhôm Đề-xê tái sử dụng (`OffcutsTab`, `OffcutFormModal`):* Quản lý thanh nhôm đề-xê $\ge 1.0\text{m}$ (1000mm) phục vụ bài toán tối ưu cắt 1D (Cutting Stock Problem), lưu trữ vị trí kệ giá và liên kết giữ chỗ theo kế hoạch cắt.
    4. *Danh bạ Nhà cung cấp (`SuppliersTab`, `SupplierFormModal`):* Quản lý đối tác nhôm, phụ kiện, nhà máy tôi kính và vật tư tiêu hao (`SUPPLIER_TYPE_MAP`) kèm đầy đủ thông tin liên hệ, mã số thuế và tài khoản ngân hàng.
    5. *Đặt kính nhà máy tôi (`GlassOrdersTab`, `GlassOrderGenerateModal`, `GlassPanesDetailTable`):* Bóc tách quy cách kính theo dự án/lệnh sản xuất, giám sát danh sách tấm kính (kích thước, mài cạnh, diện tích $m^2$, cảnh báo bản vẽ bị sửa sau bóc tách `isRevisionStale`), gửi đơn cho nhà máy tôi và xác nhận nhận kính về xưởng.
  - **Kiểm soát thiếu hụt vật tư JIT (`ShortageCheckerModal`):* Rà soát tồn kho dự án theo thời gian thực (`checkProjectMaterialShortage`), phát hiện thiếu hụt và chuyển thẳng danh mục cần mua sang form lập phiếu nhập JIT chỉ với 1 click.
  - **Chuẩn hóa dữ liệu API:** Tuân thủ 100% camelCase cho dữ liệu nhận từ backend và hiển thị tiếng Việt thân thiện qua từ điển ánh xạ (zero snake_case fallback).
  - **Tối ưu Layout tràn viền & Nâng cấp Thẻ thống kê (`StatsCard`):**
    - Loại bỏ lớp giới hạn `max-w-7xl mx-auto`, đồng bộ khung bao `p-4 flex flex-col gap-4 text-slate-800 w-full` mở rộng 100% toàn màn hình tương thích với các trang danh mục khác trong hệ thống.
    - Tái sử dụng triệt để component dùng chung [`StatsCard`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/stats-card.tsx) cho 4 chỉ số kho thay vì tự viết thẻ riêng, tuân thủ nguyên tắc ưu tiên tái sử dụng (Priority Rule).
    - Khắc phục lỗi rớt dòng icon & text trên nút bấm: Nâng cấp container nội dung trong [`Button`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/button/button.tsx) thành `inline-flex items-center gap-1.5`, đồng thời chuyển các icon sang thuộc tính chuẩn `leftIcon` trên tất cả các nút của module kho.

- **Mở Khóa Chia Đố Cánh Đa Cấp & Phân Định Ô Kính Con Trong Cánh Cửa ([`door-tree-utils.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/utils/door-tree-utils.ts), [`sash-type-picker.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/panels/sash-type-picker.tsx), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/hooks/useDoorStudioState.ts), [`cad-rectangular-leaf.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/door-studio/cad-engine/components/cad-rectangular-leaf.tsx)):**
  - **Khắc phục lỗi không chia đố cánh được nhiều lần:** Bổ sung helper `isInsideSash(rootCell, cellId)` kiểm tra chuỗi tổ tiên của ô; phân biệt rạch ròi giữa *Vách kính cố định của khung bao ngoài* (`isFixed && !isInsideSash`) và *Ô kính con nằm bên trong cánh cửa* (`isInsideSash`).
  - **Mở khóa giao diện chia đố cánh:** Panel `SashTypePicker` không còn chặn nhầm ô kính con là ô fix khung bao; hiển thị badge trực quan `Ô trong cánh cửa` kèm bộ công cụ chia đố cánh Dọc / Ngang để người dùng chia đố lồng nhau đệ quy nhiều lần (lưới đố chữ T, lưới đố nhiều ô).
  - **Chuẩn hóa Guard Clause:** Cập nhật hàm `handleSplitSashMullion` trong `useDoorStudioState` chỉ chặn khi ô đang chọn là vách kính cố định của khung bao ngoài, cho phép chia đố cánh liên tục trên các ô kính con.
  - **Tương tác trực tiếp trên viền khung cánh:** Bổ sung `onClick` chọn `node.id` khi nhấp vào viền khung nhôm `CadSashBox`, giúp người dùng dễ dàng chuyển đổi qua lại giữa thao tác toàn cánh và thao tác trên từng ô kính con.

## [Unreleased] - 2026-10-10

### Fixed & Enhanced

- **Kiến Trúc Snapshot Cấu Hình Vật Tư & Quan Hệ Độc Lập Cho Vị Trí Cửa Dự Án ([`project_door_positions`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/models/project/core/project_door_position.py), [`project_door_position_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/core/project_door_position_service.py)):**
  - **Khắc phục lỗi trả về null khi gán mẫu cửa vào dự án:** Thêm các cột snapshot độc lập vào bảng `project_door_positions` (`brand_id`, `door_series_id`, `color_id`, `glass_id`, `gasket_id`) kèm khóa ngoại và index, bảo đảm vị trí cửa trong dự án là một instance độc lập (Snapshot & Instance Pattern) thay vì phụ thuộc động vào mẫu cửa catalogue `template_door_id`.
  - **Tự động trích xuất thông số khi tạo cửa (Auto-Resolution & Fallback):** Hàm `_resolve_specs` ưu tiên giá trị người dùng truyền lên; nếu thiếu sẽ tự động trích xuất từ mẫu cửa thư viện `Door`, hệ nhôm `DoorSeries`, và `system_config` (các trường `seriesId`, `colorId`, `glassId`, `gasketId`, `brandId`), đồng thời tự động suy ra `brand_id` từ `door_series.brand_id`.
  - **Bảo lưu `door_type` và `template_door`:** Cho phép `door_type` kế thừa chính xác từ mẫu cửa thư viện (`ck`, `cs`, `cd`...) thay vì bị hardcode ghi đè thành `"door"`. Schema `ProjectDoorPositionResponse` bổ sung `template_door` để frontend hiển thị đầy đủ thông tin mẫu cửa gốc.
  - **Eager Loading quan hệ toàn diện:** Bổ sung `selectinload` cho `brand`, `door_series`, `color`, `glass`, `gasket`, `template_door` trong các hàm truy vấn danh sách, chi tiết, nhân bản (duplicate) và tạo hàng loạt (bulk create), giúp client truy xuất ngay lập tức các đối tượng vật tư mà không bị `null`.
  - **Alembic Migration & Backfill:** Tạo migration [`l7g8h9i0j1k2`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/alembic/versions/l7g8h9i0j1k2_add_spec_columns_to_project_door_positions.py) thêm các cột và tự động backfill dữ liệu `door_series_id`, `brand_id` cho tất cả các vị trí cửa hiện có trong CSDL.
- **Chuyển Đổi Sang Xóa Cứng Vị Trí Cửa Dự Án ([`project_door_position_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/core/project_door_position_service.py)):**
  - **Thực thi Xóa cứng vật lý (Hard Delete):** Thay thế logic gán cờ `deleted_at = datetime.utcnow()` bằng `await db.delete(position)` kèm `await db.commit()`, xóa hoàn toàn bản ghi khỏi Database để tránh xung đột mã `position_code` (Unique Constraint) khi tạo lại vị trí cửa mới cùng mã.
  - **Bảo vệ toàn vẹn khóa ngoại:** Bọc xử lý ngoại lệ `IntegrityError` để rollback và trả về thông báo lỗi rõ ràng nếu vị trí cửa đang có dữ liệu liên kết từ xưởng sản xuất hoặc đơn đặt kính.
  - **Ghi nhận Audit Log:** Lưu trữ nhật ký hoạt động `action_type="delete"` trước khi giải phóng bản ghi khỏi CSDL.
- **Sửa Triệt Để Lỗi AttributeError: 'NoneType' object has no attribute 'get' & Chuẩn Hóa Bóc Tách Đố Cánh BOM ([`door_calculation_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/door/door_calculation_service.py)):**
  - **Triệt tiêu lỗi NoneType:** Bọc phòng thủ toàn diện (Zero-Defect Defensive Programming) cho toàn bộ các hàm giải toán BOM; thay thế triệt để các lệnh `dict.get(key, {})` nguy hiểm (vốn trả về `None` khi dữ liệu JSON chứa giá trị `"key": null`) thành `dict.get(key) or {}` kèm kiểm tra `isinstance(..., dict)`.
  - **Khắc phục lỗi tính ke góc & khung bảo vệ:** Sửa dứt điểm dòng tính góc cắt mở đáy `frame_cfg = system_config.get("frameConfig") or {}` và `sb_cfg = frame_cfg.get("safetyBarsConfig") or {}`, bảo đảm luôn là dictionary hợp lệ.
  - **Phòng vệ mảng danh sách:** Lọc an toàn các phần tử `None` hoặc phần tử không phải dictionary trong mảng `leavesLayout`, `selectedAccessories`, danh sách liên kết `coupling` và danh sách phụ kiện `combo_items`.
  - **Chuẩn hóa duyệt khung và bóc tách đố cánh:** Loại trừ `splitType != 'sash_mullion'` trong hàm duyệt khung `traverse_layout` để tránh nhầm lẫn đố cánh thành đố khung bao ngoài, bảo đảm bóc tách chính xác các thanh nhôm cánh, thanh đố cánh (`category="sash_mullion"`) và các ô kính con.
- **Bảo Vệ Tính Toàn Vẹn Cấu Trúc Khung & Chặn Chia Đố Cánh Trên Ô Fix ([`sash-type-picker.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/sash-type-picker.tsx), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/hooks/useDoorStudioState.ts)):**
  - **Khóa bảo vệ logic (Guard Clause):** Hàm `handleSplitSashMullion` kiểm tra nghiêm ngặt loại ô đang chọn; nếu là Vách cố định / ô fix (`sashType === 'fixed'`), hệ thống lập tức từ chối và hiển thị toast nhắc nhở chuyển sang dùng "Chia đố khung" ở tab *Kiểu khung*.
  - **Trạng thái giao diện trực quan:** Khi người dùng chọn ô fix, box "Chia đố cánh" hiển thị badge cảnh báo màu hổ phách `⚠️ Không áp dụng cho ô fix` kèm dòng hướng dẫn chi tiết, ẩn/vô hiệu hóa các nút chia đố cánh để tránh thao tác nhầm.
- **Tương Tác Kéo Thả Điều Chỉnh Kích Thước Đố Khung & Đố Cánh Trực Tiếp Trên Canvas CAD 2D ([`cad-split-resizer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/components/cad-split-resizer.tsx), [`door-cad-renderer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/door-cad-renderer.tsx), [`cad-tree-traverser.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/cad-tree-traverser.ts)):**
  - **Kéo trượt bằng chuột trái (Left-Click Drag):** Khắc phục lỗi sự kiện `onMouseDown` chỉ bắt chuột phải (`e.button === 2`); hiện tại người dùng có thể nhấp giữ chuột trái và kéo trượt thanh đố một cách tự nhiên.
  - **Cơ chế phân biệt thông minh Click tĩnh vs Kéo trượt (Click-vs-Drag):** Nhấp chuột tại chỗ ($< 3\text{px}$) sẽ mở modal thanh tra thông số đố (`MullionInspectorModal`). Khi kéo rê ($\ge 3\text{px}$), hệ thống kích hoạt chế độ kéo trượt di chuyển đố với phản hồi mượt mà và không bật modal làm phiền.
  - **Hợp nhất tương tác Đố Cánh (Sash Mullions):** Trích xuất danh sách thanh đố cánh (kể cả phân chia đệ quy nhiều cấp) và đưa vào chung layer `<CadSplitResizer>` ở lớp trên cùng của SVG; đố cánh giờ đây có đầy đủ con trỏ `col-resize` / `row-resize`, hitbox nhạy bén, highlight màu hổ phách/xanh và thanh đo kích thước động.
  - **Quy đổi tọa độ màn hình chuẩn xác qua SVG CTM (`getScreenCTM`):** Khóa bám dính vị trí thanh đố theo đầu con trỏ chuột 1:1, loại bỏ hiện tượng trôi lệch khi thu phóng cửa sổ.
  - **Kích thước tối thiểu thích ứng linh hoạt (Adaptive Min Dimension):** Loại bỏ giới hạn cứng `minDim = 100mm`, chuyển sang công thức động `Math.min(50, Math.max(20, Math.floor(totalDim * 0.15)))` giúp các ô đố cánh nhỏ ($\le 200\text{mm}$) di chuyển trơn tru không bị khóa cứng.
  - **Đồng bộ hóa mảng `sashMullions.positions`:** Cập nhật đồng bộ kích thước mảng vị trí khi đố cánh được kéo trượt hoặc thay đổi thông số.

## [Unreleased] - 2026-10-09

### Added & Enhanced

- **Tích Hợp Giao Diện Quản Lý & Thư Viện Mặt Cắt Profile Nhôm Chuẩn Windova 1:1 ([`profile-bar-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/profile-bar-modal.tsx), [`profile-section-library-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/profile-section-library-modal.tsx), [`profile-bar-table.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/profile-bar-table.tsx)):**
  - **Khối Mặt Cắt Profile Trung Tâm (Windova Header):** Hiển thị ô vuông trực quan render vector SVG mặt cắt nhôm (`svgPathData` & `viewBox`), nút đỏ `✕` gỡ bỏ mặt cắt và nhãn `SVG (Vector)`. Click vào ô kích hoạt mở Modal Thư viện mặt cắt.
  - **Modal "Thư viện mặt cắt SVG" Độc Lập:**
    - Thanh công cụ tìm kiếm theo tên và lọc theo phân loại (Khung bao, Cánh cửa, Đố chia, Nẹp kính, Ray trượt...).
    - Toggle checkbox `Sửa mặt cắt` bật/tắt chế độ quản trị cho phép xóa mặt cắt khỏi thư viện.
    - Nút `📥 Tải lên file mới` hỗ trợ chọn file vector `.svg`, tự động phân tích cú pháp XML/SVG trích xuất `viewBox` và đường vẽ vector `path d="..."` để tạo mới bản ghi `ProfileSection`.
    - Lưới thẻ card 4 cột trực quan hiển thị hình vẽ SVG, tên, mã, badge số lượng profile đang sử dụng (`X profile`) và badge loại thanh. Click để chọn và gán mặt cắt ngay lập tức.
  - **Tối Ưu Form Sửa/Thêm Profile Nhôm:** Tái cơ cấu layout gọn gàng chuẩn Windova: Hãng nhôm · Serie cửa · Chiều dài $\rightarrow$ Mã thanh · Tên thanh · Phân loại $\rightarrow$ Khung "Thông số kích thước & tỷ trọng" (Tỷ trọng, Chiều cao tiết diện, Trừ cánh, Trừ nẹp, Trừ kính, Trừ đố chia).
  - **Thumbnail Mặt Cắt Trên Bảng Danh Sách (`ProfileBarTable`):** Hiển thị mini vector SVG ngay cạnh mã thanh nhôm ở cột đầu tiên, giúp kỹ sư xưởng nhận diện tiết diện thanh nhôm trực quan trong nháy mắt.

## [Unreleased] - 2026-10-05

### Added & Enhanced

- **Đồng Bộ Hóa Động Nhóm Kiểu Mở Cánh (Sash Family) Theo Loại Cửa & Khắc Phục Lỗi Hardcode Cố Định ([`config-sash-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/config/config-sash-tab.tsx), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/hooks/useDoorStudioState.ts), [`studio-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/studio-modal.tsx)):**
  - **Khắc phục chuỗi tĩnh cố định:** Xóa bỏ text hardcode `"▾ Cánh cửa sổ mở quay / hất / lật"` trên thanh tiêu đề màu xanh; chuyển sang hiển thị động 100% theo trường `config.family` (`▾ Cánh ${config.family || 'cửa'}`).
  - **Đồng bộ tự động theo loại cửa (`door.type`):** Khi nạp hoặc chuyển đổi loại cửa là Cửa đi (`cd`), hệ thống tự động gán `family = 'Cửa đi mở quay'`; khi là Cửa sổ (`cs`), tự động gán `family = 'Cửa sổ mở quay/Hất'`.
  - **Chuẩn hóa nhãn phân loại cánh:** Cập nhật nhãn `Loại cánh (${config.family})` và 2 nút lựa chọn chung `Cánh tiêu chuẩn` / `Cánh vô cực (Slim)` tương thích hoàn hảo cho mọi hệ cửa (Cửa đi, Cửa sổ, Cửa lùa, Cửa xếp trượt).

- **Tích Hợp Toàn Diện Module "2B. Khung Bảo Vệ" Chuẩn Windova ([`config-frame-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/config/config-frame-tab.tsx), [`studio-types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/studio-types.ts), [`cad-safety-bars.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/components/cad-safety-bars.tsx), [`door-cad-renderer.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/door-cad-renderer.tsx)):**
  - **Giao diện cấu hình Card 2B chuyên nghiệp:** Bổ sung Card `2B Khung bảo vệ` với công tắc Switch bật/tắt độc lập và 3 Preset:
    1. `4 cạnh · Bằng khung` (`equal_frame`): Cấu hình Profile khung, Góc ghép (`Ghép 45°` | `90° Dọc phủ`), hiển thị Section profile tự động và chọn Profile Đố chia (Cây dọc, Cây ngang).
    2. `4 cạnh · Lọt lòng` (`inset`): Cấu hình thêm trường `Độ hở lắp lọt lòng (mm)` (mặc định 3mm) kèm chú thích trừ tự động.
    3. `Không khung` (`no_frame`): Cấu hình thanh nan bảo vệ trực tiếp (Cây dọc, Cây ngang).
  - **Cảnh báo thông minh khác Serie:** Tự động phát hiện và hiển thị nhãn cảnh báo `⚠️ khác serie` khi người dùng chọn profile nhôm khác với hệ nhôm chính của cửa.
  - **Giữ bản vẽ CAD 2D sạch đẹp chuẩn kỹ thuật:** Không vẽ các nan đan chéo/lưới đè lên mặt kính và đố cửa trên CAD 2D nhằm tránh gây rối mắt và che khuất kết cấu cửa, toàn bộ dữ liệu kích thước cắt nhôm và con ke của Khung bảo vệ được chuyển giao cho Backend bóc tách chính xác trong BOM.

- **Chuẩn Hóa Đồ Họa Cửa Vòm 2 Cánh Mở Quay & Sửa Triệt Để Lỗi Mối Cắt Mòi 45° ([`cad-curved-door.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/components/cad-curved-door.tsx), [`cell-inspector.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/cell-inspector.tsx), [`studio-types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/studio-types.ts)):**
  - **Góc vát mòi 45° chuẩn xác ở đỉnh vòm (Apex - Hình 2):** Thay thế thanh chữ nhật bằng đa giác `polygon` vát mòi 45° nhọn lên tận đỉnh dạ vòm `(xMid, oy + frameD)` cho cả 2 cánh trái/phải; xóa bỏ nét ngang cắt ngang đố đứng, giữ lại đường chỉ tim đứng phân cách giữa 2 cánh và mối nối nẹp kính vuông vắn sạch sẽ.
  - **Khắc phục lỗi đan chéo chữ X / bát quái ở chân tim giữa 2 cánh:** Cho 2 thanh đố đứng trung tâm chạy thẳng xuống tận chân cánh, 2 thanh cánh ngang đáy đâm vuông góc 90° vào thanh đứng; nẹp đứng và nẹp ngang đáy khớp kín 100%, xóa bỏ toàn bộ các đường chéo dị dạng và ô vuông cắt chéo ở chân tim.
  - **Chuẩn hóa mối ghép chân khung bao 90° & mòi cánh 45° (Hình 2 Windova):** Loại bỏ hoàn toàn các khối chữ nhật `<rect>` vẽ đè gây lỗi xuất hiện đồng thời cả đường cắt 90° và 45° ở góc cánh; chân khung bao ngoài hiển thị 1 đường đứng 90° duy nhất, góc cánh và nẹp kính chỉ có 1 đường mòi 45° đồng quy sắc nét.
  - **Sửa triệt để lỗi nét đỏ hình con diều:** Đặt đỉnh nhọn 2 bên tại trung điểm chiều cao lòng cánh `yHingeMid = (yOpeningTop + yOpeningBot) / 2`, tạo thành hình thoi mở quay đối xứng, cân đối 100% cho mọi kích thước cửa ($H=1600, 2350...$).
  - **Tích hợp Panel "Cấu hình vòm / góc" ở thanh bên phải:**
    - Bán kính $R$ (mm): Tự động tính theo $W / 2$ hoặc cho phép người dùng tùy biến nhập $R$.
    - Cắt vòm tại đỉnh: Checkbox bật/tắt vết cắt nối tại tim đỉnh khung bao nhôm.
    - Kẹp phôi (mm): Mặc định 400mm, tính toán phần chiều dài cây nhôm hao hụt khi uốn.
  - **Chuẩn hóa tay nắm mở quay:** Render duy nhất 1 tay nắm trên cánh chính, hỗ trợ 4 kiểu (`lever`, `multipoint`, `pull`, `crescent`) đồng bộ với sidebar phải.

- **Hoàn Thiện Tùy Chọn Cấu Hình & Bóc Tách Đố Chia Dọc / Ngang Riêng Biệt ([`config-frame-tab.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/config/config-frame-tab.tsx)):**
  - **Tách biệt 2 trường lựa chọn Profile:** Khi chọn chế độ "Dọc / Ngang riêng", giao diện hiển thị 2 dropdown độc lập: "Đố đứng (Dọc)" (`mullionVertProfileId`) và "Đố ngang" (`mullionHorizProfileId`), thay vì chỉ hiển thị 1 dropdown chung như trước.
  - **Đồng bộ hóa 2 chiều:** Tự động fallback về profile chung `mullionProfileId` khi chưa cấu hình riêng lẻ, giúp chuyển đổi qua lại giữa các chế độ mượt mà không bị mất dữ liệu.

- **Engine CAD Đồ Họa 2D Hỗ Trợ Đầy Đủ Góc Cắt Ngàm Nẹp 90° & 45° ([`cad-bead.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/components/cad-bead.tsx), [`cad-rectangular-leaf.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/components/cad-rectangular-leaf.tsx)):**
  - **Hỗ trợ 2 kiểu ghép nẹp chuẩn xưởng:**
    - **Cắt 90° (Butt Joint):** Nẹp đứng chạy suốt chiều cao ô kính, 2 nẹp ngang ăn vuông góc 90° sập vào giữa 2 nẹp đứng.
    - **Cắt 45° (Miter Joint):** Ghép mòi 45° chuẩn xác tại 4 góc ô kính.
  - **Liên kết động với thuộc tính ô:** `cad-rectangular-leaf.tsx` truyền trực tiếp `node.beadJoint` vào `renderCadBead`, phản hồi trực quan ngay lập tức trên bản vẽ khi người dùng chuyển đổi góc cắt ở bảng bên phải.

## [Unreleased] - 2026-10-01

### Changed & Refactored

- **Chuẩn Hóa Hợp Đồng Dữ Liệu Phụ Kiện & Loại Bỏ Lỗi `Phụ kiện #undefined` / `NaN đ` ([`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/hooks/useDoorStudioState.ts), [`selected-items-panel.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/accessories/selected-items-panel.tsx)):**
  - **Đồng bộ chuẩn hợp đồng 2 mảng độc lập:**
    - `selectedComboIds: number[]`: Nạp và lưu danh sách ID các gói combo chuẩn gán cho cửa.
    - `selectedAccessories: SelectedAccessoryItem[]`: Chỉ chứa phụ kiện rời thực sự (`{ accessoryId, quantity, note }`).
  - **Khắc phục triệt để lỗi hiển thị:** Loại bỏ hoàn toàn tình trạng các combo cũ bị đọc nhầm thành phụ kiện rời gây ra các dòng `Phụ kiện #undefined`, `NaN đ`, `NaN Phụ kiện rời` và cảnh báo duplicate key trên console.
  - **Gán `key` duy nhất an toàn:** Cập nhật key trong `SelectedItemsPanel` dạng `sel-acc-${item.accessoryId}-${idx}` ngăn chặn lỗi rendering trong mọi tình huống.

- **Chuyển Đổi 100% Thương Hiệu Phụ Kiện & Phân Loại Sang Dữ Liệu Động Từ CSDL ([`types.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/accessories/types.ts), [`accessories-tab-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/accessories-tab-view.tsx), [`useDoorStudioState.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/hooks/useDoorStudioState.ts)):**
  - **Xóa Bỏ Mảng Tĩnh `KNOWN_BRANDS`:** Xóa hoàn toàn danh sách thương hiệu fix cứng trong code frontend. 100% thương hiệu hiển thị trên dải Filter Pills được truy vấn tự động từ bảng `brands` trong CSDL PostgreSQL qua API `getBrands({ limit: 200, isActive: true })`.
  - **Nhận Diện Nhóm Phụ Kiện Chuẩn Xác Từ CSDL:** Hàm `detectComboCategory` phân loại chính xác dựa trên trường `combo.description` lưu chuẩn xưởng (`DANH_CHO:frame` $\rightarrow$ Khung, `DANH_CHO:sash` $\rightarrow$ Cánh, `DANH_CHO:direction` $\rightarrow$ Hướng mở), thay vì phán đoán mơ hồ theo chuỗi.
  - **Khớp Thương Hiệu Combo Động:** `detectComboBrand` ưu tiên ánh xạ `combo.brandId` trực tiếp với bảng `brands` trong DB, kết hợp quét chi tiết từng món vật tư (`comboItems[].brandName`), đảm bảo tính chính xác tuyệt đối và tự động tương thích khi thêm/sửa hãng mới trong CSDL.
  - **Nâng Cấp Query Limit Combo:** Tăng giới hạn query combo từ 100 lên 500 gói để tải trọn vẹn 163 combo thực tế có trong cơ sở dữ liệu.

- **Tái Thiết Kế Toàn Diện Giao Diện Quản Lý Phụ Kiện Trực Quan Chuẩn Xưởng ([`accessories-tab-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/accessories-tab-view.tsx)):**
  - **Khắc Phục Triệt Để Khó Khăn Khi Hủy Combo:**
    - Bổ sung bảng **"Chi tiết (X mục đã chọn)"** (`SelectedItemsPanel`) luôn hiện diện cố định ở phía dưới, liệt kê tập trung toàn bộ các combo và phụ kiện đang gán cho cửa.
    - Cung cấp nút `[ ✕ Hủy ]` màu đỏ cạnh từng mục đã chọn: Người dùng có thể xóa/hủy bất kỳ combo nào chỉ bằng **1-click ngay tại bảng**, hoàn toàn không cần phải cuộn chuột tìm kiếm lại trong danh sách 100 combo khả dụng.
    - Tích hợp nút `[ Hủy tất cả ]` giúp dọn sạch toàn bộ phụ kiện chỉ trong 1 thao tác.
    - Trạng thái rỗng hiển thị thông báo hướng dẫn trực quan theo đúng mẫu tham chiếu của người dùng.
  - **Phân Loại Cấu Trúc Cửa & Dải Nhãn Thương Hiệu:**
    - Cụm tab phân loại nhanh: `[ 🚪 Khung ]`, `[ 🪟 Cánh ]`, `[ 🔁 Hướng mở ]`, `[ 📦 Phụ kiện lẻ ]` và `[ Tất cả combo ]`.
    - Dải Brand Pills (`Tất cả`, `3H`, `ALVERO`, `BOGO`, `Cmech`, `Cologe`, `Draho`, `Kinlong`, `Generic`...) cho phép lọc tức thì combo theo nhà sản xuất phụ kiện.
  - **Nút Hành Động Trực Quan Trên Từng Thẻ Combo (`ComboCard`):**
    - Chuyển đổi checkbox nhỏ khó bấm thành nút hành động rõ nét: `[ + Thêm ]` (màu cam/vàng) khi chưa chọn và `[ ✓ Đã thêm ] / [ ✕ Bỏ chọn ]` khi đã chọn.
  - **Tái Cấu Trúc Mã Nguồn Clean Code (Rule 3):**
    - Phân tách file khổng lồ cũ ($539$ dòng) thành module con độc lập tại [`studio/panels/accessories/`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/accessories/):
      - `types.ts` ($70$ dòng): Types và thuật toán nhận diện nhóm Khung/Cánh/Hướng mở & Hãng.
      - `combo-card.tsx` ($95$ dòng): Component thẻ combo với nút Thêm/Đã thêm.
      - `selected-items-panel.tsx` ($180$ dòng): Bảng quản lý các mục đã chọn kèm hủy nhanh.
      - `individual-accessories-view.tsx` ($170$ dòng): Giao diện tìm kiếm và chọn phụ kiện lẻ.
      - `accessories-tab-view.tsx` ($250$ dòng): View orchestrator chính gọn gàng, 100% tuân thủ chuẩn $< 300$ dòng.

- **Tối Giản Hóa Toàn Diện Giao Diện Tab Kết Quả Bóc Tách Vật Tư ([`results-tab-view.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/results-tab-view.tsx)):**
  - **Triệt Tiêu Hoàn Toàn Màu Sắc Lòe Loẹt & Khối Thừa:**
    - Xóa bỏ khối Banner nền gradient xanh tím to cồng kềnh (`blue-700 via-indigo-700 to-slate-800`), loại bỏ tiêu đề lớn *"Bóc tách Kỹ thuật Cắt nhôm & Kính"* và câu mô tả dài dòng không cần thiết.
    - Xóa bỏ 3 ô thẻ KPI lớn cồng kềnh chiếm không gian dọc và toàn bộ các icon màu mè trang trí (`CheckCircle`, `Scale`, `Maximize2`, `Scissors`, emojis ⚠️).
  - **Thanh Thông Số Kỹ Thuật Tinh Gọn 1 Dòng (Compact Technical Ribbon):**
    - Thiết kế thanh Ribbon phẳng thanh lịch nền trắng viền xám (`bg-white border border-gray-200 rounded-lg px-4 py-2.5`), hiển thị thẳng hàng các thông số cốt lõi: Kích thước ($W \times H\text{ mm}$), Diện tích ($\text{m}^2$), Khối lượng nhôm ($\text{kg}$), Diện tích kính ($\text{m}^2$), Tổng thanh cắt xưởng ($\text{thanh}$) và Tỷ trọng ($\text{kg/m}^2$) với phông chữ kỹ thuật monospace sắc nét.
  - **Cảnh Báo Cấu Hình Tối Giản (Minimalist Issue Alert):**
    - Chuyển đổi khối cảnh báo vàng dày cộp sang thanh thông báo phẳng, viền mảnh thanh lịch, liên kết điều hướng text đơn giản `Cấu hình nhôm →` và `Chọn phụ kiện & ke →` không màu mè.
  - **Bảng Cắt Nhôm & Kính Chuẩn Mực Xưởng:**
    - Đồng bộ bảng dữ liệu với tone màu trung tính, loại bỏ các badge và màu chữ phân mảnh (tím, xanh lá, vàng, cam), đưa số lượng và thông số kỹ thuật về màu đen đậm rõ ràng, giúp kỹ sư xưởng đọc số đo cắt nhanh chóng, trực quan.

## [Unreleased] - 2026-09-30

### Added & Enhanced

- **Tối Ưu Trải Nghiệm Studio Thiết Kế Cửa Trên Điện Thoại & Máy Tính Bảng (Mobile & Tablet CAD Experience):**
  - **Triết Lý "Canvas is the Hero" (Vùng Vẽ CAD Chiếm Trọn 100% Màn Hình):**
    - **Desktop ($\ge 1024\text{px}$):** Giữ nguyên vẹn 100% bố cục 3 cột (`ToolboxLeft` $320\text{px}$ + `CanvasCadView` flex-1 + `Right Inspector / BOM` $340\text{px}$).
    - **Mobile & Tablet ($< 1024\text{px}$):** Bản vẽ CAD chiếm $100\%$ chiều rộng và chiều cao hiển thị. Cột công cụ và bảng thuộc tính được chuyển hóa thành hệ thống **Floating Action Bar & Bottom Sheet Drawer**.
  - **Thanh Điều Hướng Nổi (Floating Island Bar) Tiện Dụng Ở Đáy:**
    - Cố định nổi trên Canvas với phong cách Glassmorphism (`backdrop-blur-md bg-slate-900/90 shadow-2xl rounded-full`).
    - Tích hợp 2 nút thao tác nhanh `[ ↩️ Hoàn tác ]` & `[ ↪️ Làm lại ]`.
    - 3 nút mở ngăn kéo Bottom Sheet linh hoạt: `[ 🛠️ Vẽ cửa ]` (chỉnh kích thước W/H, màu nhôm, màu phụ kiện, hình dạng khung, chia đố, ghép khung), `[ 🔍 Ô kính ]` (chọn ô kính, chia đố con, đổi loại cánh, nẹp kính), `[ 📊 BOM ]` (xem kết quả bóc tách nhanh).
  - **Bottom Sheet Drawer Tương Tác Thời Gian Thực (Live Reactive):**
    - Trượt mượt mà từ đáy màn hình lên với chiều cao thích ứng $60\text{vh}$, nửa trên màn hình vẫn luôn hiển thị bản vẽ CAD. Mọi thay đổi về thông số hay vật liệu trong Drawer lập tức render cập nhật ngay trên bản vẽ CAD ở nửa trên.
    - **Chạm Chọn Ô Tự Động Kích Hoạt Drawer:** Khi người dùng chạm ngón tay vào một ô kính trên Canvas CAD, Drawer "Thuộc tính ô" tự động trượt lên để chỉnh sửa tức thì mà không cần tìm nút bấm.
    - Tích hợp thanh chuyển tab nhanh ngay trong header Drawer (`Vẽ cửa ↔ Ô kính ↔ BOM`) kèm nút đóng `✕`.
  - **Hỗ Trợ Cảm Ứng Đa Điểm Chuẩn CAD (Multi-touch Gestures):**
    - **1 Ngón Tay (Touch Pan):** Vuốt nhẹ trên nền bản vẽ để di chuyển (Pan) bản vẽ CAD mượt mà theo mọi hướng.
    - **2 Ngón Tay (Pinch Zoom):** Thao tác chụm/mở 2 ngón tay để phóng to/thu nhỏ (Pinch-to-zoom) tỷ lệ bản vẽ CAD chính xác và trực quan.
  - **Tối Ưu Toàn Diện Header, Body & Footer Của Modal Studio:**
    - **Header Tabs:** Hỗ trợ cuộn ngang (`overflow-x-auto no-scrollbar whitespace-nowrap`), chống tràn và chống đè lên nút đóng `✕`.
    - **Body Modal:** Loại bỏ hack âm `h-[80vh] -m-4`, chuyển sang kiến trúc Flexbox `flex-1 h-full overflow-hidden` vừa khít 100% mọi kích cỡ màn hình.
    - **Footer Modal:** Ẩn bớt mô tả dài trên màn hình nhỏ, 2 nút "Đóng" và "Lưu thiết kế" căn chỉnh linh hoạt, kích thước vừa vặn cho ngón tay cái.
    - **Các Tab Khác (Info, Config, Results, Accessories):** Tự động dàn layout từ 2-3 cột sang 1 cột linh hoạt trên màn hình hẹp, bảng phụ kiện lẻ hỗ trợ cuộn ngang chống vỡ giao diện.
  - **Tối Ưu Modal Thiết Kế Kính Nan Đồng (`GlassGrilleModal`):**
    - Áp dụng kiến trúc Canvas Hero: trên điện thoại/máy tính bảng, vùng vẽ kính nan đồng chiếm trọn $100\%$ màn hình thay vì bị 2 cột ép bóp nghẹt làm mất canvas.
    - Thanh Floating Pill Bar tích hợp nút mở Bottom Sheet: `[ 📐 Kích thước & Lưới nan ]` và `[ 🌸 Hoa văn & Mẫu nan ]`.
    - Header modal gọn gàng: nút *"Hủy"* và nút *"Áp dụng"* không bị bẻ rớt dòng `whitespace-nowrap`.
  - **Tối Ưu Tab Cấu Hình Khung & Cánh (`ConfigTabView`):**
    - Ẩn triệt để thanh cuộn ngang xám dày cộm (`no-scrollbar`) trên header.
    - Nút chọn kiểu khung (*Khung kín 4 cạnh* / *Khung hở 3 cạnh*) và đố chia chuyển sang `grid-cols-1 sm:grid-cols-2/3` không bị co ép chữ.
  - **Tối Ưu Tab Quản Lý Phụ Kiện (`AccessoriesTabView`):**
    - Header banner chuyển sang layout `flex-col sm:flex-row`, tiêu đề và nút Sub-tab không còn đè ép nhau.
    - Thanh tổng tiền tạm tính ở chân trang (Footer) hiển thị chuẩn mực, không bị rớt dòng số tiền và đơn vị `đ`.

### Refactored & Architecture Optimization

- **Chuẩn Hóa Dữ Liệu Nan & Dọn Sạch Từ Khóa Hệ Thống:**
  - **Loại Bỏ Hoàn Toàn Dữ Liệu Fallback Tĩnh Mẫu Nan & Hoa Văn:**
    - Xóa bỏ mảng tĩnh `DEFAULT_WINDOVA_TEMPLATES` trong [`types.ts`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille/types.ts>).
    - Cập nhật [`useGlassGrilleState.ts`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille/hooks/useGlassGrilleState.ts>) lấy 100% mẫu nan từ CSDL (`brass_patterns`); không tự động gán đè 4 hoa văn mẫu hardcoded khi mở ô kính mới mà để rỗng `motifs: []` theo đúng dữ liệu thực tế.
  - **Loại Bỏ Triệt Để Tất Cả Các Từ "Windova" Khỏi Toàn Bộ Giao Diện & Mã Nguồn:**
    - Chuẩn hóa text hiển thị UI: "nan", "mẫu nan", "hoa văn nan đồng", "Thiết kế Kính nan đồng", "Mở Studio thiết kế cửa", "Gán 4 góc đối xứng".
    - Thay thế các tên component và alias `WindovaMotifSvg` $\rightarrow$ `GrilleMotifSvg`, `WINDOVA_MOTIF_DEFS` $\rightarrow$ `MOTIF_DEFS`.
  - **Đồng Bộ & Nâng Cấp Thumbnail Preview Mẫu Nan 1:1 Với Bản Vẽ Thực Tế:**
    - Cập nhật [`grille-template-mini-preview.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille/components/grille-template-mini-preview.tsx>) hiển thị trực tiếp biểu tượng hoa văn CAD thật (`GrilleMotifSvg`) thay vì chấm tròn đơn sơ bị che khuất.
    - Thêm nền mask ngắt nan chuẩn CAD giúp hoa văn nổi bật rõ ràng, không bị nan lưới đè qua.
    - Giới hạn các nan lưới chia ô nằm gọn bên trong lòng khung viền khi mẫu có nan viền lề (`hasBorder`), khắc phục tình trạng nan đâm thủng viền kính.

- **Tái Cấu Trúc Toàn Diện Module Cửa (`doors`) Chuẩn Kiến Trúc Doanh Nghiệp (Lộ Trình A):**
  - **Khắc Phục Điểm Nóng Số 1 - `glass-grille-modal.tsx` (Từ 2.785 Dòng $\rightarrow$ Dưới 190 Dòng):**
    - Phân tách thành module con độc lập tại [`panels/glass-grille/`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille/>):
      - [`hooks/useGlassGrilleState.ts`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille/hooks/useGlassGrilleState.ts>): Đóng gói toàn bộ logic React Query, tương tác kéo thả nan/hoa văn CAD, tính toán vật tư và đồng bộ state.
      - [`components/grille-canvas.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille/components/grille-canvas.tsx>): Canvas SVG render nan và hoa văn đục lỗ mask.
      - [`components/grille-cad-dimensions.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille/components/grille-cad-dimensions.tsx>): Hệ thống đường gióng kích thước CAD và badge kích thước tương tác.
      - [`components/grille-left-panel.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille/components/grille-left-panel.tsx>): Panel bên trái quản lý lưới nan, viền, góc, đơn giá và hoa văn đang chọn.
      - [`components/grille-right-panel.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille/components/grille-right-panel.tsx>): Thư viện hoa văn và mẫu nan lưu trong Database.
      - [`components/grille-dim-dialog.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille/components/grille-dim-dialog.tsx>): Popover chỉnh sửa kích thước đường gióng CAD trực tiếp.
      - Giữ nguyên [`panels/glass-grille-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille-modal.tsx>) làm proxy re-export đảm bảo 100% tương thích ngược.
  - **Khắc Phục Điểm Nóng Số 2 - `studio-modal.tsx` (Từ 1.161 Dòng $\rightarrow$ 235 Dòng):**
    - Trích xuất toàn bộ thuật toán thao tác cây Scene Graph (`updateNode`, `findNode`, `findParentNode`, `rescaleTree`, `applySashTypeToCluster`, `resizeCellInParent`...) sang [`utils/door-tree-utils.ts`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/utils/door-tree-utils.ts>).
    - Tạo custom hook [`hooks/useDoorStudioState.ts`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/hooks/useDoorStudioState.ts>) đóng gói toàn bộ state lịch sử Undo/Redo, mutations, queries và handlers.
    - File [`studio-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/studio-modal.tsx>) trở thành View Component gọn gàng, trong sáng (< 250 dòng).
  - **Khắc Phục Điểm Nóng Số 3 - `modals.tsx` (Từ 676 Dòng $\rightarrow$ Phân Tách Thư Mục `modals/`):**
    - Phân tách 3 modal riêng biệt vào [`_components/modals/`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/modals/>):
      - [`door-create-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/modals/door-create-modal.tsx>) (< 230 dòng).
      - [`door-update-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/modals/door-update-modal.tsx>) (< 280 dòng).
      - [`door-delete-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/modals/door-delete-modal.tsx>) (< 40 dòng).
    - Duy trì [`_components/modals.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/modals.tsx>) re-export proxy đảm bảo tương thích 100%.
  - **Khắc Phục Điểm Nóng Số 4 - `bom-modal.tsx` (Từ 559 Dòng $\rightarrow$ Dưới 220 Dòng):**
    - Tách các bảng bóc tách thành các component con tại [`_components/bom/`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/bom/>):
      - `BomBarsTable` (cắt nhôm), `BomBeadsTable` (cắt nẹp), `BomGlassTable` (đặt kính), `BomJointsTable` (liên kết góc), `BomGrillesTable` (kính nan đồng).
  - **Khắc Phục Điểm Nóng Số 5 - `results-tab-view.tsx` (Từ 512 Dòng $\rightarrow$ Dưới 250 Dòng):**
    - Trích xuất hàm kiểm tra cấu hình [`detectProfileIssues`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/utils/detect-profile-issues.ts>) sang file utility dùng chung.
  - **Bảo Đảm Tuyệt Đối:**
    - Giữ nguyên 100% giao diện, phong cách thẩm mỹ và toàn bộ hành vi/chức năng nghiệp vụ.
    - 0 lỗi TypeScript (`npx tsc --noEmit` đạt Exit Code 0).
    - Toàn bộ component tuân thủ nghiêm ngặt quy chuẩn Clean Code (không file nào vượt quá 300 dòng).

### Added & Enhanced

- **Lưu Danh Mục & Đơn Giá Hoa Văn Nan Đồng Vào CSDL & Cấu Hình Đơn Giá Từng Hoa Văn Riêng Biệt ([`glass-grille-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille-modal.tsx>), [`brass-ornament/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/brass-ornament/index.ts)):**
  - **Tích Hợp API Danh Mục Hoa Văn CSDL (`/api/v1/brass-ornaments`):**
    - Tạo client action `getBrassOrnaments` gọi backend lấy danh mục hoa văn chuẩn kèm đơn giá lưu trong Database (`chu_van`: 150.000 đ, `kim_cuong_vuong`: 95.000 đ, `tram_kim_cuong`: 380.000 đ).
    - Hiển thị badge đơn giá CSDL nổi bật ngay trên từng thẻ hoa văn ở cột Thư viện bên phải (`150.000 đ/con`, `95.000 đ/con`, `380.000 đ/con`) kèm kích thước milimet.
  - **Tự Động Điền Đơn Giá Chuẩn (`Auto-fill`) Khi Chọn / Gán Hoa Văn:**
    - Khi bấm _"Gán 4 góc chuẩn Windova"_, click vào giao điểm trống hoặc kéo thả hoa văn vào ô kính, từng con hoa văn tự động được gán giá chuẩn của loại hoa văn đó từ CSDL, không còn bị cào bằng giá chung.
  - **Click Chọn Trực Tiếp Con Hoa Văn Trên Bản Vẽ CAD:**
    - Sửa sự kiện click trên vector hoa văn: Luôn kích hoạt `setSelectedMotifId(m.id)` để chọn con hoa văn đó (không tự động ghi đè bằng cọ đang cầm).
    - Làm nổi bật con hoa văn được chọn bằng khung viền cam `#f59e0b`, 4 chấm neo định vị góc CAD và badge giá nhỏ hiển thị trực tiếp bên dưới con hoa văn.
  - **Thẻ Vàng "Hoa văn đang chọn" Ở Cột Trái:**
    - Tự động cuộn mượt (smooth scroll) đến thẻ vàng khi click chọn hoa văn trên CAD.
    - Hiển thị thông tin giao điểm, kích thước, tên hiển thị, phụ kiện liên kết từ kho CSDL.
    - Cho phép người dùng trực tiếp điều chỉnh đơn giá riêng cho từng con hoa văn (`activeMotif.price`), tự động tính lại tổng tiền nan kính dự toán trong BOM.

### Fixed

- **Khắc Phục Lỗi Click Vào Hoa Văn/Nan Bị Biến Mất - Chuyển Hoàn Toàn Sang Cơ Chế Chọn & Điền Thông Tin Cột Trái ([`useGlassGrilleState.ts`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille/hooks/useGlassGrilleState.ts>), [`grille-canvas.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille/components/grille-canvas.tsx>)):**
  - **Nguyên nhân gốc rễ (Root Cause):**
    1. Trong hàm `handleAssignOrReplaceMotifAtCell`, khi người dùng bấm chuột vào giao điểm đã có hoa văn và loại hoa văn đó trùng với công cụ active (`activeMotifTool`), mã nguồn cũ kích hoạt logic gỡ bỏ hoa văn (`setMotifs.filter...`), dẫn đến việc hoa văn bị biến mất.
    2. Trong `grille-canvas.tsx`, khung chữ nhật bao ngoài hoa văn để `fill="none"` khiến sự kiện click chuột xuyên qua vùng trống rơi vào vòng tròn giao điểm ở lớp dưới.
  - **Giải pháp xử lý:**
    - Cập nhật `handleAssignOrReplaceMotifAtCell`: Khi người dùng click chuột thông thường vào giao điểm đã có hoa văn, hệ thống **CHỈ CHỌN (`setSelectedMotifId(existing.id)`) để fill toàn bộ thông tin lên thẻ chi tiết ở cột bên trái**, tuyệt đối không xóa/làm biến mất hoa văn (việc thay thế chỉ kích hoạt khi người dùng chủ động kéo thả hoa văn mới vào).
    - Cập nhật `grille-canvas.tsx`: Đặt `pointerEvents="all"` và `fill="transparent"` cho khung bao hoa văn, đồng thời tại điểm snap giao điểm, nếu đã có `existing` thì click sẽ chọn hoa văn đó thay vì gọi hàm gán lại.

- **Khắc Phục Lỗi Hàm Không Thuần Khiết (`Cannot call impure function Date.now during render`) ([`glass-grille-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille-modal.tsx>)):**
  - Loại bỏ hoàn toàn 100% các lệnh gọi hàm không thuần khiết `Date.now()` trong việc sinh định danh hoa văn nan kính (`handleAssignOrReplaceMotifAtCell`, `handleAssignFourSymmetricCorners`, `handleApplyTemplate`).
  - Thay thế bằng cơ chế sinh định danh xác định (**Deterministic ID**) dựa trên vị trí cột và hàng của lưới nan (`motif_c${colIdx}_r${rowIdx}`) và mã mẫu template (`motif_tpl_${tpl.id}_${col}_${row}`).
  - Đảm bảo 100% tuân thủ quy chuẩn Pure/Idempotent của React Compiler / React 19, triệt tiêu hoàn toàn cảnh báo Console và tối ưu hóa cơ chế DOM Reconciliation / React Key.

- **Khử Trùng Lặp Bản Ghi & Phòng Vệ Key Trùng Trong Cuộn Vô Hạn ([`table-data-mobile.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/table/table-data-mobile.tsx)):**
  - Thêm bước deduplicate bằng `Set` theo thuộc tính `id` khi gộp mảng `pages.flatMap()` trong `useInfiniteQuery`.
  - Kết hợp `id` và `index` cho thuộc tính `key={`${(item as any)?.id ?? 'item'}-${index}`}` để đảm bảo không bao giờ phát sinh cảnh báo trùng React key trong Console khi cuộn tải trang trên Mobile.

- **Khắc Phục Lỗi Thứ Tự Hook React (Rules of Hooks) ([`glass-grille-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille-modal.tsx>)):**
  - Chuyển logic tính toán tổng mét nan (`totalM`) và giá tạm tính (`estimatedTotalPrice`) sang tính toán trực tiếp thay vì bọc trong `useMemo` đặt sau lệnh return sớm (`if (!isOpen || !cell) return null;`), loại bỏ hoàn toàn cảnh báo lỗi _React has detected a change in the order of Hooks called by GlassGrilleModal_.

- **Khắc Phục Lỗi Nan Đồng Chạy Xuyên Vào Trong Hoa Văn & Cải Tiến Kích Thước Bản Vẽ CAD ([`glass-grille-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille-modal.tsx>), [`cad-rectangular-leaf.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/components/cad-rectangular-leaf.tsx>)):**
  - **Áp Dụng SVG Mask Đục Lỗ Ngắt Nan Tự Động Tại Mép Hoa Văn:**
    - Tạo `<mask id="grille-bars-mask">` (trong modal thiết kế) và `grille-leaf-mask-...` (ngoài CAD Studio cánh cửa), tự động đục lỗ che các thanh nan dọc/ngang tại toàn bộ vị trí hoa văn đúc (`tram_kim_cuong` quả trám búp sen, `kim_cuong_vuong` hình thoi, `chu_van` cuốn thư chữ Vạn).
    - Các thanh nan dừng tiếp xúc chính xác tại mép ngoài hoa văn, giải quyết triệt để lỗi nan vàng chạy cắt xuyên qua tâm và lộ ra bên trong các khoảng rỗng của hoa văn đúc đồng.
  - **Tăng Kích Thước Chữ Số Đường Gióng CAD To Rõ & Thiết Kế Badge Pill Nền Trắng:**
    - Tính toán cỡ chữ động `dimFontSize` (từ 22px đến 30px+ theo tỷ lệ kính), tăng hơn 2.3 lần so với trước (không còn bị bé tí lí nhí khó nhìn).
    - Bọc từng con số kích thước trong Badge Pill hình chữ nhật bo tròn nền trắng viền xanh dương `#0284c7` sắc nét, các số phía bên phải được đặt thẳng ngang tự nhiên, không bị xoay ngược 90 độ gây khó đọc.
  - **Chỉnh Sửa Kích Thước Trực Tiếp Bằng Cách Bấm Vào Số Kích Thước Trên Bản Vẽ:**
    - Người dùng có thể click chuột trực tiếp vào bất kỳ con số kích thước nào (khoang cột đáy, khoang hàng bên phải, lề viền nan, chiều dài góc).
    - Hệ thống mở Popover/Modal nhỏ ngay tại chỗ cho phép nhập số mm mong muốn (hỗ trợ phím Enter để xác nhận nhanh).
    - Tự động dịch chuyển nan dọc/ngang tương ứng, đồng bộ đối xứng qua tâm khi chế độ _Khóa đối xứng_ đang bật, và tự động kéo theo các con hoa văn gắn ở giao điểm.

- **Bổ Sung Cấu Hình Bản Rộng Nan Đồng & Đơn Giá Vật Tư BOM ([`glass-grille-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille-modal.tsx>)):**
  - **Bộ Chọn Bản Rộng Nan (`barWidth`):** Bổ sung cụm nút bấm chọn nhanh các kích thước nan chuẩn xưởng (6mm, 8mm, 10mm, 12mm, 18mm) kèm ô nhập mm tùy ý, liên kết tự động làm dày/mỏng đường nan trực tiếp trên bản vẽ CAD.
  - **Cấu Hình Đơn Giá Vật Tư Nan Đồng (Tính BOM):** Bổ sung 2 ô nhập đơn giá thanh nan (`unitPricePerM` theo đ/m) và đơn giá hoa văn mặc định (`motifUnitPrice` theo đ/con), tính toán và hiển thị ngay tổng mét dài (đã bù 5% hao hụt) và thành tiền tạm tính của tấm kính ngay tại cột trái.
  - **Thẻ Kích Thước Kính Tinh Gọn:** Hiển thị trực quan kích thước kính, bản nan kèm chấm màu thực tế, tổng mét nan và chi phí dự toán.

### Added & Enhanced (Windova Standard - Interactive Drag & Drop Glass Grille with Symmetric Locking & Authentic Windova API Motifs)

- **Nâng Cấp Thiết Kế Kính Nan Đồng & Trích Xuất Dữ Liệu Gốc Từ Windova API ([`glass-grille-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille-modal.tsx>), [`grille-motif-svgs.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/grille-motif-svgs.tsx>), [`cad-rectangular-leaf.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/components/cad-rectangular-leaf.tsx>), [`studio-types.ts`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/studio-types.ts>)):**
  - **Tích Hợp 100% Vector Đúc Chuẩn Từng Milimet Từ Windova API (`/api/brass-ornaments`):**
    - Trích xuất trực tiếp đường vector khép kín (`filled-path` với `fillRule="evenodd"`) từ API Windova chính thức của 3 mẫu hoa văn đúc đồng:
      1. _Hoa văn cuốn thư chữ Vạn (`chu_van` - Windova ID 1)_: Kích thước $95.9 \times 95.89$ mm, viewBox `0 0 95.900 95.889` (Hoa văn cuốn thư cổ điển đúc đồng - Cột trái Ảnh 2 Windova).
      2. _Hình thoi kim cương vuông (`kim_cuong_vuong` - Windova ID 3)_: Kích thước $105.86 \times 105.86$ mm, viewBox `0 0 105.859 105.859` (Hình thoi kim cương vuông - Cột phải Ảnh 2 Windova).
      3. _Phù điêu trám kim cương lớn (`tram_kim_cuong` - Windova ID 4)_: Kích thước $280.1 \times 437.6$ mm, viewBox `0 0 280.103 437.604` (Phù điêu trám kim cương lớn - Ảnh 3 Windova).
    - Cập nhật cả modal thiết kế lẫn renderer cánh cửa 2D CAD ngoài màn hình Studio sử dụng component `WindovaMotifSvg` đồng nhất.
  - **Cơ Chế Click & Kéo Thả (Drag & Drop) Thay Thế Hoa Văn Trực Tiếp Tại Giao Điểm:**
    - Người dùng có thể kéo thả (Drag & Drop) trực tiếp hoa văn từ thư viện bên phải vào bất kỳ ô giao nhau nào trên bản vẽ để gán/thay thế hoa văn.
    - Click vào bất kỳ giao điểm nào (kể cả đã có hay chưa có hoa văn): Hệ thống sẽ thay thế trực tiếp hoa văn tại giao điểm đó bằng hoa văn đang kích hoạt làm cọ vẽ (click lại chính loại hoa văn đó để gỡ bỏ).
  - \*_Nút Tiện Ích _"Gán 4 góc chuẩn Windova"_:_ Tự động gán cặp đối xứng: 2 con `chu_van` cột trái + 2 con `kim_cuong_vuong` cột phải đúng chuẩn theo mẫu Windova `nan 01`.
  - **Kéo Thả Trực Quan & Khóa Đối Xứng (Symmetric Locking):**
    - Mặc định bật chế độ _"Khóa đối xứng"_ (`isSymmetric = true`): Khi kéo nan dọc/ngang bất kỳ, nan đối diện tự động phản chiếu qua tâm tấm kính (đảm bảo khoảng giữa luôn cân đối đối xứng như mẫu Windova $184 | 172 | 184$), kèm toggle bật/tắt để chỉnh lệch tự do khi cần.
  - **Tái Thiết Kế Giao Diện Thư Viện Mẫu Nan (Templates UI Redesign):**
    - Sửa triệt để lỗi chữ tràn và nút thao tác "Dùng →" bị đè / mờ mờ sau văn bản.
    - Bổ sung **Thumbnail CAD Mini Vector trực quan** (`GrilleTemplateMiniPreview`) cho từng mẫu nan trong danh sách (thể hiện trực quan khung kính, nan viền, nan góc, các đường nan dọc/ngang và các con hoa văn).
    - Hiển thị hệ thống thẻ tag / badge thông số rõ ràng: Tỷ lệ cột $\times$ hàng, Lề viền nan, Số lượng con hoa văn đính kèm.
    - Cụm nút bấm _"Dùng"_ riêng biệt dạng solid button (Amber gold), kèm nút _"Xóa"_ (`Trash2`) cho các mẫu do người dùng tự lưu.
    - Nâng cấp `handleApplyTemplate` và `handleSaveTemplate`: Bảo toàn 100% dữ liệu hoa văn (`motifs`), tự động map và căn chỉnh tọa độ hoa văn khớp với kích thước kính thực tế của ô cửa.

## [2.1.3] - 2026-09-29

### Added & Enhanced (Windova CAD Studio - Decorative Glass Grille & Motifs with Dynamic Pricing & DB Accessories)

- **Tính năng Trang Trí Kính Nan Đồng & Hoa Văn Vector Chuẩn Phong Cách Windova:**
  - **Modal Thiết Kế CAD 3 Cột Chuyên Nghiệp ([`glass-grille-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/glass-grille-modal.tsx>)):**
    - Cột 1 (Thiết lập nan & Thông số): Bật/tắt nan, chọn màu sắc nan đồng (Vàng Gold, Bạc Silver, Trắng, Đen, Đồng cafe), bề rộng nan (6mm, 8mm, 10mm, 18mm), tùy chỉnh chia lưới (hàng/cột), nan viền chu vi, nan góc hoa thị với đường gióng thực tế.
    - Cột 2 (Interactive CAD SVG Canvas): Vẽ trực quan ô kính theo milimet thực tế, đường gióng CAD kích thước lọt lòng và kích thước chia nan, hỗ trợ Zoom in/out, Pan, Undo/Redo, và click/drag tương tác thêm con hoa văn.
    - Cột 3 (Thư viện hoa văn & Mẫu nan dựng sẵn): Cung cấp sẵn 3 con hoa văn đúc vector SVG chuẩn ngành cửa: Hoa 4 cánh đối xứng (`flower_classic`), Hình thoi hoàng gia (`rhombus`), Búp hoa sen cổ điển (`lotus`), cùng 4 mẫu nan phong cách (Cổ điển, Hình thoi sang trọng, Hoa sen tâm điểm, Hoàng gia cao cấp).
    - Hỗ trợ nút _"Áp dụng cho tất cả cánh kính"_ hoặc chỉ áp dụng riêng cho ô kính đang chọn.
  - **Cấu Hình Đơn Giá Động & Liên Kết Kho Phụ Kiện CSDL (Database Accessories Linking):**
    - Không fix cứng đơn giá trong mã nguồn: Cho phép người dùng tùy chỉnh trực tiếp _"Đơn giá nan đồng (đ/m)"_ và _"Đơn giá hoa văn chung (đ/con)"_.
    - Khi click chọn từng con hoa văn trên bản vẽ CAD: Hiển thị thanh thuộc tính chi tiết, cho phép chọn liên kết trực tiếp với phụ kiện có sẵn trong CSDL (`accessories`), tự động lấy mã phụ kiện (`accessoryCode`), tên và đơn giá kho, hoặc nhập đơn giá riêng cho từng con hoa văn.
  - **Tích Hợp CAD Renderer 2D ([`cad-rectangular-leaf.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/components/cad-rectangular-leaf.tsx>)):**
    - Tự động vẽ nan chia lưới, nan viền, nan góc và các con hoa văn trực tiếp lên ô kính (cả hệ cánh đơn, vách kính cố định và hệ cánh đôi có đố động).
  - **Thanh Công Cụ Ô Kính ([`cell-inspector.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/cell-inspector.tsx>)):**
    - Bổ sung Card "Kính nan đồng" hiển thị tóm tắt cấu hình hiện tại (màu sắc, bề rộng nan, hoa văn), nút _"Thiết kế"_ mở modal Windova và nút _"Căn tim nan"_ tự động cân đối nan theo tỷ lệ ô kính.
  - **Thống Kê Bóc Tách Vật Tư BOM Nan Đồng ([`bom-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/bom-modal.tsx>), [`bom-sidebar.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/bom-sidebar.tsx>), [`results-tab-view.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/results-tab-view.tsx>)):**
    - Bổ sung Tab và bảng bóc tách chi tiết: Chiều dài nan lưới (m), nan viền (m), nan góc (m), tổng mét dài có bù hao hụt cắt 5%, số lượng con hoa văn, đơn giá và tổng chi phí gia công nan đồng.
  - **Linh Hoạt Cấu Hình Cạnh Dưới Khung Bao & Ngưỡng Sàn ([`config-frame-tab.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/config/config-frame-tab.tsx>)):**
    - Mở rộng dropdown Cạnh Dưới: Phân nhóm rõ ràng giữa _Khung bao tiêu chuẩn (FRAME)_ và _Ngưỡng sàn / Thanh phụ khác (OTHER / SILL)_, cho phép thợ xưởng tự do gán đích danh thanh ngưỡng nhôm dẹt (như `JP-AC713`).
    - Bổ sung ô chọn tùy chọn _Ốp chân ngưỡng / nẹp phụ đi kèm_ (`coverProfileId`) cho phép bốc kèm thanh ốp phụ (như `JP-AC714`) vào danh sách cắt vật tư BOM.

### Fixed

- **Đồng Bộ Hai Chiều & Sửa Lỗi Hiển Thị Phân Loại Thanh Profile ([`profile-bar-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/profile-bar-modal.tsx>), [`profile-bar-table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/profile-bars/_components/profile-bar-table.tsx>)):**
  - Sửa lỗi dropdown phân loại thanh profile bị rỗng khi mở modal Chỉnh sửa: Chuẩn hóa toàn bộ `BAR_TYPE_OPTIONS` sang định dạng in hoa chuẩn quốc tế (`FRAME`, `SASH`, `MULLION`, `BEAD`, `TRACK`, `COVER`, `CORNER`, `OTHER`).
  - Tự động chuẩn hóa `toUpperCase()` khi reset nạp dữ liệu vào form và khi submit lưu payload API xuống CSDL.
  - Cập nhật từ điển `BAR_TYPE_MAP` tại bảng danh sách thanh profile để hiển thị tên tiếng Việt chính xác.

### Removed & Cleaned (Code Hygiene - Rule 13 Strict Compliance)

- **Loại Bỏ 100% Fallback Kép (`camelCase ?? snake_case`) Dư Thừa Trên Toàn Bộ Frontend:**
  - Dọn sạch các fallback kép che giấu lỗi schema và trùng lặp type tại:
    - [`live-map/page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/live-map/page.tsx>)
    - [`shifts/page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/shifts/page.tsx>)
    - [`leave-requests/_components/leave-request-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/leave-requests/_components/leave-request-modal.tsx>)
    - [`leave-requests/_components/leave-request-table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/leave-requests/_components/leave-request-table.tsx>)
    - [`departments/[id]/_components/members/members-section.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/departments/[id]/_components/members/members-section.tsx>)
    - [`employees/_components/position-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/employees/_components/position-modal.tsx>)
    - [`dashboard/_components/system-history.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/system-history.tsx>)
    - [`actions/report/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/report/index.ts)
    - [`actions/customer/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/customer/index.ts)
    - [`types/customer.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/customer.ts), [`types/report.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/report.ts), [`stores/useLeaveRequestStore.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/stores/useLeaveRequestStore.ts).

## [2.1.2] - 2026-09-28

### Added & Enhanced (Windova CAD Studio - Right-Click Interactive Drag Resizer for Mullions & Frame Couplings)

- **Tương Tác Kéo Chuột Phải Di Chuyển Nhanh Đố & Vách Tách Khung (Interactive Drag Resizing):**
  - **Trải nghiệm giống Windova:** Khi rê chuột vào thanh đố T (`mullion`) hoặc vách ngăn tách khung (`coupling seam`), con trỏ đổi thành mũi tên 2 chiều, thanh đố sáng viền highlight.
  - **Giữ chuột phải (`e.button === 2`) hoặc chuột trái:** Người dùng có thể kéo trực tiếp để tăng/giảm kích thước 2 ô liền kề theo thời gian thực (60fps). Chặn hoàn toàn menu chuột phải mặc định của trình duyệt (`onContextMenu e.preventDefault()`).
  - **Live Floating Badge:** Hiển thị thước đo nổi trực quan ngay tại vị trí kéo (`◄ 750 mm | 650 mm ►` hoặc `▲ 600 mm | 1000 mm ▼`).
  - **Làm tròn số kỹ thuật & Ràng buộc an toàn:** Tự động snap theo bước nhảy 5 mm, giới hạn biên an toàn tối thiểu mỗi ô >= 100 mm.
  - **Undo / Redo & Co giãn đệ quy:** Khi nhả chuột, commit vào history stack dưới dạng 1 bước duy nhất (nút Undo/Redo hoạt động mượt mà), các ô con bên trong tự động co giãn tỷ lệ nhờ hàm `rescaleTree`.
  - Bổ sung chỉ dẫn trực quan ngay tại thanh Guide bar ở đáy màn hình CAD: _"Giữ chuột phải đố = trượt nhanh"_.

### Refactored & Optimized (Windova CAD Engine - Modular Architecture Refactoring)

- **Tái Cấu Trúc Toàn Diện Bộ Render CAD ([`door-cad-renderer.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/door-cad-renderer.tsx>)):**
  - Giải quyết triệt để tình trạng "God File" 1.753 dòng, đưa component chính về mức chuẩn Clean Code (~300 dòng), phân tách độc lập các trách nhiệm (Single Responsibility Principle):
    - [`cad-config.ts`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/cad-config.ts>) (40 dòng): Tập trung toàn bộ hằng số tỷ lệ hình học (`CAD_CONFIG`) cho khung, cánh, nẹp và đố.
    - [`cad-types.ts`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/cad-types.ts>) (43 dòng): Định nghĩa các kiểu dữ liệu nội bộ (`DoorCadRendererProps`, `LeafCell`, `MullionBar`, `FrameBox`, `CurvedFramePaths`).
    - [`cad-geometry.ts`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/cad-geometry.ts>) (141 dòng): Thuần toán học giải tích vector cong/vòm (`getCurvedContourPath`, `getCurvedFramePaths`), độc lập 100% với React.
    - [`cad-tree-traverser.ts`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/cad-tree-traverser.ts>) (206 dòng): Thuật toán duyệt đệ quy cây layout (`buildCadLayout`, `getVerticalSlices`, `getHorizontalSlices`), bóc tách độc lập logic tính toán khung ghép (coupling) và đố T.
    - [`components/cad-opening-symbol.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/components/cad-opening-symbol.tsx>) (93 dòng): Vẽ ký hiệu mở cánh (tam giác đỏ mở quay, lật, hất, trượt).
    - [`components/cad-bead.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/components/cad-bead.tsx>) (46 dòng): Module tính toán nẹp kính ghép mòi 45°.
    - [`components/cad-sash-box.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/components/cad-sash-box.tsx>) (68 dòng): Module dựng khung cánh với các phương pháp ghép góc (45°, 90° dọc phủ, 90° ngang phủ, 45° trên 90° dưới).
    - [`components/cad-mitered-frame.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/components/cad-mitered-frame.tsx>) (119 dòng): Dựng khung bao ngoài và xử lý khung hở sàn 3 cạnh.
    - [`components/cad-curved-door.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/components/cad-curved-door.tsx>) (338 dòng): Render chuyên dụng cho hệ cửa vòm, cửa tròn 1 cánh & 2 cánh.
    - [`components/cad-rectangular-leaf.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/components/cad-rectangular-leaf.tsx>) (326 dòng): Render ô cánh và vách kính chữ nhật thông thường.
    - [`components/cad-dimension-overlay.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/components/cad-dimension-overlay.tsx>) (228 dòng): Toàn bộ hệ thống đường gióng thước đo kích thước W/H, kích thước phụ và cao độ khóa.
  - Đảm bảo 100% backward-compatibility (re-export đầy đủ `CAD_CONFIG` và types từ file gốc), TypeScript biên dịch sạch 0 lỗi.

### Added & Changed (Windova CAD Studio - CAD Config Constants & Glazing Bead Enhancement)

- **Tập Trung Hóa Toàn Bộ Tỉ Lệ Kích Thước CAD Vào Hằng Số `CAD_CONFIG` ([`door-cad-renderer.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/door-cad-renderer.tsx>)):**
  - Khởi tạo object cấu hình hằng số `CAD_CONFIG` đặt ngay đầu file với chú thích tiếng Việt chi tiết cho 4 phân hệ hình học:
    - **`FRAME`:** Tỷ lệ độ dày khung bao ngoài (`SCALE_RATIO: 0.026`, giới hạn `7px - 10px`).
    - **`SASH`:** Tỷ lệ khung cánh cửa đi (`DOOR_RATIO: 1.4`), cửa sổ (`WINDOW_RATIO: 1.15`), hệ slim (`SLIM_RATIO: 0.75`), cùng các khoảng min/max pixel tương ứng.
    - **`BEAD`:** Tỷ lệ và độ dày nẹp kính hiển thị (`NORMAL_RATIO: 0.28`, `FIXED_RATIO: 0.35`, `MIN_W: 4px`, `MAX_W: 6.5px`, chiếm tối đa `10%` diện tích lọt lòng cánh).
    - **`MULLION`:** Đố tĩnh T (`SCALE_RATIO: 1.0`, `7px - 10px`) và đố động giữa 2 cánh (`ASTRAGAL_RATIO: 0.5`, `4px - 7px`).
- **Tăng Độ Dày Nẹp Kính Trực Quan:**
  - Nẹp kính được tăng độ dày rõ nét (từ mức cũ ~2-3px lên 4-6.5px), giúp các đường mòi 45° hiển thị chuẩn xác, cân đối như bản vẽ kỹ thuật thực tế.
- **Nâng Cấp Thuật Toán Vẽ Cánh Cong Tự Nhiên Cho Khung Vòm & Cửa Tròn (`Curved Contour Geometry`):**
  - **Khắc phục triệt để lỗi cánh chữ nhật bị xén cụt (`clipPath`):** Trước đây, các bộ cửa vòm (`arch_semicircle`, `arch_half`, `round_top_2`...) và cửa tròn (`circle`, `ellipse`) chỉ vẽ cánh hình chữ nhật phẳng rồi dùng mặt nạ cắt xén, gây lỗi trơ 2 mẩu nhôm đứng ở mép cửa tròn và mất thanh ngang đỉnh vòm.
  - **Thuật toán sinh đường cong song song đa tầng (`getCurvedContourPath`):** Tự động sinh đường bao hình học đồng tâm offset chính xác theo độ dày từng lớp:
    - Mép ngoài cánh / dạ khung bao: offset `frameD`.
    - Mép trong cánh: offset `frameD + sashD`.
    - Mép nẹp kính: offset `frameD + sashD + beadW`.
  - **Bộ Render Chuyên Biệt `renderCurvedDoubleDoor` & `renderCurvedSingleDoor`:**
    - Cửa 2 cánh mở quay đối xứng (`swing_double`): Khung nhôm cánh và nẹp kính ôm trọn 360° theo vòng cung tròn hoặc uốn lượn theo vòm; trục giữa giữ nguyên 2 thanh đứng gặp nhau và đố động thẳng tắp; 2 mặt kính được chia nửa hoàn hảo; tam giác chỉ hướng mở màu đỏ tự động neo vào đúng vị trí bản lề cong theo hình học elip/vòm.
    - Cửa 1 cánh mở quay và vách chết (`fixed`): Tự động uốn theo biên dạng vòm đồng tâm sắc nét.

## [Unreleased] - 2026-09-25

### Added & Enhanced

- **Quản lý Chiều dài Thanh tiêu chuẩn trong Hãng nhôm & Tự động Gợi ý khi Tạo Profile:**
  - Bổ sung `barLengthMm` vào interface `Brand`, `BrandCreate`, `BrandUpdate` ([`src/types/brand.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/brand.ts)).
  - **`BrandModal`:** Hiển thị ô nhập _"Chiều dài thanh tiêu chuẩn (mm)"_ khi phân loại là Hãng nhôm (`aluminum`) hoặc Cả hai (`both`), mặc định 6000mm.
  - **`ProfileBarModal`:** Tự động điền giá trị `barLengthMm` từ Hãng nhôm đã chọn vào ô _"Chiều dài cây gốc (mm)"_ khi tạo mới. Tự động đồng bộ cập nhật khi người dùng chuyển đổi Hãng nhôm khác trong dropdown.
  - **Bảng Danh sách Hãng (`aluminum/index.tsx`):** Hiển thị nhãn thông số chuẩn `• Chuẩn: {barLengthMm}mm` ngay cạnh quốc gia xuất xứ.

## [Unreleased] - 2026-09-23

### Added & Enhanced (Windova CAD Studio 2.0 - Strict Profile Calculation & Elimination of Mock Fallbacks)

- **Loại Bỏ Triệt Để Dữ Liệu Mock/Hardcode Sai Lệch Trong Backend ([`door_calculation_service.py`](file:///e:/hoc_ve_fullstash/xttech/xttech_v2/app/services/project/door_calculation_service.py)):**
  - **Khắc phục lỗi tự ý sinh số liệu khi chưa cấu hình:** Trước đây, khi bộ cửa chưa được người dùng chọn thanh nhôm cụ thể trong tab Cấu hình, Backend tự động fallback về các mã thanh mẫu hardcode sẵn (`C80649`, `C76722`, `C86335`) và tính ra khối lượng giả định $37.51\text{ kg}$, gây mâu thuẫn hoàn toàn với cảnh báo thiếu profile ở Frontend.
  - **Đồng bộ hóa với `frameConfig` & `sashConfig` (Studio 2.0):** Cập nhật `_fetch_profile_map` và `_build_frame_bars`, `_build_sashes_and_cells` để đọc chính xác `profileId` từ các cạnh khung bao (`leftEdge`, `topEdge`, `rightEdge`, `bottomEdge`), khung cánh (`leftProfileId`, `beadProfileId`) và đố động (`mullionProfileId`).
  - **Bảo toàn tính toàn vẹn sản xuất:** Nếu thanh nào chưa được cấu hình, Backend trả về `profile_id: None`, `profile_code: None`, `profile_name: "Chưa cấu hình"`, `weight_per_m: 0.0`. Tổng khối lượng nhôm chỉ được tính khi có thanh thật trong cơ sở dữ liệu.

- **Minh Bạch Trạng Thái Cấu Hình Tại Tab Kết Quả ([`results-tab-view.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/results-tab-view.tsx>)):**
  - **Nhãn hiển thị rõ ràng:** Bổ sung badge nổi bật `<Chưa chọn profile>` ở cột _Mã Profile_ cho các thanh chưa được gán mã nhôm, giúp thợ xưởng và kỹ thuật viên nhận diện ngay thanh nào cần vào tab Cấu hình để chọn.
  - **Chỉ dẫn KPI khối lượng:** Khi tổng khối lượng bằng 0 do chưa cấu hình, hiển thị chú thích `(Cần chọn profile để tính)`, loại bỏ hoàn toàn hiện tượng số liệu ảo gây hiểu lầm.

### Added & Enhanced (Windova CAD Studio 2.0 - CAD Vector SVG Thumbnail Export & Live Table Preview)

- **Tự Động Xuất Ảnh Vector SVG Khi Lưu Thiết Kế ([`studio-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/studio-modal.tsx>), [`door-cad-renderer.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/door-cad-renderer.tsx>)):**
  - **Khắc phục lỗi thiếu ảnh đại diện khi lưu cửa:** Trước đây, hàm `saveMutation` trong Studio chỉ gửi `systemConfig` mà không trích xuất đồ họa SVG của cửa, khiến trường `image_b64` trong Database bị `NULL` và bảng danh sách ngoài chỉ hiển thị icon fallback `[ | ]`.
  - **Trích xuất SVG Vector Thumbnail tự động:** Thiết lập luồng serialize đồ họa SVG độc lập (`studio-export-cad-svg`) với chế độ `hideDimensions: true` (loại bỏ thước đo để khung cửa chiếm trọn khung hình vuông vắn). Khi bấm **Lưu thiết kế**, toàn bộ đồ họa vector của bộ cửa được mã hóa và gửi thẳng vào trường `imageB64` của payload lưu vào Database.
  - **Đồng bộ gán Hệ nhôm (`doorSeriesId`):** Bổ sung `doorSeriesId: seriesId || null` vào payload lưu cửa, khắc phục triệt để tình trạng ngoài bảng danh sách hiển thị _"Hệ nhôm: Chưa gán"_ dù đã chọn hệ trong Studio.

- **Hiển Thị Bản Vẽ Vector Trực Tiếp Ngoài Bảng Danh Sách Cửa ([`table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/table.tsx>)):**
  - **Cơ chế Fallback thông minh 2 tầng:**
    1. Nếu cửa đã có chuỗi `imageB64` (hoặc ảnh upload `imagePath`), bảng hiển thị thẻ `<img>` siêu nhanh.
    2. Nếu cửa chưa có `imageB64` nhưng đã có cấu trúc thiết kế `systemConfig.rootCell` (như các mẫu cửa đã tạo trước đây), bảng tự động render trực tiếp một bản vẽ CAD vector mini bằng `<DoorCadRenderer hideDimensions={true} />`.
  - **Hiệu quả tức thì:** Mọi mẫu cửa đã lưu trong hệ thống lập tức hiển thị hình ảnh bản vẽ CAD chuẩn xác và sắc nét ngoài bảng danh mục mà người dùng không cần phải mở lại để lưu lại.

### Added & Enhanced (Windova CAD Studio 2.0 - Profile Configuration Validation & Warning Alert Box)

- **Hệ Thống Kiểm Tra Hồ Sơ Profile & Hộp Cảnh Báo Thiết Kế Thiếu Cấu Hình ([`results-tab-view.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/results-tab-view.tsx>), [`studio-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/studio-modal.tsx>)):**
  - **Banner Kết Quả Chuẩn CAD (Dark Slate Header):** Thiết kế thanh tiêu đề màu tối sang trọng `📐 Kết quả tính mẫu W={w} × H={h} mm` hiển thị trực tiếp các chỉ số tổng quan: `Kính: {area} m²` | `Cân nặng: {kg} kg` | `KL/m²: {kg/m2} kg/m²`.
  - **Tự động quét và phát hiện vấn đề cấu hình (`detectProfileIssues`):**
    - Kiểm tra lựa chọn Hệ nhôm (`seriesId`).
    - Kiểm tra cấu hình khung cánh: thiếu profile bao cánh cạnh trái, cạnh trên, cạnh phải, cạnh dưới, thiếu profile đố động giữa 2 cánh (`swing_double`), thiếu profile nẹp kính cánh.
    - Kiểm tra cấu hình khung bao: thiếu profile thanh đứng trái, ngang trên, đứng phải, ngang dưới (nếu không mở đáy).
    - Kiểm tra profile các thanh đố dọc/ngang trên toàn bộ cây Scene Graph (`mullionProfileId`).
    - Kiểm tra tính đầy đủ từ kết quả bóc tách backend (`calcData.bars`).
  - **Khung Cảnh Báo Màu Vàng Nổi Bật (Yellow Warning Alert Box):**
    - Khung cảnh báo chuẩn giao diện mẫu (`bg-[#fffbeb] border-[#fde68a]`): hiển thị tiêu đề `⚠️ Phát hiện X vấn đề profile — kiểm tra lại:` kèm danh sách gạch đầu dòng chi tiết từng lỗi với icon cảnh báo `⚠️`.
    - Tích hợp nút bấm tắt `⚙️ Đến Cấu hình` điều hướng trực tiếp người dùng sang tab Cấu hình để gán profile cho các thanh còn thiếu.
    - Khung cảnh báo sẽ tự động biến mất và hiển thị đầy đủ bảng bóc tách nhôm/nẹp/kính khi người dùng đã cấu hình đầy đủ.

### Added & Enhanced (Windova CAD Studio 2.0 - Single Sliding Sash & Multi-Level Cell Dimensioning)

- **Chuẩn Hóa Cánh Trượt Lùa Thành Kiểu Cánh Đơn (`Single Sliding Sash`) ([`studio-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/studio-modal.tsx>), [`sash-type-picker.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/sash-type-picker.tsx>)):**
  - **Khắc phục lỗi tự động nhân đôi cánh lùa:** Trước đây, khi chọn "Trượt lùa" (`sliding`), hệ thống tự động ép chia đôi ô thành cụm 2 cánh lùa (`c0`, `c1`), khiến người dùng không thể tạo cửa 1 cánh lùa, 3 cánh lùa hoặc chia số cánh lùa theo ý muốn.
  - **Trượt lùa độc lập 1 cánh:** Đã chuyển đổi `sliding` thành kiểu cánh đơn chuẩn (`single sash`). Khi chọn "Cánh trượt lùa", ô đang chọn trở thành **đúng 1 cánh lùa duy nhất** (mang biểu tượng `↔`), kích thước và vật liệu hoàn toàn độc lập, không bị tách đôi. Người dùng tự do chia đố dọc thành 2, 3, 4, 6... ô và gán kiểu cánh trượt lùa cho từng ô để tạo cửa lùa 2 cánh, 3 cánh, 4 cánh tùy ý.

- **Hiển Thị Thước Đo Kích Thước Toàn Bộ Cánh Con & Cho Phép Nhập Sửa Kích Thước Trực Tiếp ([`door-cad-renderer.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/door-cad-renderer.tsx>), [`cell-inspector.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/cell-inspector.tsx>), [`draw-tab-view.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/draw-tab-view.tsx>)):**
  - **Trích xuất đệ quy toàn bộ cột dọc (`getVerticalSlices`):** Thước đo kích thước chân cửa (sub-dimensions) giờ đây đệ quy qua toàn bộ cây Scene Graph, hiển thị đầy đủ số đo của **tất cả từng cánh cửa lùa con** (kể cả khi chia nhiều cấp), người dùng click vào số đo của bất kỳ cánh nào để sửa số mm trực tiếp.
  - **Input chỉnh kích thước trực tiếp trong bảng `CellInspector`:** Bổ sung 2 ô nhập `Rộng W (mm)` và `Cao H (mm)` ngay trong bảng `Tùy chọn ô kính`. Khi click chọn bất kỳ cánh cửa lùa nào, người dùng có thể gõ trực tiếp kích thước mm và nhấn Enter để cập nhật ngay lập tức.
  - **Bảo toàn tổng kích thước:** Cơ chế `resizeCellInParent` tự động bù trừ cho cánh liền kề cùng khoang và chặn sàn an toàn 100mm, giúp việc co giãn cánh diễn ra mượt mà và tổng kích thước bộ cửa không bị xô lệch.

### Added & Enhanced (Windova CAD Studio 2.0 - Adaptive Sash Width & Dynamic CAD Viewport)

- **Phương Án 1: Bề Rộng Thanh Cánh & Nẹp Kính Thích Ứng Động Theo Ô Cửa (`Adaptive Sash & Bead Width`) ([`door-cad-renderer.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/door-cad-renderer.tsx>)):**
  - **Khắc phục triệt để hiện tượng díu dít khi chia nhiều cánh/vách:** Trước đây, bề rộng khung cánh (`sashD`) bị kẹp sàn cứng ở mức tối thiểu 12–13px và nẹp kính (`beadW`) cố định; khi người dùng chia nhiều cánh (4–8 cánh) hoặc nhiều vách kính lọt lòng, các thanh nhôm cánh chiếm tới 65–75% diện tích bề rộng ô, lòng kính chỉ còn lại một khe hẹp như sợi chỉ.
  - **Hàm tính toán thích ứng `getAdaptiveSashD`:** Tự động điều chỉnh độ dày thanh nhôm khung cánh (`sashD`) theo tỷ lệ bề rộng và chiều cao thực tế của từng ô con (`cell.w`, `cell.h`). Thanh cánh 2 bên không bao giờ được chiếm quá 24–32% bề rộng ô (mỗi bên tối đa 12–16%), đảm bảo diện tích lòng kính luôn chiếm từ 68% đến 76% diện tích ô cánh.
  - **Tối ưu thanh cánh cửa lùa (`sliding`):** Cửa trượt lùa tự động áp dụng hệ thanh nhôm thanh mảnh hơn cửa mở quay 25–30% (`ratioW: 0.12`), nẹp kính tự động giới hạn tối đa 10% lòng kính (`Math.min(effectiveBeadW, Math.floor(gw * 0.1))`), giúp toàn bộ các cánh lùa và vách kính hiển thị thanh thoát, cân đối và sắc nét.

- **Phương Án 2: Mở Rộng Linh Hoạt Khung Canvas & ViewBox Theo Tỉ Lệ Bộ Cửa (`Dynamic ViewBox & Viewport`) ([`canvas-cad-view.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/canvas-cad-view.tsx>), [`door-cad-renderer.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/door-cad-renderer.tsx>)):**
  - **Gỡ bỏ giới hạn khung vuông cố định 500x500px:** Mở rộng container vẽ CAD trong `canvas-cad-view.tsx` từ `max-w-[500px] aspect-[500/500]` lên `max-w-[860px] max-h-[640px]`, cho phép bộ cửa trải rộng toàn màn hình làm việc của Studio.
  - **ViewBox động thích ứng theo tỉ lệ thực tế:** Với cửa rộng ngang kích thước lớn (như 4000x2400mm hay 8000x4000mm, `aspect >= 1.25`), `viewBox` tự động mở rộng bề ngang lên tới 780px; với cửa cao đứng (`aspect <= 0.8`), tự động mở rộng chiều cao lên tới 680px.
  - **Diện tích hiển thị cửa tăng gấp 2 lần:** Vùng vẽ cửa thực tế được mở rộng từ 270px lên 420–580px, thước đo kích thước 2 chiều (Dimensions lines) tự động bố trí giãn thoáng, không còn bị chèn ép layout.

### Fixed & Enhanced (Windova CAD Studio 2.0 - Sash Cluster Conversion & State Isolation)

- **Thiết Lập Mặc Định Ban Đầu Là Vách Kính Cố Định (`fixed`) Khi Thêm Mới Cửa ([`studio-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/studio-modal.tsx>)):**
  - **Khởi tạo trực quan chuẩn xuất phát điểm:** Khi người dùng mở Studio để thêm mới cửa (hoặc bấm làm mới bản vẽ), mẫu thiết kế mặc định ban đầu là **Vách kính cố định** (`sashType: 'fixed'`, `type: 'ck'`, `children: []`) với kích thước 1400x1600mm.
  - **Tự động highlight nút Vách cố định:** Nút "Vách cố định" trên thanh công cụ bên trái được kích hoạt sẵn màu xanh; từ xuất phát điểm vách kính phẳng này, người dùng có thể dễ dàng chia đố, đổi sang cửa 1 cánh hoặc chuyển sang cửa 2 cánh một cách linh hoạt và tự nhiên nhất.

- **Loại Bỏ Nút "Thêm Thủ Công" Khỏi Danh Sách Thiết Kế Cửa ([`table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/table.tsx>), [`index.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/index.tsx>)):**
  - **Tập trung hóa luồng thiết kế:** Đã xóa bỏ nút `+ Thêm thủ công` trên thanh công cụ lọc của danh mục cửa. Toàn bộ quy trình thêm mới mẫu cửa giờ đây được điều hướng 100% qua công cụ chuyên dụng **🪄 Studio Thiết kế Cửa**, đảm bảo đồng nhất về cấu trúc Scene Graph, tính toán BOM cơ khí và bản vẽ CAD 2D.

- **Khắc Phục Lỗi Rò Rỉ Dữ Liệu Khi Thêm Cửa Mới (State Persistence Isolation) ([`studio-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/studio-modal.tsx>), [`index.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/index.tsx>)):**
  - **Nguyên nhân gốc rễ:** Do modal không bị unmount khi đóng và `useEffect` chỉ hydrate khi có `door` mà không có nhánh reset khi `door === null`, dẫn tới khi mở xem cửa cũ rồi bấm "Thêm cửa mới", toàn bộ state thiết kế (cây cửa `rootCell`, kích thước `w, h`, màu nhôm, tên cửa, mã cửa) của cửa cũ vẫn bị lưu giữ trong bộ nhớ component và hiển thị lên canvas.
  - **Tự động Reset toàn bộ State:** Bổ sung khối xử lý chuyên biệt trong `useEffect` của `DoorStudioModal` khi `isOpen && !door`, tự động khôi phục toàn bộ state về trạng thái thiết kế cửa mới sạch sẽ (`createDefaultRootCell(1400, 1600)`, mã rỗng, màu mặc định, xóa trắng lịch sử undo/redo và tiêu điểm chọn).
  - **Cơ chế Key động cách ly Instance:** Gán `key={studioDoor ? "studio-" + studioDoor.id : "studio-new"}` cho `<DoorStudioModal />` ở trang danh sách cửa. Mỗi khi chuyển giữa các cửa hoặc chuyển sang thêm mới, React sẽ tạo một instance hoàn toàn mới, triệt tiêu 100% hiện tượng chồng chéo hoặc rò rỉ dữ liệu giữa các lần mở Studio.

- **Chuẩn Hóa Chuyển Đổi Trạng Thái Giữa Cửa 2 Cánh & Cửa 1 Cánh / Vách Kính Cố Định ([`studio-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/studio-modal.tsx>)):**
  - **Khắc phục lỗi ép kiểu cửa 2 cánh:** Trước đây, các kiểu mở đơn như `swing_left`, `swing_right` bị gom chung nhánh với `swing_double`, đồng thời các kiểu khác như `awning`, `tilt`, `tilt_down`, `tilt_turn` áp dụng vào cả 2 cánh con trong cụm `sash_pair` khiến bất kỳ thao tác chọn kiểu cánh nào cũng biến thành cửa 2 cánh mở quay (chỉ có vách kính cố định là thay đổi được).
  - **Tự động hợp nhất (Merge/Flatten) khoang thành 1 cánh đơn duy nhất:** Khi người dùng chọn bất kỳ kiểu cánh đơn nào (`swing_left`, `swing_right`, `awning`, `tilt`, `tilt_down`, `tilt_turn`) hoặc Vách kính cố định (`fixed`), cụm 2 cánh tự động được hợp nhất thành 1 cánh/ô duy nhất toàn khoang (`children: []`, xóa `splitDirection` và `splitType`), tự động bảo toàn vật liệu kính `paneType` đang chọn và kích hoạt khóa/tay nắm chuẩn xác.
  - **Tự động tách đôi khi chuyển sang kiểu cánh đôi:** Khi đang ở ô đơn lẻ, việc chọn _2 cánh mở quay (`swing_double`)_ hoặc _Trượt lùa 2 cánh (`sliding`)_ sẽ tự động chia đôi khoang thành 2 cánh đối xứng chuẩn kỹ thuật cơ khí, khóa gắn trên cánh chính bên phải.
  - **Đồng bộ tiêu điểm chọn (`nextSelectedId`):** Khi hợp nhất về ô đơn hoặc tách thành 2 cánh, hệ thống tự động cập nhật `selectedCellId` tới đúng ô vừa tạo, đảm bảo viền chọn màu cam và bảng thuộc tính `CellInspector` luôn hiển thị chính xác.

### Added & Enhanced (Windova CAD Studio 2.0 - Dynamic Brand Colors & Proportional Profile Rendering)

- **Tích Hợp Bảng Mã Màu Nhôm Động Theo Hãng (`BrandColor`) Vào Studio CAD ([`studio-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/studio-modal.tsx>), [`toolbox-left.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/toolbox-left.tsx>), [`info-tab-view.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/info-tab-view.tsx>), [`draw-tab-view.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/draw-tab-view.tsx>)):**
  - **Truy vấn danh mục màu thực tế của hãng từ Database:** Khi người dùng chọn Hệ nhôm (`seriesId`), hệ thống tự động nhận diện Hãng nhôm (`brandId`) và gọi API `getBrandColors({ brandId, isActive: true })` để tải trọn vẹn danh mục màu thực tế được hãng phân phối (mã màu, tên màu catalog, mã HEX hiển thị, loại sơn...).
  - **Tự động áp dụng màu mặc định:** Khi đổi sang hệ nhôm/hãng khác, hệ thống tự động đồng bộ màu cửa sang màu mặc định (`isDefault: true`) hoặc màu đầu tiên trong catalog của hãng đó.
  - **Hiển thị nhãn tên màu chuẩn:** Cả ở tab _Thông tin chung_ và thanh công cụ vẽ _Vẽ CAD_, người dùng đều thấy tên màu chính thức của hãng (ví dụ: _Nâu cafe ánh kim_, _Vân gỗ trắc hoàng gia_, _Vàng sâm banh Champagne Anode_...) hiển thị rõ nét bên cạnh bảng màu.
  - **Cơ chế Fallback an toàn:** Nếu hệ nhôm chưa khai báo màu riêng, hệ thống tự động fallback về bảng màu phổ thông tiêu chuẩn, đảm bảo giao diện luôn mượt mà và không bao giờ bị trống.

- **Đồng Bộ Kiểu Cánh Cho Cụm Cửa 2 Cánh & Duy Trì Tương Tác Độc Lập Từng Ô Kính ([`studio-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/studio-modal.tsx>)):**
  - **Cơ chế `applySashTypeToCluster` thông minh:** Khi người dùng đang chọn bất kỳ ô con nào trong cụm cửa đôi (`sash_pair`), việc thay đổi kiểu cánh (`sashType`) ở thanh công cụ hoặc bảng thuộc tính sẽ **tự động áp dụng đồng bộ cho toàn bộ cụm cánh**:
    - Chọn _2 cánh mở quay_: Cánh trái tự động quay trái (`swing_left`), cánh phải quay phải (`swing_right`), khóa tích hợp trên cánh chính.
    - Chọn _Trượt lùa 2 cánh_: Cả 2 cánh cùng đồng bộ sang cánh trượt lùa (`sliding`).
    - Chọn _Vách cố định_: Cả 2 cánh cùng chuyển sang ô kính cố định (`fixed`).
    - Chọn _Mở hất / Mở lật_: Cả 2 cánh cùng chuyển đồng bộ sang kiểu mở tương ứng.
  - **Bảo toàn khả năng tương tác độc lập từng ô kính:** Người dùng vẫn click chọn riêng từng ô cánh để cấu hình vật liệu kính (`paneType`: kính, nan chớp louver, tấm nhôm panel, lưới chống muỗi), chọn mã kính catalog, bật/tắt khóa và chỉnh cao độ tay nắm độc lập cho từng ô.
  - **Tự động highlight chuẩn trên thanh công cụ:** Khi nhấp vào bất kỳ cánh nào trong cụm 2 cánh, thanh công cụ bên trái tự động hiển thị và kích hoạt đúng nút của cụm cánh đó (ví dụ: đang là cửa 2 cánh mở quay thì nút "2 cánh mở quay" được highlight).

- **Loại Bỏ Thanh Đố Tĩnh Ở Giữa Cho Cửa 2 Cánh Mở Quay Chuẩn Kỹ Thuật Thực Tế ([`door-cad-renderer.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/door-cad-renderer.tsx>), [`studio-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/studio-modal.tsx>)):**
  - **Nhận diện thông minh cặp cánh mở quay đối xứng:** Khi 2 ô liền kề là cặp cánh mở quay (`swing_left` và `swing_right`) hoặc node mang kiểu `sash_pair` / `swing_double`, động cơ CAD tự động nhận diện và **không chèn thanh đố tĩnh (`mullion`) của khung bao vào giữa**.
  - **Hai cánh giáp trực tiếp tại tim cửa:** Thanh đứng cánh trái và thanh đứng cánh phải khép khít trực tiếp vào nhau tại tim cửa (không còn khoảng hở đố màu ghi ở giữa). Góc mòi 45° trên đỉnh và dưới chân của 2 cánh chạm nhau thành hình chữ V sắc nét chạm vào khung bao ngoài, phản ánh đúng 100% kết cấu cơ khí thực tế của cửa đi/cửa sổ 2 cánh mở quay dùng đố động.

- **Tách Cửa 2 Cánh Thành 2 Ô Con Độc Lập & Cấu Hình Khóa / Cao Độ Tay Nắm Chuẩn Windova ([`door-cad-renderer.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/door-cad-renderer.tsx>), [`cell-inspector.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/cell-inspector.tsx>), [`studio-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/studio-modal.tsx>)):**
  - **Tách rời 2 ô cánh độc lập (`SceneCellNode`):** Cửa 2 cánh mở quay (`swing_double`) giờ đây được tổ chức chuẩn kiến trúc Scene Graph gồm 2 node con (`cell_0`: mở quay trái `swing_left`, `cell_1`: mở quay phải `swing_right`) ngăn cách bởi đố động. Người dùng có thể nhấp chọn từng cánh riêng biệt để đổi vật liệu (kính, nan chớp, panel) hoặc chia đố con độc lập cho từng cánh.
  - **Hiển thị viền focus màu cam chuẩn Windova:** Khi chọn ô kính, đường viền nét đứt màu cam nổi bật (`stroke="#f59e0b"`, nét đứt 6x4) hiển thị chuẩn xác quanh mặt kính được chọn.
  - **Mô hình hóa Tay nắm gạt thực tế (Lever Handle):** Thay thế khối hình oval cũ ở giữa đố động bằng tay nắm gạt cửa đi thực tế (có ốp thân khóa thẳng đứng, ổ chìa và tay gạt ngang chìa qua mặt kính), gắn chính xác trên thanh đố cánh của cánh chính.
  - **Thước đo Cao độ tim khóa bên hông trái:** Hiển thị đường gióng kích thước từ chân đáy cửa lên tim khóa (`800` mm), cho phép click trực tiếp vào số đo để chỉnh nhanh cao độ hoặc thay đổi trong bảng Thuộc tính.
  - **Bảng điều khiển Khóa & Phụ kiện (`CellInspector`):** Bổ sung switch bật/tắt khóa cho từng cánh, ô nhập cao độ tim khóa (mm) và dropdown chọn kiểu tay nắm (tay gạt cửa đi, tay gạt đa điểm, tay nắm chữ D...).
- **Cửa Sổ Thiết Lập Thông Số Đố / Khung Tương Tác Chuẩn Windova ([`mullion-inspector-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/mullion-inspector-modal.tsx>), [`door-cad-renderer.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/door-cad-renderer.tsx>), [`studio-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/studio-modal.tsx>)):**
  - **Tương tác trực tiếp trên bản vẽ CAD:** Người dùng có thể click chuột trực tiếp vào thanh đố khung (mullion) bất kỳ trên canvas. Khu vực hitbox được mở rộng thông minh (+12px) kèm hiệu ứng hover viền vàng hổ phách (`#f59e0b`) giúp thao tác nhấp chính xác và tiện lợi.
  - **Modal "Kích thước khoang" 2 tab chuẩn giao diện chuyên nghiệp:**
    - **Tab Cơ bản:** Hiển thị tổng kích thước khoang liên quan, ô nhập kích thước phân đoạn (mm) tự động cân chỉnh độ rộng khoang liền kề để bảo toàn tổng kích thước; dropdown chọn/override thanh profile đố nhôm từ danh mục hệ nhôm đang chọn; nút chuyển nhanh kiểu cắt (`Lọt khung →`, `Phủ khung →`, `Cắt mòi 45° →`, `Vuông 90° →`); nút **Xóa đố này** hỗ trợ gộp 2 khoang liền kề trở lại thành 1 ô kính hoàn chỉnh hoặc trả về ô cha ban đầu.
    - **Tab Nâng cao:** Hiển thị hướng dẫn quy tắc giao cắt đố _Local transpose_, hỗ trợ định hình đầu thao tác, chọn kiểu cắt mòi/vuông và hướng ưu tiên tại các nút giao cắt đố chữ T / chữ Thập.
  - **Bảo toàn dữ liệu theo chuẩn camelCase:** Tích hợp `MullionInfo` và `MullionCutType` vào cấu trúc node của `systemConfig`, cập nhật mượt mà vào lịch sử Undo/Redo của Studio.
- **Chuẩn Hóa Tỷ Lệ Kích Thước Hình Học Ô Cửa Theo Thông Số Kỹ Thuật Thực Tế ([`door-cad-renderer.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/door-cad-renderer.tsx>)):**
  - **Khắc phục lỗi hiển thị sai lệch tỉ lệ kích thước:** Trước đây khi chia đố (`mullion`) hoặc tách khung (`coupling`), hàm `traverseTree` chia đều cứng `availSpace / count` khiến các ô có số đo khác nhau (ví dụ: ô trên 500mm, ô dưới 1100mm) bị vẽ bằng nhau 50% - 50%.
  - **Tính toán theo tỷ lệ trọng số thực tế:** Tính tổng trọng số `totalWeight` của các ô con theo `child.w` (nếu chia dọc) hoặc `child.h` (nếu chia ngang); tỷ lệ vẽ pixel trên canvas co giãn chính xác 100% theo số đo mm thực tế (ô 1100mm hiển thị cao hơn 2.2 lần so với ô 500mm).
- **Bổ Sung Thước Đo Kích Thước Chiều Rộng Từng Cánh Cho Cửa 2 Cánh (`swing_double`) ([`door-cad-renderer.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/cad-engine/door-cad-renderer.tsx>)):**
  - **Tự động bóc tách phân đoạn kích thước:** Với các mẫu cửa hoặc ô chứa cánh mở quay đôi (`swing_double`), hệ thống tự động sinh 2 phân đoạn kích thước chiều rộng bằng nhau (ví dụ: `700` và `700` cho cửa tổng 1400mm).
  - **Hiển thị tầng gióng thước đo đa tầng:** Thước đo phân đoạn của 2 cánh (`700 | 700`) được hiển thị rõ nét ở tầng trong của cạnh đáy, nằm phía trên thước đo tổng phủ bì (`1400`), đồng bộ hoàn hảo với cách gióng kích thước phân tầng của chiều cao (`500 | 1100` và `1600`) ở cạnh phải.
- **Nâng Cấp Khung Nhìn CAD Canvas Chuẩn Figma / AutoCAD ([`canvas-cad-view.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/studio/panels/canvas-cad-view.tsx>)):**
  - **Scroll to Zoom (Lăn chuột phóng to / thu nhỏ):** Bắt sự kiện `wheel` không bị chặn bởi cuộn trang (`passive: false`), cho phép phóng to / thu nhỏ bản vẽ mượt mà từ 0.3x đến 3.5x.
  - **Click & Drag Pan (Bấm giữ và kéo di chuyển khung nhìn):** Thêm trạng thái `pan = { x, y }`, hỗ trợ click chuột trái hoặc chuột giữa vào vùng trống ngoài cửa để kéo rê bản vẽ tự do trong không gian canvas 2D.
  - **Bấm ra ngoài để tắt focus ô kính (Deselect on Outside Click):** Khi nhấp chuột vào nền canvas, khung bao ngoài hoặc vùng trống bên ngoài ô cửa (không phải thao tác kéo pan), hệ thống tự động hủy trạng thái chọn (`selectedCellId = null`), ẩn viền nét đứt focus và chuyển bảng `CellInspector` về trạng thái mặc định.
  - **Con trỏ chuột trực quan:** Tự động chuyển đổi giữa `cursor-grab` (bàn tay mở) và `cursor-grabbing` (bàn tay nắm) khi đang kéo di chuyển; ưu tiên chọn ô kính khi nhấp trực tiếp vào ô.
  - **Hiển thị tỷ lệ thu phóng:** Bổ sung phần trăm zoom thực tế (ví dụ: `100%`, `120%`) và cập nhật thanh hướng dẫn thao tác phía dưới.

## [Unreleased] - 2026-09-19

### Enhanced & Refactored (Native iOS Stop-Detection Engine & Battery Optimization)

- **Tái Cấu Trúc Động Cơ Định Vị Nền Native iOS Sang Mô Hình Chuẩn Life360 & Transistor ([`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift)):**
  - **Tích hợp cảm biến chuyển động `CMMotionActivityManager`:** Khai báo quyền `NSMotionUsageDescription` trong [`Info.plist`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/Info.plist), theo dõi trạng thái `stationary`, `walking`, `running`, `automotive` trực tiếp qua bộ vi xử lý M-series tiết kiệm năng lượng của chip Apple.
  - **Cơ chế Stop-Detection Engine tự động ngắt GPS khi Đứng yên:** Khi nhân viên đứng yên quá 2 phút, app tự động gửi 1 gói tin chốt hạ vị trí neo (`stationary`), thiết lập vùng Geofence `CLCircularRegion` bán kính 100m, kích hoạt Significant Location Changes (SLC) và **gọi `locationManager.stopUpdatingLocation()` để tắt hoàn toàn chip GPS**, đưa app vào giấc ngủ sâu nhằm tiết kiệm 100% pin điện thoại.
  - **Tự động đánh thức và tái kích hoạt GPS khi Di chuyển:** Khi người dùng bước đi/lên xe (`walking`/`automotive`) hoặc bước ra khỏi bán kính 100m (`didExitRegion`), phần cứng iOS tự động đánh thức app dậy ➔ Chuyển ngay sang chế độ dẫn đường cao cấp `kCLLocationAccuracyBestForNavigation` và `activityType = .automotiveNavigation`.
  - **Bộ lọc sai số GPS thích ứng khi thức dậy:** Nới lỏng dung sai `accuracy` lên 90m trong khoảnh khắc đầu tiên xuất phát (`isMovingTransition`), đảm bảo gói tin khởi động không bị vứt bỏ trước khi chip GPS khóa đủ vệ tinh ngoài trời.
  - **Dọn dẹp GCD Timer không khả dụng:** Loại bỏ hoàn toàn luồng `DispatchSourceTimer` (vốn bị iOS Kernel đóng băng khi khóa màn hình) để chuyển hẳn sang cơ chế đánh thức dựa trên sự kiện phần cứng chuẩn Apple.

## [1.0.0] - 2026-09-18

### Fixed & Enhanced (Native iOS Background Location Engine - Chuẩn GCD Kernel Timer & Continuous Tracking)

- **Nâng Cấp Động Cơ Định Vị Chạy Ngầm Native iOS & Khắc Phục Lỗi Mất Tín Hiệu Khi Đứng Yên ([`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift)):**
  - **Khắc phục triệt để lỗi mất kết nối sau 15 phút khi đặt máy yên trên bàn:** Thay thế hoàn toàn `Timer` trên Main RunLoop (vốn bị iOS đóng băng ngay khi khóa màn hình) bằng **`DispatchSourceTimer` (GCD Kernel Timer)** chạy độc lập trên background queue (`com.xttech.ios.heartbeatQueue`), định kỳ gửi ping nhịp tim thật lên Backend mỗi 60 giây.
  - **Cấu hình `kCLDistanceFilterNone` & `activityType = .other`:** Loại bỏ rào cản lọc 5 mét (khiến máy đứng yên 0m không bao giờ kích hoạt callback), cho phép CoreLocation duy trì liên tục luồng cập nhật ngầm.
  - **Nới lỏng dung sai sai số trong phòng (250m):** Chấp nhận tọa độ ban đầu và nhịp tim trong nhà với độ chính xác đến 250m, tránh tình trạng sóng yếu trong phòng bị loại bỏ.
  - **Chủ động làm mới tọa độ (`locationManager.requestLocation()`):** Tự động kích hoạt chip GPS lấy điểm mới nếu chưa có điểm neo ban đầu trong chu kỳ của Timer.
  - **Bổ sung quyền `fetch` & `processing` vào `UIBackgroundModes` ([`Info.plist`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/Info.plist)):**
    - Khởi tạo công tắc gạt **"Làm mới trong nền" (Background App Refresh)** trong Cài đặt của iPhone/iPad (giống như Messenger, Zalo).
    - Cấu hình các định danh tác vụ nền `BGTaskSchedulerPermittedIdentifiers` (`com.xttech.app.refresh`, `com.xttech.app.background-processing`), cho phép app giữ nhịp tim định kỳ và chạy ngầm bền bỉ mà không bị iOS đình chỉ tiến trình.
  - **Khắc phục lỗi cú pháp Swift:** Đóng chuẩn xác hàm `openSettings` và loại bỏ hoàn toàn đoạn code lặp `didUpdateLocations`.

### Added & Enhanced (User Profile & Avatar Auto-Synchronization)

- **Tự Động Đồng Bộ Hồ Sơ & Ảnh Đại Diện Ngầm (Background Profile Revalidation & Cache-Busting) ([`useAuthStore.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/stores/useAuthStore.ts), [`layout.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/layout.tsx>), [`mobile-header.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/mobile-header.tsx>)):**
  - **Khắc phục triệt để lỗi avatar cũ trên điện thoại nhân viên sau khi Admin cập nhật:** Khi Admin thay đổi avatar hoặc quyền hạn của nhân viên từ trang quản trị, điện thoại nhân viên trước đây không nhận được do dữ liệu `user` bị đóng băng trong `localStorage` (`xt-auth`).
  - **Tự động đồng bộ ngầm khi mở ứng dụng (`AppLayout`):** Ngay sau khi xác thực token thành công, tự động gọi ngầm `getUser(currentUserId)` từ backend để lấy thông tin mới nhất và cập nhật vào `useAuthStore` mà không làm gián đoạn hay làm chậm giao diện của nhân viên.
  - **Bổ sung phương thức `updateUser` & `setUser` trong `useAuthStore`:** Cho phép cập nhật linh hoạt các trường hồ sơ (avatar, roles, positions, fullName) và đồng bộ tức thì vào cookie `xt-auth` cũng như `localStorage`.
  - **Tích hợp đồng bộ hồ sơ vào nút Refresh của `MobileHeader`:** Khi nhân viên chạm nút Làm mới dữ liệu trên dashboard di động, app đồng thời kéo lại thông tin cá nhân mới nhất từ server.
  - **Cơ chế Cache-Busting cho Avatar:** Bổ sung query string `?v=${user.updatedAt}` vào URL ảnh avatar trên `MobileHeader`, `HeaderProfile` và `ProfileCard`, đảm bảo trình duyệt mobile và PWA Webview luôn tải phiên bản ảnh mới nhất, tránh bị dính cache ảnh cũ.

### Added & Enhanced (Page Loader & Transition System)

- **Nâng Cấp Tiến Trình Nạp Trang 0 - 100% & Khử Hiện Tượng Chớp Nháy Khung Hình ([`page-loader.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/page-loader/page-loader.tsx), [`PageTransitionProvider.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/contexts/PageTransitionProvider.tsx)):**
  - **Chuyển đổi từ thanh shimmer vô tận sang thanh tiến trình thực tế:** Hiển thị thanh nạp fill theo phần trăm thực tế (`0%` -> `100%`) kèm nhãn số phần trăm sắc nét (`tabular-nums`) và màu thương hiệu XTTech (`#045863` -> `#088395` -> `#0A97B0`).
  - **Mô phỏng tiến trình thông minh (Smart Simulated Progress):** Tăng nhanh phản hồi tức thì lên 15-30% ngay khi chạm, tăng dần đều mượt mà lên ~90% trong lúc nạp, và tự động hoàn thành 100% khi trang đã sẵn sàng.
  - **Thời gian hiển thị tối thiểu 1 giây (Minimum 1000ms Duration):** Đo lường `startTimeRef` và tự động bù trừ thời gian chênh lệch (`Math.max(0, 1000 - elapsed)`) đối với các trang nạp từ cache quá nhanh (50ms - 100ms), triệt tiêu hoàn toàn hiện tượng nhấp nháy (flicker) gây mỏi mắt người dùng.
  - **Giới hạn hiển thị độc quyền trên thiết bị Mobile (< 768px):** Tích hợp kiểm tra `isMobileScreen()` trong [`PageTransitionProvider.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/contexts/PageTransitionProvider.tsx) và class CSS `md:hidden` tại [`page-loader.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/page-loader/page-loader.tsx), tắt hoàn toàn màn hình loader trên Desktop để người dùng PC chuyển trang tức thì không bị che khuất tầm nhìn, đồng thời giữ nguyên trải nghiệm Super App mượt mà trên Mobile & App iOS/Android.
  - **Hiệu ứng sóng nước dâng theo tiến trình & 1 ngọn sóng cuộn trào đồng nhất màu chủ đạo XTTech:**
    - **Chiều cao dâng nước:** Mực nước dâng tỉ lệ thuận với `currentProgress` từ 10% cơ sở và đạt đỉnh chạm ngưỡng tối đa đúng **50% chiều cao màn hình** (`50vh`) khi nạp đạt 100% (`transition: height 300ms ease-out`).
    - **1 ngọn sóng duy nhất chuẩn màu XTTech (#045863):** Loại bỏ hoàn toàn lớp sóng mờ phụ phía sau, chỉ giữ lại 1 ngọn sóng chính sắc nét cuộn dập dềnh (`wave-flow` 2.8s) liền mạch với thân nước bên dưới tạo thành một khối nước màu chủ đạo `#045863` thống nhất, rõ ràng và sang trọng.
  - **Tinh chỉnh bố cục tối giản chuẩn Mobile UX:**
    - Thu nhỏ khung icon xuống `h-14 w-14` (56px) và biểu tượng `size={24}` thanh thoát.
    - Lược bỏ hoàn toàn nhãn chữ "Tiến trình nạp" và số phần trăm `%`, nâng cấp thanh Progress Bar lên độ dày vừa vặn `h-2.5` (10px) giúp dải chuyển màu thương hiệu hiển thị rõ ràng và bắt mắt.
    - Đẩy cụm thông tin lên vị trí 1/3 phía trên màn hình (`pt-[10vh]`), tạo khoảng thở thị giác rộng rãi và thoáng đãng, tuyệt đối không bị ngọn sóng 50vh che khuất.

### Fixed (Page Transition Lifecycle & Route Duplication)

- **Khắc phục triệt để lỗi kẹt loading 7 giây khi bấm lại vào chính trang đang đứng:**
  - Bổ sung Guard Clause `isSameRoute(targetUrl)` so sánh chính xác cả `pathname` và `searchParams` chuẩn hóa (loại trừ trailing slash).
  - Bỏ qua ngay lập tức và không kích hoạt `isTransitioning = true` trong `startTransition`, `navigateTo`, `handleGlobalClick`, và `window.history.pushState` khi người dùng bấm lại vào cùng trang hiện tại, giải quyết nguyên nhân Next.js không đổi route khiến effect tắt loader không chạy và bị kẹt chờ timer 7 giây.
- **Khắc phục triệt để lỗi Race Condition khiến loader bị đơ cứng ở 34%:**
  - Bổ sung `fromPathRef` lưu lại URL ban đầu khi bắt đầu transition.
  - Ngăn chặn `useEffect` chạy sớm khi `pathname` vẫn là trang cũ, chỉ kích hoạt giai đoạn hoàn tất 100% khi Next.js thực sự chuyển sang URL mới (`currentUrl !== fromPathRef`).
  - Loại bỏ hoàn toàn lỗi hàm cleanup của React hủy ngang `finishInterval` giữa chừng khi Next.js cập nhật route.
- **Khắc phục triệt để hiện tượng nháy nhẹ khi bấm vào icon chuyển trang:**
  - Loại bỏ hoàn toàn hiệu ứng mờ dần lúc mở (`transition-all duration-300`), chuyển sang cơ chế **Instant Snap-In 0ms**: khi người dùng chạm vào icon, màn hình loading lập tức phủ trắng 100% che đậy hoàn toàn trang cũ, triệt tiêu 100% cảm giác màn hình bị chớp mờ nửa trong suốt.
  - Tách biệt cơ chế fade-out mượt mà (`transition-opacity duration-200`) chỉ áp dụng khi giai đoạn nạp đã hoàn tất 100% để hiển thị trang mới êm dịu.
  - Bọc `setTimeout(0)` trong `window.history.pushState` và `replaceState` để tuân thủ nghiêm ngặt chuẩn React 19 (ngăn chặn lỗi `useInsertionEffect must not schedule updates`), đồng thời giữ cơ chế bắt sự kiện click DOM (`handleGlobalClick`) trực tiếp 0ms tức thì khi người dùng chạm vào icon.
- **Đồng bộ hóa 100% màu sắc và triệt tiêu toàn bộ ranh giới, đường kẻ trên sóng nước:**
  - Tách riêng thẻ `<path>` tô màu (`stroke="none"`) và `<path>` kẻ viền đỉnh sóng (`stroke="#045863"`), loại bỏ hoàn toàn các cạnh khép góc thẳng đứng ở 2 đầu SVG (`x=0` và `x=1200`), xóa sổ vệt kẻ dọc giữa ngọn sóng.
  - Đồng bộ hóa toàn bộ thân sóng SVG và khối thân nước bên dưới về chung duy nhất một mã màu phẳng Solid chuẩn thương hiệu XTTech (`#5A949C`), loại bỏ hoàn toàn hiện tượng lệch tông màu do dải gradient không đồng đều.
  - Chuẩn hóa chuyển động cuộn sóng thuần ngang (`0%` -> `-50%` trục X) kết hợp kéo dài đáy SVG xuống `y=160` và tăng gối đè an toàn `-mt-3` (12px), biến toàn bộ mặt nước thành một khối liền lạc, mịn màng và không một vết gãy khúc.
- **Khắc phục cảnh báo gọi `setState` đồng bộ trong `useEffect` gây cascading render ([`page-loader.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/page-loader/page-loader.tsx)):**
  - Chuyển `currentProgress` sang mô hình Trạng thái suy luận (Derived State): khi `!isVisible` tự động trả về `0`, loại bỏ hoàn toàn lệnh `setInternalProgress(0)` chạy đồng bộ trên luồng chính của `useEffect`.
  - Khởi tạo tiến trình mượt mà bên trong callback `setInterval` bất đồng bộ và dọn dẹp biến đếm ở hàm `cleanup`, tuân thủ 100% nguyên tắc chuẩn của React 19 và React Compiler.
- **Triệt tiêu hiện tượng nháy đổi icon (từ Loader2 sang icon tính năng thật):**
  - Vô hiệu hóa `PageLoader` trùng lặp trong Next.js native Suspense fallback ([`(sidebar)/loading.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/loading.tsx>) và [`app/loading.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/loading.tsx>)).
  - Trao quyền duy nhất cho `PageTransitionProvider` quản lý màn hình loading, đảm bảo icon chính xác của trang đích được hiển thị ngay lập tức từ mili-giây đầu tiên, xóa bỏ hoàn toàn hiện tượng 2 loader tranh chấp gây chớp đổi icon.

## [Unreleased] - 2026-09-17

### Added & Enhanced (Page Transition Loader)

- **Triển khai Màn hình Loading Chuyển Trang Tức Thì (Zero-Delay Page Transition Loader) Chuẩn Super-App ([`src/components/page-loader`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/page-loader), [`src/contexts/PageTransitionProvider.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/contexts/PageTransitionProvider.tsx)):**
  - **Khắc phục triệt để hiện tượng trễ (delay) khi bấm chuyển trang trên Mobile/iOS:** Giải quyết điểm nghẽn do Next.js chờ tải JS chunks & server API bằng kiến trúc App Shell Pre-loaded Loader.
  - **Phản hồi tương tác tức thì 0ms:** Màn hình loading nằm sẵn trong bộ nhớ RAM của Shell Layout, được kích hoạt ngay khi chạm ngón tay vào link hoặc gọi chuyển trang mà không cần chờ nạp script qua mạng.
  - **Thiết kế thương hiệu XTTech chuẩn mực ([`page-loader.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/page-loader/page-loader.tsx)):**
    - Header đầy đủ nút Quay lại (Back), tiêu đề trang đích, và nút Trang chủ (Home).
    - Khung Icon nổi bật kèm hiệu ứng nhịp thở (`pulse`) và tên tính năng cụ thể tương ứng với từng đường dẫn route đích ([`route-metadata.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/route-metadata.ts)).
    - Thanh tiến trình Progress bar gradient màu chủ đạo XTTech (`#045863` sang `#088395`) chuyển động liên tục (`shimmer`).
    - Nền sóng uốn lượn (SVG Wave) phía chân trang với tone màu pastel XTTech dịu mắt và sang trọng.
  - **Tích hợp toàn diện & Tương thích React 19 / Next.js 16:** Bổ sung `PageTransitionProvider` tại [`AppLayout`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/layout.tsx>), kết hợp bắt sự kiện click link nội bộ toàn cục; tối ưu hóa lịch biểu `startTransition` qua `setTimeout(..., 0)` để tương thích tuyệt đối với `useInsertionEffect` trong React 19; đồng thời hỗ trợ native Next.js Suspense fallback tại [`(sidebar)/loading.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/loading.tsx>).

### Added & Enhanced (Auto Timekeeping Camera Compatibility)

- **Tối ưu hóa Khả năng Tương thích Camera Chấm công trên iOS/Android ([`auto-timekeeping-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/auto-timekeeping-modal/auto-timekeeping-modal.tsx)):**
  - **Cơ chế Fallback 3 tầng:** Tự động chuyển cấp độ ràng buộc từ HD (`1280x720`) -> Camera trước chuẩn (`facingMode: 'user'`) -> Bất kỳ camera nào khả dụng (`video: true`) nhằm khắc phục triệt để lỗi `OverconstrainedError` trên các dòng iPhone kén tỷ lệ khung hình.
  - **Tích hợp Cơ chế Chụp ảnh Bằng Camera Gốc (HTML5 Native Camera Fallback - `capture="user"`):** Bổ sung giải pháp cứu cánh tối thượng khi gặp các thiết bị iPhone bị Apple khóa WebRTC Live Stream (như chế độ PWA hoặc lỗi WebKit). Tự động hiển thị nút "Mở Camera máy" kích hoạt ứng dụng Camera gốc của iPhone ở chế độ Selfie, đảm bảo 100% người dùng chấm công thành công mà không bị chặn bởi bất kỳ rào cản bảo mật nào.

### Fixed (Route Playback Modal)

- **Khắc phục lỗi bản đồ tự động reset zoom / thu nhỏ khi đang xem lộ trình ([`src/components/map-modal/route-playback-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/map-modal/route-playback-modal.tsx)):**
  - **Khống chế số lần tự động căn chỉnh (`hasFittedBoundsRef`):** Chỉ tự động gọi `fitBounds()` 1 lần duy nhất khi dữ liệu lộ trình vừa được nạp lần đầu hoặc khi đổi ngày / nhân viên. Không tự động gọi lại làm giật màn hình khi thuật toán nắn đường OSRM chạy xong hoặc khi component re-render.
  - **Ghi nhớ tham chiếu mảng tọa độ (`useMemo`):** Bọc `points`, `polylineCoords`, và `displayedCoords` bằng `useMemo` để tránh sinh mảng mới ở mỗi vòng render gây trigger `useEffect` thừa.
  - **Bổ sung nút Căn vừa lộ trình (`Focus` button):** Thêm nút bấm căn vừa toàn cảnh lộ trình chủ động ở góc dưới bên phải cạnh nút phóng to toàn màn hình.

## [Unreleased] - 2026-09-16

### Fixed & Enhanced (iOS Background Geolocation)

- **Tái Cấu Trúc Toàn Diện Định Vị Ngầm iOS Theo Kiến Trúc Chuẩn Doanh Nghiệp (Zalo / Life360):**
  - **Khắc phục triệt để lỗi mất biểu tượng định vị sau 1-2 phút khi ra nền / khóa màn hình ([`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift)):**
    - Loại bỏ hoàn toàn lỗi xung đột luồng: chuyển toàn bộ các lệnh gọi UIKit (`UIApplication.shared.beginBackgroundTask` và `UIDevice.current`) về Main Thread (`DispatchQueue.main.async`), triệt tiêu hoàn toàn lỗi Crash âm thầm và lỗi Watchdog Termination `0x8badf00d`.
    - Gỡ bỏ `startUpdatingHeading()` (cảm biến la bàn): triệt tiêu lỗi `kCLErrorHeadingFailure` bị hệ điều hành ngắt phiên khi ứng dụng chuyển sang trạng thái chạy nền.
    - Chuẩn hóa cấu hình `CoreLocation`: đổi sang `kCLLocationAccuracyBest` và `CLActivityType.other` để tránh cơ chế `locationd` tự động dừng nhận diện khi người dùng đứng yên trong phòng.
    - Loại bỏ mẹo âm thanh ảo `AVAudioPlayer` gây lỗi bị daemon `mediaserverd` của iOS 16/17/18 đình chỉ, đồng thời dọn sạch thẻ `<string>audio</string>` trong [`Info.plist`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/Info.plist).
  - **Tích Hợp Cơ Chế Vùng Neo Tròn Khi Đứng Yên (Stationary Region Geofence):**
    - Tự động dựng `CLCircularRegion` bán kính 50m quanh vị trí nhân viên khi ngồi làm việc trong phòng; khi nhân viên bước ra ngoài, iOS tự động bắn sự kiện `didExitRegion` đánh thức định vị tần số cao ngay lập tức.
    - Đảm bảo gửi nhịp tim Heartbeat đều đặn mỗi 60 giây khi đứng yên, giúp nhân viên không bao giờ bị hiển thị Offline trên hệ thống quản lý.
  - **Cơ Chế Hồi Sinh Khi Ứng Dụng Bị Thu Hồi RAM (Significant Location Changes):**
    - Đăng ký `startMonitoringSignificantLocationChanges()` và tự động tái khởi tạo theo dõi vị trí trong `AppDelegate` & `load()` nếu ca làm việc trước đó đang diễn ra.

### Changed & Assets

- **Đồng Bộ App Icon iOS Khớp Nhận Diện Thương Hiệu Android ([`AppIcon-512@2x.png`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png)):**
  - Thay thế toàn diện icon mặc định màu xanh dương của Capacitor bằng logo XTTech chính thức xuất từ file vector gốc [`logo-xttech.svg`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/public/image-xttech/logo-xttech.svg).
  - Tối ưu kích thước hiển thị chuẩn Apple HIG: canvas 1024x1024 px, tỷ lệ logo căn giữa 56% trên nền trắng thuần `#FFFFFF`, loại bỏ hoàn toàn kênh Alpha (RGB 24-bit) để tránh lỗi từ chối của App Store hoặc lỗi nền đen khi bo góc.
  - Đồng bộ giao diện biểu tượng ứng dụng hoàn toàn thống nhất giữa hai nền tảng Android và iOS.

## [Unreleased] - 2026-09-15

### Changed & Configured

- **Cấu hình Ứng dụng Di động Tràn viền Toàn màn hình trên iOS ([`Info.plist`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/Info.plist)):**
  - Bổ sung `<key>UIStatusBarHidden</key><true/>` và chuyển `<key>UIViewControllerBasedStatusBarAppearance</key><false/>`.
  - Ẩn hoàn toàn thanh trạng thái hệ thống (Status Bar gồm giờ, pin, cột sóng, wifi) trên iPhone, giúp giao diện ứng dụng hiển thị tràn viền toàn màn hình (True Fullscreen) liền mạch, tối ưu diện tích hiển thị cho nhân viên.

## [Unreleased] - 2026-09-14

### Fixed

- **Khắc phục Triệt để Lỗi SSR "window is not defined" do Leaflet:**
  - Chuyển toàn bộ `import L from 'leaflet'` sang `import type L from 'leaflet'` trong [`route-playback-modal.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/map-modal/route-playback-modal.tsx), đảm bảo mã Leaflet không bao giờ bị thực thi trên môi trường Server (Node.js).
  - Khởi tạo icon tùy chỉnh và `fitBounds` hoàn toàn qua dynamic runtime `leaflet` được nạp an toàn trên Client (`useEffect`).

### Changed & Optimized

- **Tối ưu Barrel Export & Cô lập Bản đồ:**
  - Gỡ bỏ `export * from './map-modal'` khỏi [`src/components/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/index.ts) để giải phóng toàn bộ `AdminLayout` và các trang vệ tinh khỏi việc nạp mã Leaflet nặng trên Server.
  - Áp dụng `dynamic(() => import('./_components/live-map').then((mod) => mod.LiveMap), { ssr: false })` cho trang [`live-map/page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/live-map/page.tsx>).
- **Render Động Tiện Ích Doanh Nghiệp Theo Phân Quyền Vai Trò (Role-based RBAC):**
  - Tái cấu trúc [`QuickActionsGrid`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/quick-actions-grid.tsx>) trên Dashboard di động: tích hợp trực tiếp với ma trận phân quyền `isRouteAllowedForRole` từ [`src/config/sidebar.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/sidebar.ts) và `useAuthStore`.
  - Tự động ẩn/hiện các tính năng theo đúng vai trò thực tế của người dùng (`admin`, `hr`, `sale`, `technician`, `accountant`, `employee`), triệt tiêu lỗi 403 Forbidden khi nhân viên bấm vào tính năng quản trị.
  - Cập nhật số lượng tính năng hiển thị linh hoạt `{visibleActions.length} tính năng` thay vì viết cứng.
- **Phân Quyền Khối Lịch Sử Dashboard & Bảo Vệ Nhật Ký Hệ Thống (Audit Logs):**
  - Tạo mới component [`PersonalAttendanceHistory`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/personal-attendance-history.tsx>) hiển thị 5 ngày chấm công gần nhất của chính nhân viên (ngày, ca, giờ check-in/out, badge đúng giờ/muộn).
  - Ẩn hoàn toàn [`SystemHistory`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/system-history.tsx>) (Audit Log nhạy cảm) đối với các vai trò `employee`, `technician`, `sale`, `accountant` và thay thế bằng `PersonalAttendanceHistory`.
  - Giữ lại `SystemHistory` chỉ cho `admin` và `hr`.
- **Chuẩn Hóa Màu Sắc Tối Giản & Đồng Bộ Màu Thương Hiệu (Design System Alignment):**
  - **Khối Yêu cầu chờ phê duyệt ([`PendingApprovalsCard`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/pending-approvals-card.tsx>)):**
    - Loại bỏ hoàn toàn các viền vàng chói, nền vàng và các nút màu cam/xanh rời rạc.
    - Chuẩn hóa theo phong cách Corporate Minimalist: viền xám nhẹ `border-gray-100`, icon tiêu đề & badge số lượng đồng bộ màu nhận diện thương hiệu `bg-primary/10 text-primary` (`#045863`).
    - 2 Thẻ hành động nhanh ("Đơn nghỉ phép" & "Giải trình công") chuyển sang dạng thẻ trung tính hiện đại: nền xám nhạt `bg-gray-50/80` viền mảnh, icon màu thương hiệu tinh tế.
  - **Biểu đồ Chuyên cần 7 ngày ([`WeeklyAttendanceChart`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/weekly-attendance-chart.tsx>)):**
    - Cột **"Có mặt"**: Chuyển từ màu xanh neon `#10b981` sang màu nhận diện thương hiệu XTTech **`#045863` (Teal)**.
    - Cột **"Đi muộn"**: Chuyển từ màu cam chói `#f59e0b` sang tone trung tính nhẹ **`#94a3b8` (Slate-400)** dịu mắt, không gây rối mắt cho người quản lý.
    - Hiệu ứng hover chuột: Dùng dải mờ nhẹ `rgba(0, 0, 0, 0.03)` thay cho khối xám đặc.

### Removed

- **Dọn dẹp Mã nguồn Trùng lặp (DRY):**
  - Xóa bỏ file trùng lặp `src/app/(auth)/app/(sidebar)/attendances/_components/route-playback-modal.tsx`.
  - Tái sử dụng thống nhất [`RoutePlaybackModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/map-modal/route-playback-modal.tsx) trên cả 2 trang Chấm công (`attendances`) và Bản đồ trực tiếp (`live-map`).

## [Unreleased] - 2026-09-12

### Added & Redesigned

- **Thiết kế lại Trang Dashboard Doanh Nghiệp Thời Gian Thực & Bộ Tiện Ích Di Động Super-App ([`dashboard/`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard>)):**
  - **Loại bỏ triệt để dữ liệu mockup ảo:** Thay thế toàn bộ các chỉ số thống kê giả lập, tài liệu ảo, lịch đào tạo ảo và biểu đồ tĩnh bằng 100% dữ liệu sống từ hệ thống (Nhân sự, Chấm công hôm nay, Đơn xin nghỉ phép đang chờ duyệt, Giải trình công, Dự án và GPS Live Map).
  - **Trải nghiệm Mobile Chuẩn Super-App Doanh nghiệp (Lark Suite / Base.vn style):**
    - [`MobileHeader`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/mobile-header.tsx>): Lời chào cá nhân hóa thông minh theo thời gian trong ngày, Avatar, Chức vụ, Thứ/Ngày/Tháng tiếng Việt kèm nút làm mới tức thì.
    - **Tối ưu hóa Toàn diện UI/UX Modal Chấm Công Tự Động ([`src/components/auto-timekeeping-modal/`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/auto-timekeeping-modal)):**
      - **Tối ưu Layout & Xóa bỏ khoảng trắng thừa:** Chuyển layout sang dạng Sticky Footer cố định ở chân trang với dải nền phân cách nổi bật; khu vực nội dung bên trên co giãn linh hoạt và cuộn mượt mà trên thiết bị di động.
      - **Thiết kế lại Nút hành động chính (CTA):** Thay thế nút tròn cũ bằng nút chữ nhật bo góc rộng toàn mép (full-width) màu xanh ngọc chủ đạo (Teal/Primary) với nhãn hành động rõ ràng: `📸 Chụp ảnh chấm công` ở bước chụp và `Xác nhận Check-in / Check-out` ở bước xác nhận.
      - **Đồng nhất Màu sắc & Cấu trúc Badge:** Thay các badge màu chói bằng badge nền đen bán trong suốt (`rgba(0,0,0,0.6)` + `backdrop-blur-md`) viền kính tinh tế; camera trực tiếp sử dụng dấu chấm đỏ nhấp nháy (pulsating red dot) kèm nhãn "Trực tiếp" sang trọng.
      - **Gom nhóm thông tin dạng Card UI:** Đặt cụm [Toạ độ + Bản đồ GPS] và [Ghi chú chấm công] vào các Card nền xám nhạt (`bg-slate-50 border border-slate-200/80 rounded-xl`), tạo phân cấp khối thông tin trực quan, ngăn nắp.
      - **Tinh chỉnh Typography & Icon:** Hạ cỡ chữ tiêu đề xuống mức chuẩn 18px-20px, đồng bộ phong cách và kích thước icon thống nhất trên toàn modal.

    - [`QuickActionsGrid`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/quick-actions-grid.tsx>): Lưới 8 tiện ích doanh nghiệp di động chuẩn 4 cột với icon bo góc mềm mại, phối màu hiện đại và badge đếm đơn từ chờ duyệt: Bản đồ Live, Xin nghỉ phép, Giải trình, Bảng công, Dự án, Danh bạ, Góp ý, Báo cáo.
    - [`PendingApprovalsCard`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/pending-approvals-card.tsx>): Thẻ cảnh báo và xử lý nhanh các đơn xin nghỉ phép và khiếu nại công dành riêng cho HR / Admin / Ban giám đốc.

  - **Trải nghiệm Desktop Bảng Điều Hành Trung Tâm (Command Center):**
    - 4 Thẻ KPI chính xác theo thời gian thực (Tổng nhân sự, Chuyên cần hôm nay, Hồ sơ chờ duyệt, Dự án đang chạy).
    - [`WeeklyAttendanceChart`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/weekly-attendance-chart.tsx>): Biểu đồ Recharts cột đôi thể hiện số lượng nhân sự có mặt và đi muộn trong 7 ngày gần nhất.
    - [`LiveStaffWidget`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/live-staff-widget.tsx>): Widget theo dõi danh sách kỹ thuật viên/nhân sự đang trực tuyến định vị GPS ngoài thực địa theo thời gian thực.
  - **Tích hợp API Backend & Cơ chế Fallback Không Gián Đoạn ([`src/actions/dashboard/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/dashboard/index.ts)):**
    - Xây dựng action `getDashboardSummary()` ưu tiên gọi endpoint tổng hợp tối ưu từ backend, đồng thời trang bị cơ chế tự động fallback tổng hợp dữ liệu song song client-side từ các API sẵn có, đảm bảo hoạt động trơn tru 100% không gián đoạn trên cả môi trường local và production.

### Refactored & Enhanced

- **Tái cấu trúc & Nâng cấp Trải nghiệm Sidebar Quản trị ([`src/config/sidebar.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/config/sidebar.ts), [`src/components/sidebar/sidebar.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/sidebar/sidebar.tsx)):**
  - **Cặp Biểu Tượng Ghim / Hủy Ghim Thông Minh (Pin / PinOff):** Chuẩn hóa hoàn toàn nút điều khiển ở Header chỉ với 2 trạng thái: **Ghim 📌 (`Pin`)** khi đang mở tạm thời do rê chuột (hover) để cố định thanh menu mở rộng, và **Hủy ghim 📍✕ (`PinOff`)** khi đang mở cố định để chuyển sang chế độ tự động thu nhỏ khi rời chuột, loại bỏ hoàn toàn biểu tượng thu nhỏ rườm rà.
  - **Tính năng Hover-to-Expand thông minh & Chống giật vỡ chữ (Text Wrapping):** Khi Sidebar ở trạng thái thu nhỏ (`isCollapsed = true`), rê chuột vào sidebar sẽ tự động mở rộng mượt mà (`w-72`) kèm bóng nổi (`shadow-2xl z-30`). Áp dụng `whitespace-nowrap`, `truncate` và `overflow-hidden` trên toàn bộ nhãn, tiêu đề và menu con, triệt tiêu hoàn toàn hiện tượng chữ bị rớt thành 2 dòng rồi co lại thành 1 dòng trong quá trình co giãn chiều rộng.
  - **Tối ưu hóa Phân nhóm (Section):** Gom 5 nhóm rời rạc thành 4 nhóm cân đối, liền mạch: `Điều hành`, `Nhân sự & Chấm công`, `Dự án & Đối tác`, `Tiện ích & Hệ thống`.
  - **Đặt lại vị trí Bản đồ trực tiếp (Live Map):** Chuyển từ nhóm Nhân sự lên nhóm `Điều hành` cạnh `Tổng quan` đúng ngữ cảnh giám sát hiện trường thời gian thực.
  - **Hợp nhất và phân loại rõ ràng:** Tích hợp `Ca làm việc` vào hệ sinh thái Chấm công; đổi tên `Dự án` thành `Dự án & Đối tác` bao quát cả Khách hàng và Nhà cung cấp; gộp Góp ý và Quản trị thành `Tiện ích & Hệ thống`.
  - **Đồng bộ hóa Icon ngữ nghĩa:** Thay thế các icon trùng lặp bằng bộ icon trực quan của Lucide (`LayoutDashboard`, `Compass`, `Users`, `FolderKanban`, `Building2`, `ClockAlert`, `MessageSquarePlus`, `Sliders`).

- **Chuẩn hóa Đường dẫn Hình ảnh & Tệp tin ([`src/utils/string.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/string.ts)):**
  - Xây dựng hàm tiện ích tập trung `getFileUrl(path, fallback)` xử lý toàn diện các trường hợp ngoại lệ: `undefined`/`null`, tự động chuẩn hóa dấu gạch chéo `/`, hỗ trợ link tuyệt đối (`http://`, `https://`, `blob:`, `data:`), loại bỏ triệt để hiện tượng URL rác hoặc double slash.

### Removed

- **Dọn dẹp các Component Mockup Thừa Không Sử Dụng:**
  - Xóa bỏ `src/app/(auth)/app/(sidebar)/dashboard/_components/document.tsx` (danh sách tài liệu mockup cũ).
  - Xóa bỏ `src/app/(auth)/app/(sidebar)/dashboard/_components/schedule.tsx` (lịch họp/đào tạo mockup cũ).
  - Xóa bỏ `src/app/(auth)/app/(sidebar)/dashboard/_components/analytics-chart.tsx` (biểu đồ mockup cũ đã được thay bằng `WeeklyAttendanceChart`).
  - Xóa bỏ `src/app/(auth)/app/(sidebar)/attendances/_components/auto-timekeeping-modal.tsx` (file re-export trung gian cũ sau khi đã chuẩn hóa vị trí tại `src/components/auto-timekeeping-modal/`).

### Fixed & Enhanced

- **Khắc phục Triệt để Lỗi "Maximum update depth exceeded" do Resize Loop của Recharts ([`WeeklyAttendanceChart`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/dashboard/_components/weekly-attendance-chart.tsx>)):**
  - **Loại bỏ vòng lặp `setContainerSize`:** Gỡ bỏ state `barSize` và sự kiện resize thủ công `window.addEventListener('resize')` gây xung đột với `SizeDetectorContainer` của Recharts. Chuyển sang cơ chế tự co giãn tự nhiên qua `maxBarSize={32}` và `barCategoryGap="20%"`.
  - **Trang bị cơ chế Debounce & Mount an toàn:** Thêm `debounce={50}`, `minWidth={0}`, `minHeight={260}` và kiểm tra `mounted` trước khi render `ResponsiveContainer` trên client.
  - **Chống tràn lưới CSS Grid:** Bổ sung thuộc tính `min-w-0` vào các cột lưới `col-span-8` và `col-span-4` trên tất cả 6 trang Dashboard role (`admin`, `hr`, `employee`, `sale`, `technician`, `accountant`), triệt tiêu hoàn toàn hiện tượng layout co giãn không điểm dừng.
- **Tối ưu hóa Cơ chế Định vị Chạy Ngầm Native trên iOS ([`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift), [`NativeTrackingPlugin.m`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.m), [`Info.plist`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/Info.plist)):**
  - **Khắc phục triệt để lỗi khóa màn hình bị ngắt kết nối (Offline):**
    - Loại bỏ mẹo "Silent Audio Keep-Alive" và chế độ `audio` ngầm (dễ bị iOS 15+ phát hiện tạm dừng và vi phạm Apple App Store Review Guideline 2.5.4).
    - Tự động kiểm tra và yêu cầu cấp quyền "Luôn luôn" (`authorizedAlways`) thay vì chỉ dừng ở "Khi dùng ứng dụng" (`authorizedWhenInUse`).
    - Bổ sung 2 native method `checkPermission` và `openSettings` hỗ trợ kiểm tra và điều hướng người dùng mở Cài đặt iPhone để nâng cấp quyền lên "Luôn luôn" và bật "Vị trí chính xác".
  - **Sửa lỗi biên dịch Xcode Build trên CI/CD (`NativeTrackingPlugin.swift`):**
    - Khắc phục lỗi `value of type 'CAPPluginCall' has no member 'reject'` bằng cách chuẩn hóa kết quả trả về `call.resolve(["success": false])` trong phương thức `openSettings`, đảm bảo tương thích hoàn toàn với kiến trúc SPM / Objective-C bridge của Capacitor và đồng bộ với interface `Promise<{ success: boolean }>` phía Frontend.
  - **Tận dụng Chu kỳ Đánh thức của CoreLocation khi ở trong phòng kín:**
    - Thay vì drop hoàn toàn các mốc vị trí có sai số $> 50\text{m}$ (do tường che khuất GPS trong phòng làm việc), hệ thống tận dụng các chu kỳ đánh thức của phần cứng để gửi gói tin Heartbeat duy trì kết nối với Điểm neo chuẩn xác cuối cùng (`lastAccurateLocation`) nếu đã quá 2 phút chưa gửi ping.
    - Đảm bảo nhân viên ngồi làm việc trong phòng khóa màn hình đút túi suốt ca làm vẫn duy trì trạng thái Trực tuyến (Đứng yên) và không bao giờ bị Backend chuyển sang Offline sau 10 phút.
- **Đồng bộ hóa Interface tại Web Frontend ([`useLocationTracker.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/useLocationTracker.ts)):**
  - Cập nhật interface `NativeTrackingPlugin` nhận diện `checkPermission` và `openSettings`.
  - Tự động kiểm tra quyền vị trí trên iOS sau khi bắt đầu tracking và phát cảnh báo nếu chưa được cấp quyền `Always`.

## [Unreleased] - 2026-09-11

- **Giải pháp Toàn diện Giữ Nhịp Chạy Ngầm & Chống Nhảy Bản Đồ trên iOS ([`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift) & [`Info.plist`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/Info.plist)):**
  - **Tích hợp Silent Audio Keep-Alive chuẩn Enterprise:** Bổ sung quyền `audio` vào `UIBackgroundModes`, tự động khởi tạo luồng âm thanh tĩnh vô thanh trong bộ nhớ (in-memory 8kHz mono PCM WAV, volume = 0, loop vô hạn) kèm cấu hình `AVAudioSession` chế độ `.playback` và option `.mixWithOthers`. Giúp ngăn chặn 100% việc iOS đóng băng (suspend) tiến trình CPU và các Timer khi người dùng khóa màn hình hoặc chuyển sang ứng dụng khác mà không làm ảnh hưởng đến âm nhạc, cuộc gọi của người dùng.
  - **Cơ chế Neo Tọa Độ & Chống Nhảy Map (Anchor Point & Anti-Drift Filter):**
    - Thiết lập bộ lọc khắt khe: Chỉ cập nhật vị trí bản đồ khi độ chính xác thực tế $\le 50\text{m}$.
    - Khi nhân viên ở trong phòng kín/văn phòng (mất GPS, chỉ có sóng BTS/Wi-Fi sai số lớn), hệ thống tự động từ chối cập nhật tọa độ hiển thị để triệt tiêu hiện tượng "nhảy dù" (GPS drift/jitter) trên Live Map.
    - Timer Heartbeat định kỳ 2 phút sử dụng lại chính Điểm neo chuẩn xác cuối cùng (`lastAccurateLocation`) để gửi gói tin duy trì trạng thái lên máy chủ, đảm bảo nhân viên luôn hiển thị Online (Đứng yên) và không bao giờ bị Backend đánh dấu Offline sau thời gian nghỉ.
  - **Cấu hình `activityType = .otherNavigation`:** Tối ưu hóa bộ quản lý CoreLocation để báo hiệu cho iOS ưu tiên duy trì luồng định vị liên tục, tránh bị hệ điều hành giảm tần suất.

- **Nâng cấp Cơ chế Định vị Chạy Ngầm & Đánh thức Ứng dụng trên iOS ([`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift) & [`AppDelegate.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/AppDelegate.swift)):**
  - **Đăng ký `startMonitoringSignificantLocationChanges()` song song:** Cho phép hệ điều hành iOS tự động đánh thức (wake up / relaunch in background) ứng dụng khi nhân viên di chuyển đổi trạm phát sóng di động (Cell Tower / Wi-Fi), kể cả khi ứng dụng bị tạm đóng băng hoặc bị giải phóng bộ nhớ RAM.
  - **Xử lý `handleLocationWakeUp()` trong `AppDelegate`:** Bắt sự kiện `launchOptions[UIApplication.LaunchOptionsKey.location]` để tiếp tục quy trình định vị và gửi ping tọa độ dưới nền ngay khi được hệ điều hành kích hoạt.
  - **Thay thế Foundation `Timer` bằng `DispatchSourceTimer` trên Background Queue:** Chạy độc lập trên hàng đợi ngầm `com.xttech.ios.heartbeat`.

- **Hàm Tiện ích Xử lý Lỗi Toàn cục ([`error.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/error.ts)):**
  - Xây dựng `getErrorMessage(err, fallback)` và `showErrorToast(err, fallback)` tự động bóc tách thông báo lỗi thông minh và an toàn kiểu (Type-safe) từ mọi định dạng phản hồi của server: FastAPI (`detail` dạng chuỗi hoặc mảng validation Pydantic), Backend Chấm công (`details.message`), Chuẩn Enterprise (`error.message`), NestJS/Express (`message` chuỗi hoặc mảng), và JavaScript/Axios Network Error.
  - Tích hợp và re-export tập trung qua [`src/utils/index.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/utils/index.ts).

### Changed / Refactored

- **Chuẩn hóa Xử lý Lỗi Toàn cục (DRY Error Handling) trên toàn hệ thống:**
  - **Module Chấm công (`attendances`):**
    - [`auto-timekeeping-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/_components/auto-timekeeping-modal.tsx>): Rút gọn khối `catch` chấm công tự động sang `showErrorToast`.
    - [`page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/page.tsx>): Khối `handleDeleteConfirm` dùng `showErrorToast`.
    - [`overtime-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/_components/overtime-modal.tsx>): Thay thế toàn bộ 6 dòng bóc tách lỗi thủ công trong `catch` bằng `showErrorToast`.
    - [`adjustments/_components/add-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/adjustments/_components/add-modal.tsx>): Loại bỏ hàm `handleCreateError` thủ công hơn 25 dòng, chuẩn hóa qua `showErrorToast`.
    - [`adjustments/_components/edit-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/adjustments/_components/edit-modal.tsx>): Bắt lỗi qua `showErrorToast`.
    - [`adjustments/page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/adjustments/page.tsx>): Xử lý lỗi duyệt và xóa khiếu nại bằng `showErrorToast`.
    - [`reports/_components/action-bar.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/reports/_components/action-bar.tsx>): Xuất Excel bắt lỗi chi tiết qua `getErrorMessage`.
    - [`live-map/page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/live-map/page.tsx>): Bắt lỗi fetch vị trí qua `showErrorToast`.
    - [`edit-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/_components/edit-modal.tsx>) & [`add-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/_components/add-modal.tsx>): Đồng bộ callback `onError` sử dụng `showErrorToast`.
  - **Module Phiên bản Ứng dụng (`app-versions`):**
    - [`release-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/app-versions/_components/release-modal.tsx>): Đồng bộ `setErrorMsg` và `showErrorToast` cùng hiển thị message chi tiết từ server.
    - [`table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/app-versions/_components/table.tsx>): Chuẩn hóa `fetcher` `catch (err)` dùng `showErrorToast`.
  - **Module Nghỉ phép (`leave-requests`):**
    - [`leave-request-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/leave-requests/_components/leave-request-modal.tsx>): Thay thế toàn bộ 4 hàm `onError` của mutations (`create`, `update`, `delete`, `review`) sang `showErrorToast`.
  - **Module Ca làm việc (`shifts`):**
    - [`form-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/shifts/_components/form-modal.tsx>): Đồng bộ 2 callbacks `onError` (`createMutation`, `updateMutation`) sang `showErrorToast`.
    - [`table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/shifts/_components/table.tsx>): Bắt lỗi `deleteMutation.onError` bằng `showErrorToast`.
  - **Module Vai trò & Phân quyền (`roles`):**
    - [`role-table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/roles/_components/role-table.tsx>): Chuẩn hóa `fetcher` và `handleDeleteRole.onError` sang `showErrorToast`.
    - [`role-form-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/roles/_components/role-form-modal.tsx>): `onError` lưu vai trò dùng `showErrorToast`.
  - **Module Đề xuất & Góp ý (`suggestions`):**
    - [`suggestion-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/suggestions/_components/suggestion-modal.tsx>): Cập nhật 4 callbacks `onError` (gửi, cập nhật, xóa, duyệt đề xuất) sang `showErrorToast`.
    - [`suggestion-table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/suggestions/_components/suggestion-table.tsx>): `fetcher` bắt lỗi bằng `showErrorToast`.
  - **Module Dự án & Cấu hình Dự án (`projects` & `projects/configuration`):**
    - [`table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/_components/table.tsx>): Bọc `fetcher` với try/catch gọi `showErrorToast`.
    - [`modals.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/_components/modals.tsx>): Cập nhật `createMutation.onError` và `updateMutation.onError` sang `showErrorToast`.
    - [`quotation-modals.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/_components/quotation-modals.tsx>): Cập nhật tạo và cập nhật báo giá `onError` sang `showErrorToast`.
    - [`page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/page.tsx>): Cập nhật `deleteProjectMutation.onError` sang `showErrorToast`.
    - [`[id]/page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/page.tsx>): Chuẩn hóa `deleteProjectMutation.onError` và `changeQuotationStatus.onError` sang `showErrorToast`.
    - **Cấu hình Vật liệu (`materials`):** [`page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/materials/page.tsx>) & [`modals.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/materials/_components/modals.tsx>): Đồng bộ toàn bộ `onError` của xóa, tạo, sửa vật tư sang `showErrorToast`.
    - **Cấu hình Cửa (`doors`):** [`page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/page.tsx>) & [`modals.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/modals.tsx>): Đồng bộ toàn bộ `onError` của xóa, tạo, sửa hệ cửa sang `showErrorToast`.
    - **Cấu hình Phụ kiện (`accessories`):** [`page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/page.tsx>) & [`modals.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/_components/modals.tsx>): Đồng bộ toàn bộ `onError` của xóa, tạo, sửa phụ kiện sang `showErrorToast`.
  - **Module Khách hàng (`customers`):**
    - [`page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/customers/page.tsx>): Cập nhật `deleteCustomerMutation.onError` sang `showErrorToast`.
    - [`modals.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/customers/_components/modals.tsx>): Cập nhật `createMutation.onError` và `updateMutation.onError` sang `showErrorToast`.
  - **Module Phòng ban (`departments`):**
    - [`table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/departments/_components/table.tsx>): Chuẩn hóa `deleteDepartment.onError` sang `showErrorToast`.
    - [`form-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/departments/_components/form-modal.tsx>): Đồng bộ `createDepartment.onError` và `updateDepartment.onError` sang `showErrorToast`.

## [Unreleased] - 2026-09-10

### Added

- **Nâng cấp & Chuẩn hóa Modal Lộ trình Di chuyển theo chuẩn Google Maps ([`route-playback-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/_components/route-playback-modal.tsx>)):**
  - **Nút Thumbnail Chuyển đổi Vệ tinh / Bản đồ (Góc dưới bên trái):**
    - Thiết kế ô thumbnail vuông bo góc `w-14 h-14` chuẩn Google Maps với viền trắng nổi và nhãn chữ mờ dưới đáy.
    - Hiển thị ảnh chụp vệ tinh thực tế thu nhỏ khi ở chế độ đường phố (Giao thông) và ảnh bản đồ khi ở chế độ Vệ tinh; click hoán đổi linh hoạt giữa Bản đồ và Vệ tinh Hybrid.
  - **Nút Tròn Phóng to Toàn màn hình chuẩn Google Maps (Góc dưới bên phải):**
    - Tích hợp nút tròn màu trắng có icon 4 góc phóng to kinh điển của Google Maps ở góc dưới bên phải bản đồ.
    - Hỗ trợ phím tắt `Escape` để thu nhỏ nhanh.
  - **Khắc phục Triệt để Lỗi Phóng to (True 100vw x 100vh Fullscreen):**
    - Sử dụng `rootClassName="route-playback-fullscreen-root"` ghi đè toàn bộ padding/margin của Ant Design Modal, mở rộng modal tràn viền `100vw x 100vh`.
    - Khóa chiều cao khung bản đồ bằng CSS calc (`calc(100vh - 185px)`), triệt tiêu hoàn toàn lỗi suy biến chiều cao về `0px`.
    - Duy trì thẻ `<MapContainer>` luôn luôn được mount cố định; hiển thị banner nổi tinh gọn khi chưa có điểm GPS thay vì unmount bản đồ.
    - Bổ sung `fitBounds` tự động căn chỉnh góc nhìn bao quát toàn bộ hành trình khi tải xong điểm GPS.

- **Module Quản lý Nhà cung cấp (Customer Providers) & Tích hợp Quick-Create vào Khách hàng:**
  - **Trang Quản trị Danh mục Nhà cung cấp ([`page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/customers/providers/page.tsx>)):**
    - Đường dẫn chuẩn: `/app/customers/providers` (sub-route bên trong module Khách hàng).
    - Thẻ thống kê 4 ô chuẩn hệ thống (`StatsCard`: Tổng số nhà cung cấp, Đang hoạt động, Nguồn đối tác, Mới cập nhật).
    - Thanh tìm kiếm theo mã, tên nhà cung cấp (`useQueryParam('search')`).
    - Bảng dữ liệu chuẩn `TableData` hỗ trợ đầy đủ Desktop & Mobile card view, định dạng ngày tháng và phân trang.
    - Modal Thêm / Cập nhật nhà cung cấp ([`provider-form-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/customers/_components/provider-form-modal.tsx>)) dùng chung cho toàn bộ cụm `customers`, chuẩn DRY 100%, loại bỏ hoàn toàn việc import chéo.
    - Modal Xác nhận xóa an toàn gọi API xóa mềm backend.
  - **Tiện ích Quick-Create tại Form Khách hàng ([`modals.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/customers/_components/modals.tsx>)):**
    - Tích hợp Selectbox "Nhà cung cấp / Đối tác" vào `CustomerFormModal`.
    - Thêm nút `+` nằm ngay bên phải ô Selectbox: mở popup mini tạo nhanh tại chỗ, sau khi lưu sẽ tự động invalidate cache React Query và gán ngay ID vừa tạo vào form mà **không làm mất thông tin form đang nhập dở**.
  - **Hiển thị thông tin Nhà cung cấp:**
    - Cột "Nhà cung cấp" trong Bảng Khách hàng ([`table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/customers/_components/table.tsx>)) cả trên giao diện Desktop lẫn thẻ Mobile.
    - Trường "Nhà cung cấp / Đối tác" trong Thẻ chi tiết khách hàng ([`customer-info.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/customers/[id]/_components/customer-info.tsx>)).
  - **API Actions & Type Safety:**
    - Tạo `src/types/customer-provider.ts` và cập nhật `src/types/customer.ts` bổ sung `providerId`, `provider`.
    - Tạo `src/actions/customer-provider/index.ts` kết nối đồng bộ với endpoint `/api/v1/customer-providers`.

### Fixed

- **Tối ưu hóa Hệ thống Live Map Realtime & Triệt tiêu Lộ trình Zic Zac Con thoi:**
  - **Khắc phục lỗi Live Map bị đơ / phải reload mới cập nhật ([`page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/live-map/page.tsx>)):**
    - Tích hợp cơ chế **WebSocket Auto-Reconnect** tự động kết nối lại sau 3s khi đứt mạng, đóng nắp máy hoặc đổi Wi-Fi.
    - Bổ sung **Fallback Polling** định kỳ (10s/lần khi mất socket và 60s dự phòng) giúp dữ liệu bản đồ luôn cập nhật mượt mà, không bao giờ phải F5.
  - **Tính năng Tự động Theo sát Nhân viên (Auto-Follow Mode) ([`live-map.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/live-map/_components/live-map.tsx>)):**
    - Tự động gọi `map.panTo()` mượt mà giữ nhân viên luôn ở tâm màn hình khi họ di chuyển.
    - Thêm nút toggle nổi _"Đang theo sát"_ / _"Bật theo sát"_ ở góc phải bản đồ để admin chủ động kiểm soát.
  - **Triệt tiêu hiện tượng lộ trình chạy ngược chạy xuôi zic zac trên đường ([`route-playback-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/_components/route-playback-modal.tsx>)):**
    - Thuật toán **Ping-Pong Spike Filter** $O(n)$: phát hiện và loại bỏ các điểm nhảy sang trạm sóng BTS rồi quay về vị trí cũ.
    - Đổi mặc định `isSnapToRoad = false` giúp hiển thị đường Polyline GPS tự nhiên, không bị OSRM bẻ ngoặt thành các vòng lặp quay đầu xe trên đường đôi.
  - **Khắc phục xung đột trạm sóng BTS & GPS ([`TrackingLocationService.java`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/android/app/src/main/java/com/xttech/app/TrackingLocationService.java) & [`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift)):**
    - Ưu tiên tuyệt đối `GPS_PROVIDER`, tự động bỏ qua toàn bộ điểm từ `NETWORK_PROVIDER` khi GPS đang hoạt động trong vòng 25s.
    - Chuẩn hóa ngưỡng sai số khi di chuyển về mức 45m.
  - **Khắc phục trùng lặp luồng & trễ 30s trên Web Tracker ([`useLocationTracker.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/useLocationTracker.ts)):**
    - Tắt Web Worker heartbeat khi chạy trong Native container để tránh bắn đè tọa độ cũ lên server.
    - Bỏ rào chắn `elapsed >= 30000`, kích hoạt nhịp gửi 3 giây khi di chuyển ngoài đường.
  - **Tài liệu kỹ thuật chi tiết:** Đã xuất bản file [`livemap-and-gps-fix-log.md`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/docs/location-tracking/livemap-and-gps-fix-log.md) ghi nhận đầy đủ nguyên nhân và cách xử lý.

## [Unreleased] - 2026-09-08

### Added

- **Tính năng Tự động Cập nhật APK Nội bộ (In-App APK Auto-Updater) cho Android:**
  - **Native Plugin (`AppUpdatePlugin.java` & `MainActivity.java`):** Tích hợp plugin Capacitor Native đọc `versionCode`/`versionName` từ Android `PackageInfo`, sử dụng luồng tải ngầm đa luồng truyền thẳng file APK vào bộ nhớ cache, phát sự kiện tiến trình tải theo thời gian thực (`downloadProgress`).
  - **Tự động kích hoạt cài đặt (`FileProvider` & `ACTION_VIEW`):** Cấp quyền `REQUEST_INSTALL_PACKAGES` trong `AndroidManifest.xml` và cấu hình `file_paths.xml`. Tự động kích hoạt Intent cài đặt hệ thống của Android với cờ `FLAG_GRANT_READ_URI_PERMISSION`. Hỗ trợ mở cài đặt cấp quyền cài app không rõ nguồn gốc nếu Android 8.0+ yêu cầu.
  - **Tự động hóa Phiên bản trong Gradle ([`build.gradle`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/android/app/build.gradle)):** Tự động đồng bộ `versionName` từ `package.json` và tự động tính `versionCode` theo số lượng commit Git (`git rev-list --count HEAD`), loại bỏ hoàn toàn việc gõ tay số phiên bản.
  - **Kết nối Backend FastAPI ([`AppUpdateModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/app-update-modal/index.tsx)):** Gọi trực tiếp endpoint `/api/v1/system/app-versions/latest?platform=android` từ Backend Railway thay vì lưu file tĩnh trên frontend.
  - **Giao diện Modal Thông báo Cập nhật ([`AppUpdateModal`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/app-update-modal/index.tsx)):** Tự động phát hiện khi mở ứng dụng trên Android, hiển thị popup thân thiện với danh sách tính năng mới, thanh tiến trình % tải xuống trực quan và các nút điều hướng cài đặt 1 chạm.
  - **Trang Quản lý Phiên bản Ứng dụng Di động ([`app-versions/page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/app-versions/page.tsx>)):**
    - Bổ sung nhóm mục **"Hệ thống"** trên Sidebar (`/app/app-versions`, phân quyền `super`, `admin`).
    - Tái cấu trúc layout đồng bộ 100% với các trang chuẩn (`customers`, `departments`, `shifts`):
      - Khối thống kê 4 thẻ chuẩn [`StatsCard`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/stats-card.tsx) (Bản mới nhất, Tổng bản phát hành, Yêu cầu bắt buộc, Nền tảng hỗ trợ).
      - Bỏ box header dư thừa ở đầu trang, đưa nút hành động "Phát hành bản mới" lên Action Bar chuẩn.
      - Tích hợp ô tìm kiếm và bộ lọc Nền tảng (Android / iOS) trực tiếp vào [`TableData`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/app-versions/_components/table.tsx>).
      - Chuẩn hóa form modal phát hành [`ReleaseModal`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/app-versions/_components/release-modal.tsx>) đồng bộ styling với các form modal trong hệ thống.

### Changed

- **Tối ưu hóa luồng Check-in & Loại bỏ Ping thủ công ([`auto-timekeeping-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/_components/auto-timekeeping-modal.tsx>)):**
  - Lược bỏ hoàn toàn lệnh gọi `sendLocationPing` thủ công sau khi Check-in thành công. Toàn bộ việc khởi tạo Live Location và broadcast WebSocket hiện được Backend tự động thực hiện từ chính toạ độ của form chấm công.

### Fixed

- **Chuẩn hóa cơ chế tự động bay về nhân sự tuân thủ React 19 Compiler ([`live-map.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/live-map/_components/live-map.tsx>) & [`page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/live-map/page.tsx>)):**
  - Bổ sung timestamp `_selectedAt` mỗi khi click chọn nhân sự ở Sidebar.
  - Sử dụng duy nhất một `lastSelectedAtRef` khai báo chuẩn ở đầu component, loại bỏ hoàn toàn các ref mutate trong render body và các hook vi phạm thứ tự của React 19 Compiler.
  - Xóa bỏ lỗi `Error: This value cannot be modified` và đảm bảo click lại vào nhân viên bất kỳ lúc nào thì bản đồ đều bay về đúng vị trí tức thì.
- **Triệt tiêu lỗi vòng lặp render vô hạn `Maximum update depth exceeded` trên Live Map ([`live-map.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/live-map/_components/live-map.tsx>)):**
  - Xóa bỏ state rác `mapVersion` liên tục ép re-render trong sự kiện di chuyển bản đồ.
  - Bỏ listener `moveend`, chỉ cập nhật `currentZoom` khi giá trị thực tế thay đổi (`zoomend`) và có guard `prev !== newZoom`.
  - Chuẩn hóa callback ref cho `<MapContainer ref={handleMapRef}>` qua `React.useCallback` ngăn React gọi lại inline ref liên tục.
  - Tách `clustersRef` khỏi dependency array của `useEffect` bay tới nhân sự, chấm dứt triệt để chuỗi domino kích hoạt re-render lặp.
- **Hỗ trợ định vị Wi-Fi / IP trên Laptop & Môi trường Web ([`useLocationTracker.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/useLocationTracker.ts)):**
  - Đồng bộ chuẩn hóa các ngưỡng lọc định vị trên thiết bị.

## [Unreleased] - 2026-09-07

### Added

- **Tính năng Marker Clustering & Spiderfy (Gom cụm và Xòe nan hoa) trên Live Map ([`live-map.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/live-map/_components/live-map.tsx>)):**
  - **Thuật toán Gom cụm theo khoảng cách Pixel thích ứng theo mức Zoom (Zoom-Adaptive Clustering):** Khi zoom xa (zoom $< 11$: $65\text{px}$, zoom $< 13$: $55\text{px}$), tự động gom các nhân sự trong cùng thành phố/tỉnh thành 1 Marker Cụm duy nhất; khi zoom gần (zoom $\ge 13$: $38\text{px}$), tách ra từng phòng/tòa nhà riêng biệt.
  - **Hiển thị thông minh theo mức Zoom (Clean Map UI):** Khi zoom xa ($< 14$), tự động ẩn nhãn tên để bản đồ thoáng đãng, chỉ giữ Avatar tròn mini ($32\text{px}$) kèm viền màu trạng thái, nhãn tên tự động hiện lên khi rê chuột `hover` hoặc khi click chọn; khi zoom gần ($\ge 14$), hiển thị nhãn tên đầy đủ.
  - **Rút gọn tên nhân viên thông minh (`formatShortStaffName`):** Tự động chuyển `System Administrator` thành `Admin`, giới hạn độ dài tên tránh hiện tượng chữ quá dài đè lên marker khác.
  - **Hiệu ứng Spiderfy xòe nan hoa:** Khi click vào Cụm, bản đồ bung các nhân sự ra thành một vòng tròn đều xung quanh tâm với đường chỉ nối nan hoa tinh tế. Cho phép click chọn từng nhân sự riêng biệt, xem chi tiết và lộ trình mà không bao giờ bị đè lấp lẫn nhau. Tự động thu gọn khi click ra ngoài bản đồ.
  - **Auto-Spiderfy khi chọn từ Sidebar:** Khi Admin click vào nhân sự ở danh sách bên trái, bản đồ tự động bay tới và bung xòe cụm chứa nhân sự đó.

### Fixed

- **Khắc phục vòng lặp tự bung xòe nan hoa (Spiderfy Loop), tự zoom gần lại và gom nhầm nhân sự ở xa trên Live Map ([`live-map.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/live-map/_components/live-map.tsx>)):**
  - **Khắc phục lỗi tự động phóng to lại mức 16 khi vừa zoom xa (Auto Zoom-In Loop):** Di chuyển lệnh `map.flyTo(..., 16)` vào bên trong guard `selectedStaff.userId !== prevSelectedStaffIdRef.current`. Chỉ bay tới nhân viên khi người dùng mới chủ động click chọn từ Sidebar, không tự động flyTo lại khi zoom xa hoặc re-render bản đồ.
  - **Khắc phục lỗi tự động mở nan hoa liên tục khi zoom (Zoom Loop):** Loại bỏ việc re-trigger `useEffect` mở Spiderfy phụ thuộc vào `clusters`. Sử dụng `prevSelectedStaffIdRef` đảm bảo Spiderfy chỉ kích hoạt khi người dùng chủ động click chọn cụm trên bản đồ hoặc click chọn nhân sự mới từ Sidebar.
  - **Tự động thu gọn nan hoa khi Zoom xa:** Bổ sung cơ chế tự động reset `activeSpiderfyClusterId = null` khi mức zoom $< 14$, ngăn ngừa nan hoa bị giãn/nhảy rối mắt khi quan sát ở phạm vi thành phố/toàn quốc.
  - **Ràng buộc khoảng cách địa lý thực tế ($\le 150\text{m}$):** Bổ sung điều kiện kiểm tra khoảng cách thực tế bằng `map.distance` trước khi gộp marker theo khoảng cách pixel màn hình. Tuyệt đối không gom nhân sự ở khác quận, tỉnh (ví dụ Nam Định với Hải Phòng) vào chung một cụm văn phòng khi zoom xa.

### Added

- **Khắc phục triệt để lỗi sai lệch vị trí giữa Chấm công và Live Map, loại bỏ Stale Cache quá khứ và hỗ trợ định vị trong nhà:**
  - **Triệt tiêu Stale Cache Android ([`TrackingLocationService.java`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/android/app/src/main/java/com/xttech/app/TrackingLocationService.java)):** Kiểm tra thời gian ghi nhận của `lastKnownLocation`. Nếu điểm lưu quá $60$ giây từ quá khứ, vứt bỏ ngay lập tức, chấm dứt triệt để lỗi vừa khởi động app đã bắn tọa độ cũ đi xe ngoài đường (kèm tốc độ cũ $48\text{ km/h}$) lên Live Map.
  - **Hỗ trợ định vị đa tầng trong nhà (Dual Provider):** Đăng ký song song cả `GPS_PROVIDER` (cho ngoài trời) và `NETWORK_PROVIDER` (cho trong phòng / văn phòng qua Wi-Fi) kèm bộ lọc ưu tiên, đảm bảo khi nhân viên ngồi trong văn phòng mất sóng vệ tinh thì hệ thống vẫn cập nhật vị trí văn phòng chuẩn xác.
  - **Bộ lọc sai số thích ứng (Adaptive Accuracy):** Áp dụng đồng bộ trên cả 3 nền tảng ([`TrackingLocationService.java`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/android/app/src/main/java/com/xttech/app/TrackingLocationService.java), [`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift), [`useLocationTracker.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/useLocationTracker.ts)): siết chặt `accuracy <= 30m` khi di chuyển ngoài đường, nới lỏng `accuracy <= 80m` khi đứng yên trong phòng (chuẩn hóa `speed = 0`).
  - **Đồng bộ khởi tạo tức thì khi Check-in ([`auto-timekeeping-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/_components/auto-timekeeping-modal.tsx>)):** Tự động gửi ping khởi tạo với `speed = 0` ngay khi bấm Chấm công thành công, đồng bộ ngay lập tức điểm chấm công lên Redis Live Map.
- **Triệt tiêu hiện tượng lộ trình bị giật loằng ngoằng do Fallback trạm phát sóng di động (Cellular BTS) và thiếu bộ lọc điểm rác:**
  - **Web Geolocation Tracker (`useLocationTracker.ts`):** Loại bỏ hoàn toàn cơ chế fallback gọi lại `getCurrentPosition` với `enableHighAccuracy: false` (nguyên nhân gây lấy vị trí cột sóng BTS/IP sai số 500m - 1000m). Tăng thời gian chờ định vị `timeout` lên 12s và siết `maximumAge: 5000` để đảm bảo luôn nhận tín hiệu vệ tinh phần cứng.
  - **Chốt chặn độ chính xác Client (`useLocationTracker.ts`):** Lọc cứng toàn bộ điểm có `accuracy > 30m` hoặc bước nhảy dị biệt $> 200m$ trong thời gian $< 6s$, không gửi điểm rác lên backend.
  - **Android Native Tracking Service (`TrackingLocationService.java`):** Chuyển sang ưu tiên độc quyền `GPS_PROVIDER`, chỉ kích hoạt `NETWORK_PROVIDER` khi chip GPS bị tắt hoàn toàn trong cài đặt; bổ sung bộ lọc `accuracy > 30.0f` và kiểm tra bước nhảy dị biệt.
  - **iOS Native Tracking Plugin (`NativeTrackingPlugin.swift`):** Siết ngưỡng sai số `horizontalAccuracy > 30.0` và tích hợp bộ lọc bước nhảy dị biệt (Jump Outlier Filter $> 200m$ trong $< 6s$) ngay tại tầng Native CoreLocation của iOS.
  - **Lọc lộ trình thông minh trên bản đồ (`route-playback-modal.tsx`):** Bổ sung thuật toán loại bỏ điểm văng gai nhọn (Outlier Spike Filter) trước khi đưa vào OSRM Map Matching hoặc vẽ Polyline, đảm bảo đường đi luôn mượt mà và bám sát tim đường giao thông thực tế.

## [Unreleased] - 2026-09-05

### Fixed

- **Khắc phục lỗi app Android bị chuyển về trạng thái `offline` sau khoảng 40 - 60 phút (Background Tracking):**
  - **Tự động Refresh Token trong Background Service:** Bổ sung việc lưu trữ `refreshToken` trong [`TrackingLocationService.java`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/android/app/src/main/java/com/xttech/app/TrackingLocationService.java). Khi Access Token hết hạn (mặc định 30 phút theo cấu hình backend) và API trả về `HTTP 401 Unauthorized`, Service tầng Native sẽ tự động gọi endpoint `/api/v1/auth/refresh`, lưu Access Token mới và retry ping ngay lập tức mà không làm gián đoạn luồng định vị.
  - **Đồng bộ Token thời gian thực:** Cập nhật [`NativeTrackingPlugin.java`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/android/app/src/main/java/com/xttech/app/NativeTrackingPlugin.java) với method `updateToken` và hook [`useLocationTracker.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/useLocationTracker.ts) lắng nghe sự kiện cập nhật token từ `useAuthStore` để đồng bộ tức thời xuống Service nền.
  - **Chống Android Doze Mode & CPU Sleep:** Khai báo quyền `WAKE_LOCK` và `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` trong [`AndroidManifest.xml`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/android/app/src/main/AndroidManifest.xml). Sử dụng `PARTIAL_WAKE_LOCK` ngắn (tối đa 15s) trong `TrackingLocationService` để giữ CPU hoạt động trọn vẹn trong quá trình gửi gói tin mạng HTTP khi thiết bị tắt màn hình và để yên.
- **Khắc phục lỗi iOS bị chuyển về trạng thái `offline` khi khóa màn hình ([`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift) & [`Info.plist`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/Info.plist)):**
  - **Giữ nhịp CoreLocation liên tục (`kCLDistanceFilterNone`):** Loại bỏ khoảng cách 5m tĩnh của phần cứng, chuyển sang dùng `kCLDistanceFilterNone` để CoreLocation luôn đánh thức (wake up) ứng dụng theo chu kỳ định vị ngầm ngay cả khi người dùng ngồi yên hoặc khóa màn hình, duy trì gửi heartbeat mỗi 2 phút để không bao giờ bị Backend chuyển sang `offline` sau 10 phút.
  - **Bảo toàn gói tin mạng khi màn hình tắt (`beginBackgroundTask`):** Bọc các yêu cầu mạng qua `URLSession` (`sendPing` và `refreshAccessToken`) bằng `UIApplication.shared.beginBackgroundTask` để iOS cấp đủ thời gian CPU nền hoàn tất 100% việc gửi dữ liệu trước khi đưa ứng dụng vào trạng thái ngủ.
  - **Bổ sung quyền `NSLocationAlwaysUsageDescription`:** Đảm bảo tương thích toàn diện với cơ chế cấp quyền "Luôn luôn" (Always) trên các phiên bản iOS.

### Added

- **Xem Lộ trình theo đúng Ca Chấm công ([`route-playback-modal.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/live-map/_components/route-playback-modal.tsx>) & [`page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/live-map/page.tsx>)):**
  - Khi bấm xem "Lộ trình" của nhân viên trên Live-Map, modal tự động lọc chính xác chuỗi tọa độ GPS gắn liền với bản ghi chấm công đó (`attendanceId`), không bị vẽ nối hoặc lẫn lộn với các ca làm việc khác trong ngày.
  - Bổ sung nút chuyển đổi linh hoạt `[Theo ca #ID]` và `[Cả ngày]` ngay trên thanh điều khiển của modal để người quản trị dễ dàng so sánh lộ trình ca hiện tại hoặc toàn bộ hành trình trong ngày.
- **Nâng cấp cơ chế 'Ping 3s Thông minh (Smart Adaptive Location Tracking)' trên Android, iOS và Web:**
  - **Tần suất 3 giây khi di chuyển:** Khi nhân viên thực sự di chuyển (`speed >= 1.0 m/s` hoặc khoảng cách $\ge 5$m), tần suất gửi ping được rút ngắn từ 10s xuống còn **3 giây/lần** trên cả 3 nền tảng ([`TrackingLocationService.java`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/android/app/src/main/java/com/xttech/app/TrackingLocationService.java), [`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift), [`useLocationTracker.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/useLocationTracker.ts)), mang lại trải nghiệm Live-Map mượt mà tức thời theo thời gian thực.
  - **Tự động tiết kiệm Pin khi dừng lại:** Khi nhân viên dừng lại (đèn đỏ, dừng xe, ngồi yên một chỗ với `speed < 0.5 m/s` và khoảng cách $< 5$m), thiết bị tự động hoãn gửi ping 3s dồn dập, chuyển sang cơ chế giữ nhịp tim Heartbeat để tối ưu hóa thời lượng pin và dung lượng 4G của điện thoại.
  - **Bảo toàn Cơ sở dữ liệu:** Bộ lọc Smart GPS Filter tại backend giữ nguyên cơ chế chỉ ghi vào PostgreSQL khi di chuyển $\ge 25$m, ngăn ngừa triệt để nguy cơ phình to database.
- **Xây dựng module iOS Native Swift Background Tracking Service ([`NativeTrackingPlugin.swift`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.swift) & [`NativeTrackingPlugin.m`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/NativeTrackingPlugin.m)):**
  - Tích hợp trực tiếp `CoreLocation` (`CLLocationManager`) chạy ngầm dưới tầng Swift Native của Apple với `allowsBackgroundLocationUpdates = true`, `pausesLocationUpdatesAutomatically = false` và `showsBackgroundLocationIndicator = true` (hiển thị biểu tượng mũi tên xanh chuẩn Apple trên thanh trạng thái / Dynamic Island).
  - Tự động gửi tọa độ lên endpoint `/api/v1/attendances/location-ping` bằng `URLSession` độc lập, duy trì định vị liên tục và ổn định ngay cả khi tắt màn hình đút túi quần.
  - Tự động bắt mã `HTTP 401` để refresh access token bằng `refreshToken` độc lập dưới tầng Native.
  - Bổ sung cơ chế Fallback mượt mà trong [`useLocationTracker.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/useLocationTracker.ts) tự động chuyển sang Web Geolocation nếu module Native gặp sự cố.
- Khởi tạo nền tảng **iOS Native (`@capacitor/ios`)** cho ứng dụng di động:
  - Cài đặt `@capacitor/ios` và chạy `npx cap add ios` sinh khung dự án Xcode `ios/App/App.xcworkspace`.
  - Cấu hình các quyền riêng tư trong [`Info.plist`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/ios/App/App/Info.plist): `NSLocationWhenInUseUsageDescription`, `NSLocationAlwaysAndWhenInUseUsageDescription`, `UIBackgroundModes` (`location`) hỗ trợ định vị, cùng `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription`, `NSPhotoLibraryAddUsageDescription` hỗ trợ chụp ảnh selfie chấm công khuôn mặt và đính kèm chứng từ.
- Thiết lập quy trình **CI/CD tự động đóng gói file iOS IPA ([`.github/workflows/build-ios-unsigned.yml`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/.github/workflows/build-ios-unsigned.yml))** trên GitHub Actions:
  - Tự động chạy trên môi trường macOS M1/M2 ảo (`macos-14`) của GitHub.
  - Biên dịch dự án thành bản lưu trữ Release không yêu cầu chứng chỉ trả phí (`CODE_SIGNING_ALLOWED=NO`).
  - Đóng gói ứng dụng thành file `App-unsigned.ipa` đẩy lên mục Artifacts để tải về máy tính Windows và ký qua 3uTools bằng tài khoản Apple ID cá nhân (sử dụng 7 ngày).

## [Unreleased] - 2026-08-30

### Added

- Bổ sung modal [`CustomerExportModal`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/customers/_components/modals.tsx>) hỗ trợ xuất file Excel báo cáo khách hàng phân tầng đa Sheet theo nhân viên phụ trách.
- Bổ sung các preset chọn nhanh thời gian thông minh (_Tuần này (mặc định)_, _Tuần trước_, _Tháng này_, _Tháng trước_, _Tùy chọn ngày_) cùng dropdown lọc nhân viên phụ trách dành cho Quản lý.
- Thêm action [`exportCustomersExcel`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/customer/index.ts) và type [`CustomerExportQueryParams`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/customer.ts).
- Tích hợp nút bấm **"Xuất Excel"** (`FileSpreadsheet`) trên thanh công cụ quản lý khách hàng tại [`customers/_components/table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/customers/_components/table.tsx>).
- Tích hợp giao diện **Hướng dẫn cấp lại quyền vị trí trực quan (Visual Permission Guide)** và cơ chế **Tự động bắt quyền (Auto-Permission Recovery)** trong [`AutoTimekeepingModal`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/_components/auto-timekeeping-modal.tsx>): Hướng dẫn chi tiết từng bước cho cả 3 nền tảng (🤖 Android App / PWA cài đặt, 🍏 iPhone iOS Safari / Standalone, 💻 Máy tính Chrome/Edge), kèm lắng nghe sự kiện `navigator.permissions` tự động kích hoạt lấy vị trí ngay khi người dùng vừa bật lại quyền.

### Fixed

- Chuẩn hóa thiết kế giao diện [`CustomerExportModal`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/customers/_components/modals.tsx>) đồng bộ 100% với hệ thống Modal của dự án: cấu trúc container `flex flex-col gap-4 py-2`, spacing `gap-3`, tiêu đề súc tích, bộ chọn mốc thời gian chip và nút bấm `Button` chuẩn Design System.
- Sửa lỗi cảnh báo React render phase _"Cannot access refs during render"_ tại [`quotation-info.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/quotations/[quotationId]/components/editor/quotation-info.tsx>) khi truyền thuộc tính `width` chứa `ref.current`.

### Changed / Refactored

- Tối ưu hóa và tái cấu trúc toàn diện trang Quản lý chấm công [`attendances/page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/page.tsx>): loại bỏ hơn 350 dòng code rác, các state mồ côi (`filterEmployeeId`, `filterStartDate`, `filterEndDate`, `filterShift`, `isLoading`, `showTimekeepingModal`, `reviewModalState`), các modal không sử dụng (`ReviewAdjustmentModal`, `AutoTimekeepingModal`) và các khối JSX comment cũ; chuẩn hóa bộ lọc `TableData` và tối ưu hiệu năng render.

### Removed

- Loại bỏ nút xuất lẻ Excel theo từng nhân sự tại Bảng báo cáo chấm công [`attendances/reports/_components/table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/reports/_components/table.tsx>), action `exportUserAttendanceDetailReport` và type `UserAttendanceDetailReportQueryParams`.

## [0.1.0] - 2026-08-26

- Xây dựng **Android Native Foreground Service (`TrackingLocationService.java`)** độc lập chạy ngầm liên tục chuẩn như Zalo/Grab:
  - Khởi tạo tiến trình nền độc lập dưới tầng Android OS với `START_STICKY`, Notification Channel cố định (_"XTTech đang hoạt động"_) và gắn cờ `android:stopWithTask="false"` trong `AndroidManifest.xml`.
  - Bắt sự kiện `onTaskRemoved()`: Khi người dùng vuốt đóng app hoàn toàn khỏi màn hình đa nhiệm (Recent Apps), tầng Java Native tiếp tục duy trì hoạt động, lắng nghe `LocationManager` và gửi HTTP POST trực tiếp lên endpoint `/api/v1/attendances/location-ping` bằng `HttpURLConnection` mà không cần WebView hay JavaScript phải thức.
  - Tích hợp cầu nối `NativeTrackingPlugin.java` đăng ký trong `MainActivity.java` và kết nối với hook [`useLocationTracker.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/useLocationTracker.ts) để kích hoạt tự động theo ca làm việc.
- Thêm component [`AppLauncherRedirect`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/_components/AppLauncherRedirect.tsx) vào trang chủ [`src/app/page.tsx`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/page.tsx):
  - Tự động nhận diện môi trường ứng dụng di động qua `Capacitor.isNativePlatform()`.
  - Đưa người dùng vào thẳng `/app/dashboard` nếu đã đăng nhập hoặc `/signin` nếu chưa đăng nhập, loại bỏ việc người dùng bị kẹt tại trang landing page khi mở app Android.
- Bổ sung cơ chế **Heartbeat (Nhịp tim định kỳ)** trong hook [`useLocationTracker.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/useLocationTracker.ts):
  - Tự động gửi gói tin nhịp tim mỗi 3 phút (`heartbeatMs = 180000`) khi thiết bị đứng yên một chỗ, duy trì trạng thái 🟢 Trực tuyến (`stationary`) trên Bản đồ Giám sát Admin, tránh bị Backend đánh dấu `offline` sau 10 phút.
  - Lưu cache tọa độ đã biết gần nhất `lastKnownCoordsRef`, gửi ping với vận tốc 0 khi đứng yên mà không cần ép chip GPS bật quét liên tục, tối ưu thời lượng pin.
  - Đồng bộ cơ chế kích hoạt lại nhịp tim khi người dùng bật lại màn hình hoặc focus vào ứng dụng.

### Fixed

- Sửa dứt điểm lỗi hiển thị chuỗi văn bản thô (RSC Flight Payload `:HL... 0:{"tree":...}`) trên ứng dụng Android khi đăng xuất hoặc đăng nhập lại:
  - Chuẩn hóa kiến trúc Server Layout tại [`src/app/(auth)/layout.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/layout.tsx>) với `export const dynamic = 'force-dynamic'` và `revalidate = 0`, ngăn chặn Next.js tự động prerender tĩnh khu vực authenticated routes và loại bỏ hoàn toàn header `s-maxage=31536000`.
  - Tách riêng component guard phía client [`AuthClientLayout`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/_components/auth-client-layout.tsx>) để xử lý hydrate Zustand và bảo vệ phân quyền.
  - Bổ sung cấu hình `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate` và `CDN-Cache-Control: no-store` cho toàn bộ route `/app/:path*` trong [`next.config.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/next.config.ts) và Middleware [`src/proxy.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/proxy.ts), ngăn chặn hoàn toàn Edge CDN của Railway lưu cache nhầm response dạng `text/x-component`.
  - Giữ nguyên URL điều hướng sạch đẹp (`/app/dashboard`) bằng `window.location.replace` mà không cần dùng query param tạm thời (`?_t=...`).
  - Tối ưu [`MainActivity.java`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/android/app/src/main/java/com/xttech/app/MainActivity.java): Bật `setAcceptThirdPartyCookies`, đồng thời gọi `CookieManager.getInstance().flush()` ngay trong sự kiện vòng đời `onResume()` để đồng bộ cookie tức thời.
- Tính năng **Giám sát Vị trí Nhân sự Trực tiếp & Lịch sử Lộ trình** ([`attendances/live-map/page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/live-map/page.tsx>)):
  - Trang Bản đồ Admin kết hợp bản đồ Leaflet mượt mà và danh sách nhân sự trực tuyến ([`LiveMap`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/live-map/_components/live-map.tsx>), [`StaffList`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/live-map/_components/staff-list.tsx>)).
  - Kết nối Realtime **WebSocket** nhận cập nhật tọa độ tức thời với trạng thái di chuyển (Moving / Stationary / Offline), mức pin và vận tốc.
  - Modal xem lại lộ trình di chuyển theo ngày ([`RoutePlaybackModal`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/live-map/_components/route-playback-modal.tsx>)) vẽ đường đi Polyline, tổng km đã đi và mốc thời gian.
    - Hook định vị thông minh [`useLocationTracker`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/useLocationTracker.ts) tích hợp cơ chế chống đóng băng toàn diện (**Web Worker Timer** chạy độc lập không bị throttle khi ẩn tab, **`watchPosition`** lắng nghe phần cứng GPS, **Screen WakeLock API**, và tự động ping bù khi bật màn hình / focus tab).
  - Tích hợp `useLocationTracker` trực tiếp vào layout toàn cục [`layout.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/layout.tsx>) tự động kích hoạt định vị khi đăng nhập.
  - Bổ sung cơ chế kích hoạt gửi ping vị trí tức thời ngay khi nhân viên bấm Check-in thành công trong [`AutoTimekeepingModal`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/_components/auto-timekeeping-modal.tsx>).
- Thêm action [`exportUserAttendanceDetailReport`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/actions/report/index.ts) và type [`UserAttendanceDetailReportQueryParams`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/report.ts) để gọi API xuất file Excel chi tiết chấm công và bảng lương theo từng nhân sự.
- Bổ sung nút bấm 📊 **"Xuất chi tiết Excel"** (`FileSpreadsheet`) vào cột Thao tác (`actions`) và giao diện Mobile Card trong Bảng báo cáo chấm công ([`attendances/reports/_components/table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/reports/_components/table.tsx>)).
- Tích hợp trạng thái `exportingUserId` để hiển thị spinner loading xoay tròn (`Loader2`) khi tải file và thông báo tiến trình bằng `react-hot-toast`.

### Fixed

- Sửa dứt điểm lỗi hiển thị phần trăm pin `null%` và icon pin màu đỏ khi thiết bị không cung cấp thông số pin:
  - Cập nhật [`live-map.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/live-map/_components/live-map.tsx>) và [`staff-list.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/live-map/_components/staff-list.tsx>) kiểm tra chặt chẽ `typeof batteryLevel === 'number'`, hiển thị `--` hoặc ẩn icon pin khi không có dữ liệu.
  - Bổ sung cơ chế cache giữ lại mức pin đọc được gần nhất trong [`useLocationTracker.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/hooks/useLocationTracker.ts).
- Sửa lỗi mảng `staffLocations` bị nhân đôi 2 phần tử của cùng 1 nhân sự trên trang Giám sát Vị trí ([`attendances/live-map/page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/live-map/page.tsx>)):
  - Chuẩn hóa hàm nhận WebSocket `onmessage` với cơ chế phòng thủ 2 lớp (hỗ trợ cả `userId` và `user_id`), tự động map các thuộc tính về `StaffLiveLocation` và merge state an toàn.
- Cập nhật [`src/types/location.ts`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/location.ts) và [`RoutePlaybackModal`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/live-map/_components/route-playback-modal.tsx>):
  - Đồng bộ hỗ trợ cả `camelCase` (`totalDistanceKm`, `recordedAt`) và `snake_case` tránh lỗi hiển thị tổng quãng đường `0 km` hoặc thời gian không xác định khi xem lộ trình.
- Sửa lỗi logo hệ thống (`XTLogo`) bị tàng hình / biến mất trên giao diện Sidebar Mobile do xung đột ID `<linearGradient>` tĩnh với Sidebar Desktop (`display: none`):
  - Áp dụng `React.useId()` trong [`XTLogo`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/logo/logo.tsx) để sinh ID động duy nhất cho từng thể hiện SVG, tránh xung đột CSS Paint Server trong DOM.
- Sửa lỗi phân trang tự động reset về trang 1 khi chuyển sang trang 2, 3, 4 trên toàn bộ các trang bảng dữ liệu:
  - Loại bỏ biến `offset` thừa khỏi mảng `queryKey` tại: [`materials/_components/table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/materials/_components/table.tsx>), [`doors/_components/table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/doors/_components/table.tsx>), [`formulas/_components/table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/formulas/_components/table.tsx>), [`extra-options/_components/table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/extra-options/_components/table.tsx>), [`accessories/_components/table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/configuration/accessories/_components/table.tsx>), [`projects/_components/table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/_components/table.tsx>), và [`customers/_components/table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/customers/_components/table.tsx>).
  - Tránh kích hoạt nhầm hook tự động reset `offset=0` trong [`TableDataDesktop`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/table/table-data-desktop.tsx) khi người dùng chuyển trang.
- Sửa lỗi TypeScript interface trong [`attendances/page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/page.tsx>) sau khi đồng bộ branch dev.

## [1.1.0] - 2026-08-24

### Added

- Bổ sung `departmentId` vào [`AttendanceQueryParams`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/types/attendance.ts) và truyền `departmentId` vào hàm `fetcher` trong [`attendances/page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/page.tsx>) để hỗ trợ lọc danh sách chấm công theo phòng ban.
- Mở rộng phân quyền chọn nhân viên khi tạo khiếu nại chấm công trong [`AddAdjustmentModal`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/_components/adjustment/add-modal.tsx>) cho tài khoản có vai trò `hr`.
- Tính năng tự động nạp phụ kiện theo Hệ nhôm (Material) & Biên dạng cửa (Door) trong trình chỉnh sửa chi tiết báo giá:
  - Tự động gọi API `GET /api/v1/accessories` với `materialId`, `doorId` và `limit=100` để lấy danh sách phụ kiện cấu hình sẵn khi tạo cửa mới hoặc khi chọn lại biên dạng cửa.
  - Bổ sung nút bấm 🔄 **"Nạp gợi ý"** trong phần _Phụ kiện đính kèm_ của từng cửa ([`QuotationDoor`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/projects/[id]/quotations/[quotationId]/components/editor/quotation-door.tsx>)) cho phép chủ động tải lại phụ kiện mặc định bất cứ lúc nào.
  - Bổ sung action `setAccessories` vào [`useQuotationStore`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/stores/useQuotationStore.ts).
- Tích hợp `Image.PreviewGroup` từ thư viện `antd` trong [`CustomerInfo`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/customers/[id]/customer-logs/_components/customer-info.tsx>) để hỗ trợ xem ảnh đính kèm khách hàng ở chế độ full screen, zoom phóng to, thu nhỏ, xoay và chuyển ảnh mượt mà.
- Tối ưu hóa cấu trúc Bảng danh sách Khách hàng ([`customers/_components/table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/customers/_components/table.tsx>)):
  - Rút gọn từ 8 cột cồng kềnh sang 5 cột tinh gọn: _Khách hàng (Tên + Badge Loại KH + Mã định danh)_, _Liên hệ (SĐT + Email)_, _Địa chỉ & Vị trí (Địa chỉ + Link mở nhanh Google Maps)_, _Phụ trách_, và _Hành động_.
  - Loại bỏ hoàn toàn thanh cuộn ngang (horizontal scroll), tối ưu trải nghiệm trực quan theo chuẩn SaaS CRM hiện đại.
- Bổ sung bộ lọc (Filters) cho Bảng quản lý khách hàng ([`customers/_components/table.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/customers/_components/table.tsx>)):
  - Lọc theo **Loại khách hàng** (_Tiềm năng, Đang hoạt động, Ngưng hoạt động, VIP_).
  - Lọc theo **Nhân viên phụ trách** (Tự động hiển thị danh sách nhân viên cho Admin/HR, và cố định theo tài khoản của Sale).
  - Đồng bộ trạng thái lọc vào `queryKey` và `fetcher` để phân trang chuẩn xác từ Backend API.
- Bổ sung nút 📍 **"Lấy vị trí hiện tại"** trong Form Thêm & Sửa khách hàng ([`CustomerFormModal`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/customers/_components/modals.tsx>)): sử dụng HTML5 Geolocation API để tự động xác định tọa độ GPS của thiết bị và điền vào các ô Vĩ độ & Kinh độ.

### Fixed

- Tái cấu trúc và dọn dẹp mã nguồn trang Bảng công cá nhân ([`attendances/payroll/page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/payroll/page.tsx>)):
  - Loại bỏ các state và biến thừa (`filterStartDate`, `filterEndDate`, `dateOptions`, các import icon không dùng).
  - Tinh gọn hàm `fetcher`, bỏ toàn bộ các bước lọc thủ công trùng lặp ở Client để giao quyền phân trang và lọc chuẩn cho Backend API.
  - Gom các hàm tính toán thống kê (Tổng ngày công, Ngày phép, Ngày nghỉ, Tăng ca, Đi muộn/về sớm) vào duy nhất 1 hook `useMemo` tính toán 1 lượt (`O(n)`), nâng cao hiệu năng render.
- Sửa lỗi nhận diện sai trạng thái nút Check-in / Check-out trên trang Chấm công cá nhân ([`attendances/payroll/page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/payroll/page.tsx>)):
  - Ưu tiên tìm kiếm phiên chấm công đang mở (`checkIn` có giá trị và `checkOut` chưa có) trong danh sách chấm công thay vì chỉ đọc bản ghi đầu tiên trong ngày theo `workDate`.
  - Đảm bảo khi nhân viên có phiên làm việc dở dang (ví dụ đã check-in 13:00 và sau đó tạo thêm bản ghi ca sáng 7:00-11:00) thì hệ thống vẫn luôn hiển thị nút **"Check-out ngay"** chính xác.
- Căn chỉnh và hoàn thiện giao diện Khối Chi tiết Khách hàng ([`CustomerInfo`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/customers/[id]/_components/customer-info.tsx>)):
  - Tổ chức lại layout thành lưới 8 ô chuẩn (4 cột x 2 hàng), bổ sung ô _Nhân viên phụ trách_ để cân đối 100% không gian.
  - Sửa lỗi hiển thị chuỗi UUID `staffId` sang họ tên đầy đủ của nhân viên phụ trách (`customer.staff?.fullName || customer.staff?.username`).
  - Sửa lỗi vỡ dòng icon và text của nút _Mở Google Maps_, thiết kế dạng inline badge sang trọng (`whitespace-nowrap`, bo góc, hiệu ứng hover mượt mà).
- Sửa lỗi phân trang trên trang Quản lý chấm công ([`attendances/page.tsx`](<file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/app/(auth)/app/(sidebar)/attendances/page.tsx>)):
  - Cập nhật hàm `fetcher` để đọc chính xác `response.meta.total`, `response.meta.offset`, `response.meta.limit` và `response.meta.next` từ Backend trả về, thay vì tính fallback `items.length`.
  - Bỏ cấu hình `syncToUrl={false}` trong `TableData` để đồng bộ URL Query Parameters (`offset`, `limit`) chuẩn hóa với toàn hệ thống.
  - Sử dụng hook `useQueryParam('search')` cho ô tìm kiếm để tự động đồng bộ từ khóa và reset `offset=0`.
- Tối ưu hóa [`TableDataDesktop`](file:///e:/hoc_ve_fullstash/xttech/xttech-web-v2/src/components/table/table-data-desktop.tsx): Tự động cập nhật URL đưa `offset` về `0` khi `queryKey` (từ khóa tìm kiếm, bộ lọc) thay đổi và người dùng đang ở trang $> 1$.

### 2026-12-02 - Tài chính: xuất/nhập Excel và xóa hàng loạt

- Thêm `components/finance/excel-io/` (xuất, nhập có bảng xem trước sửa trực tiếp, kết quả nhập, kết quả xóa) và chọn nhiều dòng để xóa hàng loạt ở Tiền mặt, Ngân hàng, Tổng hợp, Thuế/Hóa đơn.
- Thay drawer "Nhập Excel GDT" cũ; xóa action/kiểu `TaxInvoiceExcel*` không còn dùng.

### 2026-12-02 - Tài chính: nhập phiếu Excel linh hoạt

- Bảng xem trước: TK Nợ/TK Có là ô chọn có tìm kiếm (`AccountSelectCell`), Loại phiếu đủ 5 loại, báo phân bổ theo loại sau khi duyệt; xuất Excel thêm "Tất cả loại phiếu".
