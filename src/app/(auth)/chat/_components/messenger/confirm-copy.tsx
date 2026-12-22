import type { ChatGuest } from '@/types';

export type ConfirmState = { kind: 'remove'; member: { id: string; name: string } } | { kind: 'transfer'; member: { id: string; name: string } } | { kind: 'leave' } | { kind: 'delete' } | { kind: 'clear'; id: number; name: string } | { kind: 'revoke'; guest: ChatGuest };

/** Tiêu đề, nhãn nút và nội dung của hộp xác nhận trong cột thông tin (rời, xóa nhóm, bớt người, thu hồi khách) */
export function confirmCopy(confirm: ConfirmState | null, isGuestRoom: boolean, name: string | null | undefined) {
  const place = isGuestRoom ? 'phòng' : 'nhóm';
  switch (confirm?.kind) {
    case 'leave':
      return {
        title: isGuestRoom ? 'Rời phòng' : 'Rời nhóm',
        label: isGuestRoom ? 'Rời phòng' : 'Rời nhóm',
        body: <>Bạn sẽ rời <strong>{name}</strong> và không đọc hay nhắn được trong {place} nữa.</>,
      };
    case 'delete':
      return {
        title: 'Xóa nhóm',
        label: 'Xóa nhóm',
        body: <>Xóa hẳn <strong>{name}</strong> cùng toàn bộ tin nhắn, ảnh và tệp của mọi thành viên. Không khôi phục được.</>,
      };
    case 'clear':
      return {
        title: 'Xóa cuộc trò chuyện',
        label: 'Xóa',
        body: <>Xóa lịch sử với <strong>{confirm.name}</strong> ở phía bạn. Người khác vẫn còn tin nhắn; có tin mới thì cuộc trò chuyện hiện lại.</>,
      };
    case 'transfer':
      return {
        title: 'Chuyển quyền trưởng nhóm',
        label: 'Chuyển quyền',
        body: <>Giao quyền trưởng nhóm <strong>{name}</strong> cho <strong>{confirm.member.name}</strong>. Bạn sẽ thành phó nhóm và không tự lấy lại được.</>,
      };
    case 'revoke':
      return {
        title: 'Thu hồi khách',
        label: 'Thu hồi',
        body: <><strong>{confirm.guest.displayName}</strong> sẽ bị đăng xuất và link cũ hết hiệu lực. Tin đã gửi vẫn giữ trong phòng.</>,
      };
    default:
      return {
        title: 'Bớt thành viên',
        label: `Bớt khỏi ${place}`,
        body: <><strong>{confirm?.member.name}</strong> sẽ không còn thấy {place} và tin mới. Tin đã gửi vẫn giữ nguyên.</>,
      };
  }
}
