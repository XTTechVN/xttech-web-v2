import { ZALO_SUPPORT_URL } from '@/config/app';

// Nút "Hỗ trợ" trên thanh đầu: mở nhóm Zalo để góp ý hoặc báo sự cố
export function SupportButton() {
  return (
    <a
      href={ZALO_SUPPORT_URL}
      target="_blank"
      rel="noopener noreferrer"
      title="Hỗ trợ kỹ thuật qua Zalo"
      className="flex h-9 flex-none items-center rounded-control px-2.5 text-[13px] font-normal text-slate-600 transition hover:bg-slate-100 md:h-8 md:border md:border-slate-200"
    >
      Hỗ trợ
    </a>
  );
}
