// Nhớ (theo máy) thẻ tạo dự án đã được làm tiếp, để bấm hai lần hay tải lại trang không gửi trùng
const key = (draftId: string) => `xt-apex-continued:${draftId}`;

export function wasContinued(draftId: string): boolean {
  try {
    return localStorage.getItem(key(draftId)) === '1';
  } catch {
    return false;
  }
}

export function markContinued(draftId: string): void {
  try {
    localStorage.setItem(key(draftId), '1');
  } catch {
    // trình duyệt chặn lưu trữ: máy chủ vẫn chống trùng theo mã tin và mã thẻ
  }
}
