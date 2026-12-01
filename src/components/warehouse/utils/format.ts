import queryClient from '@/utils/query';

export const num = (n?: number | null) => (n ?? 0).toLocaleString('vi-VN');

export const money = (n?: number | null) => `${num(n)} đ`;

// Mọi dữ liệu kho dùng chung khóa `warehouse`: ghi xong chỉ cần gọi một lần
export const refreshWarehouse = () => queryClient.invalidateQueries({ queryKey: ['warehouse'] });
