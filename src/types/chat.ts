// Tin nhắn nội bộ mã hóa đầu-cuối: máy chủ chỉ trả bản mã; `text`/`preview` do trình duyệt giải mã

/** Link ký tạm để tải bản mã tệp chat thẳng từ MinIO */
export interface ChatAttachmentUrl {
  url: string;
  expiresAt: string;
  size: number;
}

export interface ChatKeys {
  publicKey: string;
  wrappedPrivateKey: string;
  kdf: string;
  salt: string;
}

export interface ChatContact {
  id: string;
  fullName: string | null;
  avatar: string | null;
  /** Rỗng nếu người này chưa đặt mã chat */
  publicKey: string | null;
}

export interface ChatMessage {
  id: number;
  conversationId: number;
  senderId: string;
  keyVersion: number;
  nonce: string;
  ciphertext: string;
  /** Tệp đính kèm (bản mã lưu trên máy chủ); tên, loại và khóa giải nằm trong nội dung tin đã mã hóa */
  attachmentId: number | null;
  createdAt: string;
  /** Có giá trị: tin đã được sửa (bản cũ xem qua `getChatMessageEdits`) */
  editedAt: string | null;
  /** Có giá trị: tin đã thu hồi, bản mã rỗng */
  recalledAt: string | null;
  /** Cảm xúc của các thành viên (API thành viên); vắng khi chưa ai thả */
  reactions?: ChatReaction[];
  /** Tin gọi `@APEX` hoặc tin trả lời của APEX do máy chủ xác nhận liên kết; tin thường và API khách luôn null */
  apex: ChatApexView | null;
}

export type ChatApexRole = 'call' | 'reply';
export type ChatApexStatus = 'running' | 'ready' | 'answered' | 'failed' | 'cancelled';

/** Lượt trợ lý của một lần gọi: chỉ người gọi nhận được (người khác nhận null), dùng để tải thẻ xác nhận */
export interface ChatApexTurn {
  /** UUID hội thoại trợ lý nối với cuộc trò chuyện */
  conversationId: string;
  /** Id tin trả lời của lượt trong hội thoại trợ lý (`assistant_messages.id`, số nguyên như `meta.messageId`) */
  messageId: number;
}

/** Liên kết APEX của một tin (`chat_apex_calls`); `status` đã được máy chủ tính quá hạn thành `failed` */
export interface ChatApexView {
  role: ChatApexRole;
  callMessageId: number;
  callerId: string;
  status: ChatApexStatus;
  /** Số tin ngữ cảnh máy chủ đã nhận */
  contextCount: number;
  /** ISO: thời điểm tạo dòng gọi, giao diện tự tính quá hạn theo mốc này */
  createdAt: string;
  turn: ChatApexTurn | null;
}

/** Phần APEX trong gói câu trả lời đã mã hóa: không chứa id nội bộ */
export interface ChatApexRich {
  /** Loại các thẻ xác nhận APEX đã soạn (chuỗi chưa biết vẫn giữ để hiện nhãn dự phòng) */
  drafts: { kind: string }[];
  /** Có bảng số liệu: bảng chỉ hiện cho người gọi */
  tableShown: boolean;
  /** Số thẻ đính kèm APEX đã chuẩn bị: thẻ xem trước chỉ người gọi thấy */
  cardCount?: number;
}

export interface ChatReaction {
  userId: string;
  emoji: string;
}

/** Tin mới nhất đã nhận / đã xem của một thành viên khác */
export interface ChatReceipt {
  userId: string;
  deliveredId: number | null;
  readId: number | null;
}

/** Một bản cũ của tin đã sửa (bản mã) */
export interface ChatMessageEdit {
  keyVersion: number;
  nonce: string;
  ciphertext: string;
  createdAt: string;
}

/** Thông tin tệp nằm trong nội dung tin (đã mã hóa): mỗi tệp một khóa AES riêng */
export interface ChatFileMeta {
  name: string;
  mime: string;
  size: number;
  key: string;
  iv: string;
  /** Tin thoại: độ dài (giây) */
  duration?: number;
  /** Tin thoại: độ lớn từng đoạn (0-100) để vẽ sóng âm */
  peaks?: number[];
  /** Video: ảnh bìa nhỏ (data URL JPEG) chụp ở máy người gửi, để hiện ngay trước khi tải và giải mã video */
  poster?: string;
  /** Video: kích thước khung hình (điểm ảnh), để biết ngang hay dọc trước khi tải video */
  width?: number;
  height?: number;
}

/** Tin được trả lời: ảnh chụp nhanh tên người gửi và đoạn đầu nội dung lúc trả lời */
export interface ChatReplyRef {
  id: number;
  name: string;
  text: string;
}

/** Người được tag trong tin (`@Tên` có trong nội dung) */
export interface ChatMention {
  id: string;
  name: string;
}

/** Dự án đính kèm: ảnh chụp mã, tên, trạng thái lúc gửi (không phải dữ liệu sống) */
export interface ChatProjectRef {
  id: number;
  code: string;
  name: string;
  status: string;
}

