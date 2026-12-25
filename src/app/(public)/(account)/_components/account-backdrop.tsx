import Image from 'next/image';
import glassBlocks from '@/assets/auth/glass-blocks.webp';

// Nền các trang trước đăng nhập: các khối kính 3D dựng sẵn thành ảnh, máy người dùng không phải chạy 3D.
export const AccountBackdrop = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0">
    <Image src={glassBlocks} alt="" fill preload placeholder="blur" className="object-cover" />
    <div className="absolute inset-0 bg-hero-bg-from/20" />
  </div>
);
