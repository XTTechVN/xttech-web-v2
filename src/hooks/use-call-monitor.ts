'use client';

import { useEffect, useRef, useState } from 'react';
import { EMPTY_CURSOR, NO_SIGNAL, sampleCall, type CallQuality } from '@/utils/chat-call-stats';

const SAMPLE_MS = 2_000;
/** Cứ chừng này lần đo (20 giây) thì báo một dòng chẩn đoán lên máy chủ để log production không quá dài */
const REPORT_EVERY = 10;

type Report = (event: string, detail?: Record<string, unknown>) => void;

/**
 * Đo chất lượng cuộc gọi đang nói mỗi 2 giây (RTT, mất gói, tốc độ nhận).
 * Báo `stats` lên máy chủ ngay lần đo đầu (biết đi trực tiếp hay qua TURN), khi mức tín hiệu đổi và định kỳ.
 */
export function useCallMonitor(getPeer: () => Promise<RTCPeerConnection> | null, callId: string | null, report: Report): CallQuality {
  const [quality, setQuality] = useState<CallQuality>(NO_SIGNAL);
  const live = useRef({ getPeer, report });
  useEffect(() => {
    live.current = { getPeer, report };
  });

  useEffect(() => {
    if (!callId) return;
    let alive = true;
    let cursor = EMPTY_CURSOR;
    let last = -1;
    let n = 0;
    const tick = async () => {
      try {
        const pc = await live.current.getPeer();
        if (!pc || !alive) return;
        const out = await sampleCall(pc, cursor);
        if (!alive) return;
        cursor = out.cursor;
        setQuality(out.quality);
        const changed = out.quality.level !== last;
        if (n === 0 || changed || n % REPORT_EVERY === 0) live.current.report('stats', { ...out.quality });
        last = out.quality.level;
        n += 1;
      } catch {
        /* peer đã đóng giữa chừng */
      }
    };
    const id = setInterval(() => void tick(), SAMPLE_MS);
    void tick();
    return () => {
      alive = false;
      clearInterval(id);
      setQuality(NO_SIGNAL);
    };
  }, [callId]);

  return quality;
}
