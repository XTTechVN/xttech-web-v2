// Một dòng cấu hình: tên, giá trị hiện tại, một nút. Cả trang Cấu hình chỉ dùng kiểu dòng này.
export function SettingRow({ label, value, action, children }: { label?: string; value: React.ReactNode; action?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-16 flex-col justify-center gap-2 px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          {label && <p className="text-xs text-slate-500">{label}</p>}
          <div className="text-sm font-medium tabular-nums text-slate-900">{value}</div>
        </div>
        {action && <div className="flex-none">{action}</div>}
      </div>
      {children}
    </div>
  );
}
