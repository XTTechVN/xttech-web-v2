import Link from 'next/link';

interface GlassDoneProps {
  children: React.ReactNode;
  onSignin?: () => void;
}

// Tạo tài khoản xong: lời nhắn và nút sang trang đăng nhập
export const GlassDone = ({ children, onSignin }: GlassDoneProps) => (
  <div className="flex flex-col gap-4 text-center">
    <div className="text-sm text-white/85">{children}</div>
    <Link
      href="/signin"
      onClick={onSignin}
      className="inline-flex h-12 items-center justify-center rounded-full bg-curtain-lead text-base font-medium text-primary hover:bg-white"
    >
      Đăng nhập
    </Link>
  </div>
);