/** Loại bản ghi đính kèm bằng lệnh /nghiphep, /khieunai, /chamcong, /tailieu */
export type ChatItemKind = 'leave' | 'complaint' | 'attendance' | 'document' | 'customer' | 'location';

/** Bản ghi đính kèm: ảnh chụp tiêu đề, dòng phụ, trạng thái lúc gửi (không phải dữ liệu sống) */
export interface ChatItemRef {
  kind: ChatItemKind;
  id: number | string;
  title: string;
  /** Người liên quan (chủ đơn, nhân viên); có thì hiện hàng avatar chữ cái */
  person?: string;
  /** Các dòng phụ, ngăn bằng xuống dòng */
  detail: string;
  status: string;
  /** Đường dẫn ảnh đại diện của người liên quan (kind `location`) */
  avatar?: string;
  /** Chỉ có ở kind `location`: tọa độ lúc gửi */
  lat?: number;
  lng?: number;
  /** Chấm công theo khoảng ngày (APEX đính kèm): từng ngày, xem trong ngăn "Xem tất cả" */
  rows?: ChatItemRow[];
}

export interface ChatItemRow {
  label: string;
  detail: string;
  status: string;
}

/** Phần mở rộng nằm trong nội dung đã mã hóa của tin */
/** Thẻ xem trước link, do người gửi tạo và nằm trong nội dung tin đã mã hóa */
export interface ChatLinkPreview {
  url: string;
  title: string;
  description?: string;
  /** JPEG nhỏ dạng data URL */
  image?: string;
  /** Ảnh ngang: hiện to phía trên */
  wide?: boolean;
}

export interface ChatRich {
  reply?: ChatReplyRef;
  mentions?: ChatMention[];
  project?: ChatProjectRef;
  item?: ChatItemRef;
  apex?: ChatApexRich;
  preview?: ChatLinkPreview;
}

/** Tin đã giải mã ở máy; `text` rỗng khi không giải được (khóa cũ, bản mã bị sửa) */
export interface ChatMessageView extends ChatMessage {
  text: string | null;
  /** Có khi tin là tệp đính kèm; khi đó `text` là nhãn ngắn để xem trước */
  file?: ChatFileMeta | null;
  /** Có khi tin là bản ghi cuộc gọi; khi đó `text` là nhãn ngắn ("Cuộc gọi video · 03:12") */
  call?: ChatCallMeta | null;
  reply?: ChatReplyRef | null;
  mentions?: ChatMention[];
  project?: ChatProjectRef | null;
  item?: ChatItemRef | null;
  /** Gói câu trả lời APEX (`ChatRich.apex`); chỉ dùng khi `apex?.role === 'reply'` */
  apexRich?: ChatApexRich | null;
  preview?: ChatLinkPreview;
}

/** Bản ghi cuộc gọi nằm trong nội dung tin (đã mã hóa như tin thường) */
export interface ChatCallMeta {
  video: boolean;
  result: 'ended' | 'missed' | 'declined';
  seconds: number;
}

export type ChatCallKind = 'invite' | 'accept' | 'reject' | 'end' | 'offer' | 'answer' | 'ice' | 'upgrade' | 'upgrade_accept' | 'upgrade_reject' | 'screen_on' | 'screen_off';

export interface ChatCallData {
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
  /** `busy`: người nhận đang trong cuộc gọi khác */
  reason?: string;
}

export interface ChatIceServers {
  iceServers: { urls: string[]; username?: string | null; credential?: string | null }[];
  expiresIn: number;
}

/** Vai trò trong nhóm: trưởng nhóm, phó nhóm, thành viên */
export type ChatGroupRole = 'owner' | 'deputy' | 'member';

export interface ChatConversation {
  id: number;
  kind: 'direct' | 'group' | 'guest';
  /** Người tạo nhóm; rỗng với cuộc 1-1 */
  createdBy: string | null;
  /** Vai trò của mình trong nhóm; rỗng với cuộc 1-1 */
  myRole: ChatGroupRole | null;
  /** Trưởng nhóm và phó nhóm (gồm cả mình); ai không có tên ở đây là thành viên thường */
  roles: Record<string, ChatGroupRole>;
  /** Tên nhóm; rỗng với cuộc 1-1 */
  name: string | null;
  /** Ảnh nhóm; rỗng với cuộc 1-1 hoặc nhóm chưa đặt ảnh */
  avatar: string | null;
  keyVersion: number;
  /** Người còn lại của cuộc 1-1; rỗng với nhóm */
  peer: ChatContact | null;
  /** Thành viên khác (không gồm mình) của nhóm */
  members: ChatContact[];
  /** Khách của phòng khách (kind = guest); số điện thoại đã che */
  guests: ChatGuest[];
  /** Khóa chung đã khóa bằng khóa công khai của mình; rỗng sau khi đặt lại mã chat */
  wrappedConvKey: string | null;
  lastMessage: ChatMessage | null;
  unreadCount: number;
  receipts: ChatReceipt[];
  lastMessageAt: string | null;
  /** Đang tắt thông báo (của mình): mã thời hạn; rỗng = đang bật */
  muteDuration?: ChatMuteDuration | null;
  /** Hết tắt lúc nào; rỗng khi đang bật hoặc tắt vĩnh viễn */
  mutedUntil?: string | null;
}

