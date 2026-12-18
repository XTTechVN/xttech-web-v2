import { useCallback, useEffect, useState } from 'react';
import { NativeCall } from '@/utils/native-call';

interface Outputs {
  speaker: string;
  inner: string;
}

interface Device {
  id: string;
  label: string;
}

const SPEAKER = /speaker|loa/i;
const INNER = /earpiece|receiver|handset|headphone|headset|bluetooth|tai nghe/i;

const supportsSink = () => typeof HTMLMediaElement !== 'undefined' && 'setSinkId' in HTMLMediaElement.prototype;

/**
 * Chọn loa ngoài hay loa trong (tai nghe, ốp tai) cho tiếng cuộc gọi bằng setSinkId.
 * Trình duyệt web không có công tắc loa ngoài/loa trong như app: chỉ Chrome/Edge (máy tính, Android) có setSinkId, còn Safari/iOS và Firefox thì không.
 * - Gọi được tên cả hai loại (loa, ốp tai/tai nghe): nút bật/tắt loa ngoài.
 * - Không gọi được tên nhưng có từ 2 thiết bị phát (máy tính: loa laptop, tai nghe, màn hình…): nút bấm lần lượt chuyển thiết bị, tên thiết bị hiện ở `label`.
 * - Còn lại: `available = false`, giao diện ẩn nút.
 * App Android/iOS (WebView không có setSinkId theo loa): đổi loa bằng plugin native; nút bật/tắt loa ngoài luôn hiện.
 *   Mặc định: cuộc gọi video ra loa ngoài, cuộc gọi thoại ra loa trong (như app gọi điện).
 * Cần quyền micro đã cấp (đang gọi) thì trình duyệt mới trả tên thiết bị.
 */
export function useAudioOutput(enabled: boolean, video = false) {
  const native = NativeCall.isSupported();
  const [outputs, setOutputs] = useState<Outputs | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [speakerOn, setSpeakerOn] = useState(native ? video : true);
  const [picked, setPicked] = useState(0);

  useEffect(() => {
    if (native && enabled) void NativeCall.setSpeaker(speakerOn);
  }, [native, enabled, speakerOn]);

  useEffect(() => {
    if (native || !enabled || !supportsSink() || !navigator.mediaDevices?.enumerateDevices) return;
    let alive = true;
    const scan = async () => {
      const list = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audiooutput');
      const inner = list.find((d) => INNER.test(d.label));
      const speaker = list.find((d) => SPEAKER.test(d.label) && !INNER.test(d.label));
      if (!alive) return;
      setOutputs(speaker && inner ? { speaker: speaker.deviceId, inner: inner.deviceId } : null);
      setDevices(list.filter((d) => d.deviceId !== 'communications').map((d, i) => ({ id: d.deviceId, label: d.label || `Thiết bị phát ${i + 1}` })));
    };
    void scan().catch(() => undefined);
    navigator.mediaDevices.addEventListener('devicechange', scan);
    return () => {
      alive = false;
      navigator.mediaDevices.removeEventListener('devicechange', scan);
    };
  }, [native, enabled]);

  const cycle = !outputs && devices.length >= 2;
  const toggle = useCallback(() => (cycle ? setPicked((i) => (i + 1) % devices.length) : setSpeakerOn((on) => !on)), [cycle, devices.length]);
  const current = cycle ? devices[picked % devices.length] : undefined;
  const sinkId = native ? undefined : outputs ? (speakerOn ? outputs.speaker : outputs.inner) : current?.id;
  return { available: native || !!outputs || cycle, cycle, speakerOn, toggle, sinkId, label: current?.label };
}
