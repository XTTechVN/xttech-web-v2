import { useQuery } from '@tanstack/react-query';
import { getMyProfile } from '@/actions';

/** Hồ sơ của chính người đăng nhập, dùng chung cho các trang con của /app/profile */
export const useMyProfile = () => useQuery({ queryKey: ['my-profile'], queryFn: getMyProfile });
