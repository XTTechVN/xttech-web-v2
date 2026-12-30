// Wireframe đề xuất cho /app/profile: chỉ để duyệt bố cục, dữ liệu giả, không gọi API.
import type { Metadata } from 'next';
import { Desktop, LogoutConfirm, Menu, PHONE_PAGES, Phone } from './_components/screens';

export const metadata: Metadata = { title: 'Wireframe trang cá nhân', robots: { index: false, follow: false } };

const SUB_PAGES = [
  ['info', 'Chạm “Hồ sơ cá nhân”'],
  ['edit', 'Chạm “Chỉnh sửa”'],
  ['security', 'Chạm “Mật khẩu & Bảo mật”'],
  ['install', 'Chạm “Cài đặt ứng dụng”'],
] as const;

export default function ProfileWireframePage() {
  return (
    <main className="min-h-dvh bg-slate-100 p-4 font-body text-slate-900 md:p-8">
      <h1 className="font-heading text-2xl font-semibold">Wireframe trang cá nhân</h1>
      <p className="mt-1 max-w-3xl text-sm text-slate-600">Điện thoại: mỗi mục mở một trang con. Máy tính: cùng danh sách ở bên trái. “Xóa doanh nghiệp” chỉ hiện khi có quyền.</p>

      <h2 className="mt-6 mb-3 font-heading text-lg font-semibold">Điện thoại</h2>
      <div className="flex gap-6 overflow-x-auto pb-3">
        <Phone title="Cá nhân" caption="Trang cá nhân">
          <Menu />
        </Phone>
        {SUB_PAGES.map(([id, caption]) => (
          <Phone key={id} back caption={caption} title={PHONE_PAGES[id].title} action={PHONE_PAGES[id].action}>
            {PHONE_PAGES[id].body}
          </Phone>
        ))}
        <Phone title="Cá nhân" caption="Chạm “Đăng xuất”" overlay={<LogoutConfirm />}>
          <Menu />
        </Phone>
      </div>

      <h2 className="mt-8 mb-3 font-heading text-lg font-semibold">Máy tính</h2>
      <div className="flex flex-wrap items-start gap-6">
        <Desktop page="info" caption="Vào trang: mở sẵn “Hồ sơ cá nhân”" />
        <Desktop page="info" editing caption="Bấm “Chỉnh sửa”: sửa ngay trong thẻ" />
        <Desktop page="security" caption="Mật khẩu & Bảo mật" />
        <Desktop page="install" caption="Cài đặt ứng dụng" />
      </div>
    </main>
  );
}
