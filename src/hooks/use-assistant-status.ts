import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { getAssistantStatus } from '@/actions/assistant';
import { useCan } from './use-can';

export const ASSISTANT_STATUS_KEY = 'assistant-status';

/** `status` khác null chỉ khi người dùng có `assistant:use` và doanh nghiệp đã bật trợ lý; lỗi thì null (ẩn êm) */
export function useAssistantStatus() {
  const { can, me } = useCan();
  const allowed = can('assistant:use');

  const query = useQuery({
    queryKey: [ASSISTANT_STATUS_KEY, me?.org.id, me?.user.id],
    queryFn: getAssistantStatus,
    enabled: allowed,
    retry: false,
    // Đang chạm trần tin/phút thì hỏi lại khi hết thời gian chờ
    refetchInterval: (q) => {
      const seconds = q.state.data?.limits.minuteResetsInSeconds;
      return seconds ? (seconds + 1) * 1000 : false;
    },
  });

  // Lỗi mạng lúc làm mới vẫn giữ dữ liệu cũ (không đóng cửa sổ đang chat); chỉ 403 mới ẩn
  const forbidden = isAxiosError(query.error) && query.error.response?.status === 403;
  const status = allowed && !forbidden && query.data?.enabled ? query.data : null;

  return { status, userKey: me ? `${me.org.id}-${me.user.id}` : '', refetch: query.refetch };
}
