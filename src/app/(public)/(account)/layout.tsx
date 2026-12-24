import { AccountShell } from './_components/account-shell';

// Đăng nhập, đăng ký, quên mật khẩu, nhận lời mời dùng chung layout này để thẻ kính không dựng lại khi chuyển trang, nhờ vậy vách chéo trượt được
export default function AccountLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <AccountShell>{children}</AccountShell>;
}