export type ChatMuteDuration = '15m' | '30m' | '1h' | '6h' | '12h' | 'forever';

export interface ChatConversationView extends ChatConversation {
  /** Nội dung tin cuối đã giải mã; rỗng nếu không giải được */
  preview: string | null;
}

export interface ChatGroupCreateInput {
  name: string;
  wrappedKeyForMe: string;
  members: { userId: string; wrappedKey: string }[];
}

export interface ChatConversationCreated {
  conversation: ChatConversation;
  created: boolean;
}

export interface ChatMessagePage {
  items: ChatMessage[];
  hasMore: boolean;
}

export type ChatSocketEvent =
  | { type: 'message'; conversationId: number; message: ChatMessage }
  /** Nhóm mới hoặc đổi thành viên: tải lại danh sách cuộc trò chuyện */
  | { type: 'conversation'; conversationId: number }
  /** Tin đã được sửa hoặc thu hồi */
  | { type: 'message_update'; conversationId: number; message: ChatMessage }
  /** Một thành viên đã nhận hoặc đã xem tới tin `deliveredId` / `readId` */
  /** Một thành viên đang soạn tin trong cuộc này */
  | { type: 'typing'; conversationId: number; userId: string }
  | { type: 'receipt'; conversationId: number; userId: string; deliveredId: number | null; readId: number | null }
  /** Tín hiệu cuộc gọi 1-1 (chuyển tiếp nguyên trạng từ người kia, hoặc từ tab khác của mình) */
  | {
      type: 'call';
      conversationId: number;
      callId: string;
      from: string;
      kind: ChatCallKind;
      video: boolean;
      data: ChatCallData | null;
      /** Chỉ có ở `invite` đến: tên và ảnh người gọi, để hiện màn cuộc gọi đến mà không cần tải danh sách chat */
      fromName?: string;
      fromAvatar?: string | null;
    }
  /** Cuộc gọi nhóm vừa bắt đầu (đổ chuông) hoặc vừa kết thúc */
  | {
      type: 'group_call';
      status: 'started' | 'ended';
      conversationId: number;
      callId: string;
      /** Chỉ có khi `started` */
      video?: boolean;
      fromName?: string;
      conversationName?: string;
    };

export interface ChatGroupCallState {
  /** Máy chủ đã cấu hình LiveKit */
  enabled: boolean;
  call: { callId: string; video: boolean; startedByName: string; participantCount: number } | null;
}

export interface ChatGroupCallJoined {
  callId: string;
  video: boolean;
  url: string;
  token: string;
  startedById: string;
  keyVersion: number;
  nonce: string;
  ciphertext: string;
}

/** Cuộc gọi đang đổ chuông tới mình (`GET /chat/calls/pending`), dùng khi mở/quay lại app giữa lúc có người gọi */
export interface ChatPendingCall {
  callId: string;
  conversationId: number;
  fromId: string;
  fromName: string;
  fromAvatar: string | null;
  video: boolean;
  /** ISO: quá hạn thì không còn đổ chuông */
  expiresAt: string;
}

export interface ChatGuest {
  id: number;
  displayName: string;
  phoneMasked: string;
  status: 'invited' | 'active' | 'revoked';
  expiresAt: string;
  verifiedAt: string | null;
}

export interface ChatGuestInvited {
  guest: ChatGuest;
  /** Mã mời, chỉ trả một lần; link = /g/<mã mời>#<bí mật> */
  inviteCode: string;
}

/** Trang link của khách: chỉ tên phòng và số điện thoại đã che */
export interface GuestInviteView {
  roomName: string | null;
  displayName: string;
  phoneMasked: string;
  status: 'invited' | 'active';
}

export interface GuestRoomInfo {
  guestId: number;
  displayName: string;
  conversationId: number;
  roomName: string | null;
  keyVersion: number;
  /** Khóa chung của phòng đã khóa bằng bí mật trong link */
  wrappedConvKey: string;
}

/** Người trong phòng nhìn từ phía khách: chỉ tên và ảnh */
export interface GuestPerson {
  /** Id người gửi như trong tin nhắn: id nhân viên, hoặc g:<id khách> */
  id: string;
  name: string;
  avatar: string | null;
  isGuest: boolean;
}

export interface GuestVerified extends GuestRoomInfo {
  sessionToken: string;
}

/** `ios_voip`: token PushKit (chỉ nhận lời mời gọi qua CallKit, không nhận thông báo tin nhắn) */
export type ChatPushPlatform = 'android' | 'ios' | 'ios_voip';

/** Thiết bị đăng ký nhận thông báo đẩy (token FCM ở Android, APNs ở iOS, PushKit VoIP ở iOS) */
export interface ChatPushDeviceInput {
  token: string;
  platform: ChatPushPlatform;
  appVersion: string;
}
