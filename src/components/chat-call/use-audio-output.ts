import { useCallback, useEffect, useState } from 'react';

interface Outputs {
  speaker: string;
  inner: string;
}

const SPEAKER = /speaker|loa/i;
const INNER = /earpiece|receiver|handset|headphone|headset|bluetooth|tai nghe/i;

const supportsSink = () => typeof HTMLMediaElement !== 'undefined' && 'setSinkId' in HTMLMediaElement.prototype;

/**
 * Chọn loa ngoài hay loa trong (tai nghe, ốp tai) cho tiếng cuộc gọi bằng setSinkId.
 * Chỉ có `outputs` khi trình duyệt hỗ trợ và liệt kê được cả hai loại thiết bị; không thì giao diện ẩn nút.
 * Cần quyền micro đã cấp (đang gọi) thì trình duyệt mới trả tên thiết bị.
 */
export function useAudioOutput(enabled: boolean) {
  const [outputs, setOutputs] = useState<Outputs | null>(null);
  const [speakerOn, setSpeakerOn] = useState(true);

  useEffect(() => {
    if (!enabled || !supportsSink() || !navigator.mediaDevices?.enumerateDevices) return;
    let alive = true;
    const scan = async () => {
      const list = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audiooutput');
      const inner = list.find((d) => INNER.test(d.label));
      const speaker = list.find((d) => SPEAKER.test(d.label) && !INNER.test(d.label));
      if (alive) setOutputs(speaker && inner ? { speaker: speaker.deviceId, inner: inner.deviceId } : null);
    };
    void scan().catch(() => undefined);
    navigator.mediaDevices.addEventListener('devicechange', scan);
    return () => {
      alive = false;
      navigator.mediaDevices.removeEventListener('devicechange', scan);
    };
  }, [enabled]);

  const toggle = useCallback(() => setSpeakerOn((on) => !on), []);
  const sinkId = outputs ? (speakerOn ? outputs.speaker : outputs.inner) : undefined;
  return { available: !!outputs, speakerOn, toggle, sinkId };
}
