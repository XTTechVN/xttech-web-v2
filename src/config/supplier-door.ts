// Hằng số màn "Cửa nhập" (mẫu cửa NCC). Loại cửa nằm ở config/project.ts

export const SUPPLIER_DOOR_STATUS_FILTER_OPTIONS = [
  { value: 'true', label: 'Đang sử dụng' },
  { value: 'false', label: 'Tạm ngưng' },
];

export const SUPPLIER_DOOR_REFERENCE_COST_LABEL = 'Đơn giá theo m² (chỉ dùng khi NCC chưa có bảng giá)';
export const SUPPLIER_DOOR_REFERENCE_COST_HINT =
  'NCC đã có bảng giá đang hiệu lực thì giá tính theo bảng đó, không dùng đơn giá này. Cần giá cho cửa của NCC đó: dùng "Khai báo giá" ở chi tiết mẫu cửa.';
