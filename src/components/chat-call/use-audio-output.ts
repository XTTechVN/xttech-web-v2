import { useCallback, useEffect, useState } from 'react';
import { NativeCall } from '@/utils/native-call';
import type { AudioOutputDevice, AudioOutputKind } from '@/types';
import { isIosWebKit, useIosAudioOutput } from './use-ios-audio-output';

interface Outputs {
  speaker: string;
  inner: string;
}

interface Device {
  id: string;
  label: string;
}

/** Một dòng trong danh sách chọn thiết bị phát (app Android, iPhone) */
export interface AudioChoice {
  id: string;
  kind: AudioOutputKind;
  label: string;
  selected: boolean;
}

const SPEAKER = /speaker|loa/i;
const INNER = /earpiece|receiver|handset|headphone|headset|bluetooth|tai nghe/i;

const KIND_LABEL: Record<AudioOutputKind, string> = {
  speaker: 'Loa ngoài',
  earpiece: 'Loa trong',
  bluetooth: 'Tai nghe Bluetooth',
  wired: 'Tai nghe có dây',
  other: 'Thiết bị khác',
};

/** Tai nghe Bluetooth / thiết bị khác có tên riêng thì hiện tên đó; loa ngoài / loa trong luôn dùng nhãn của app */
const toChoice = (d: AudioOutputDevice): AudioChoice => ({
  id: d.id,
  kind: d.kind,
  label: (d.kind === 'bluetooth' || d.kind === 'other' || d.kind === 'wired') && d.name.trim() ? d.name.trim() : KIND_LABEL[d.kind],
  selected: d.selected,
});

const supportsSink = () => typeof HTMLMediaElement !== 'undefined' && 'setSinkId' in HTMLMediaElement.prototype;

/**
 * Chọn thiết bị phát tiếng cuộc gọi.
 * - iPhone / iPad (app và Safari): WebKit tự liệt kê và đổi loa, xem `useIosAudioOutput`; luôn hiện danh sách, iOS cũ không cho chọn thì ẩn nút.
 * - App Android: native liệt kê thiết bị (loa ngoài, loa trong, tai nghe Bluetooth / có dây…) và cho chọn.
 *   Chỉ có loa ngoài + loa trong thì giữ nút bật/tắt như cũ; có thêm tai nghe thì `listMode` = true, giao diện hiện danh sách.
 *   Mặc định: tai nghe đang cắm (nếu có), không thì loa ngoài. App cũ chưa có danh sách: nút loa ngoài/trong như trước.
 * - Trình duyệt web: chỉ Chrome/Edge (máy tính, Android) có setSinkId, còn Safari máy tính và Firefox thì tùy phiên bản.
 *   Gọi được tên cả hai loại (loa, ốp tai/tai nghe): nút bật/tắt loa ngoài.
 *   Không gọi được tên nhưng có từ 2 thiết bị phát (máy tính: loa laptop, tai nghe, màn hình…): nút bấm lần lượt chuyển thiết bị, tên thiết bị hiện ở `label`.
 *   Còn lại: `available = false`, giao diện ẩn nút.
 * Cần quyền micro đã cấp (đang gọi) thì trình duyệt mới trả tên thiết bị.
 */
export function useAudioOutput(enabled: boolean, callId: string, remoteStream: MediaStream | null) {
  const ios = isIosWebKit();
  const iosOutput = useIosAudioOutput(ios && enabled, callId, remoteStream);
  const native = NativeCall.isAndroid();
  const [outputs, setOutputs] = useState<Outputs | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [picked, setPicked] = useState(0);
  // App native: danh sách thiết bị do native trả; `legacy` = app cũ chưa có danh sách (chỉ có nút loa ngoài/trong)
  const [nativeList, setNativeList] = useState<AudioOutputDevice[]>([]);
  const [legacy, setLegacy] = useState(false);

  useEffect(() => {
    if (!native || !enabled) return;
    let alive = true;
    let off: () => void = () => undefined;
    const init = async () => {
      await NativeCall.requestBluetoothAccess(); // Android 12+: không có quyền này thì không thấy tai nghe Bluetooth
      let list = await NativeCall.getAudioOutputs();
      if (!alive) return;
      if (list.length === 0) {
        setLegacy(true);
        return;
      }
      const target = list.find((d) => d.kind === 'bluetooth' || d.kind === 'wired') ?? list.find((d) => d.kind === 'speaker');
      if (target && !target.selected && (await NativeCall.setAudioOutput(target.id))) list = await NativeCall.getAudioOutputs();
      if (alive) setNativeList(list);
    };
    void init();
    void NativeCall.onAudioOutputsChanged((list) => alive && setNativeList(list)).then((remove) => {
      off = remove;
      if (!alive) remove();
    });
    return () => {
      alive = false;
      off();
    };
  }, [native, enabled]);

  useEffect(() => {
    if (native && enabled && legacy) void NativeCall.setSpeaker(speakerOn);
  }, [native, enabled, legacy, speakerOn]);

  useEffect(() => {
    if (native || ios || !enabled || !supportsSink() || !navigator.mediaDevices?.enumerateDevices) return;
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
  }, [native, ios, enabled]);

  /** Chọn một thiết bị trong danh sách native rồi đọc lại để biết thiết bị đang dùng thật sự */
  const choose = useCallback(async (id: string) => {
    if (await NativeCall.setAudioOutput(id)) setNativeList(await NativeCall.getAudioOutputs());
  }, []);

  const choices = (ios ? iosOutput.devices : nativeList).map(toChoice);
  const selected = choices.find((c) => c.selected);
  // Có thêm thiết bị ngoài loa ngoài / loa trong: hiện danh sách chọn; chỉ hai loa thì giữ nút bật/tắt
  const listMode = ios || (native && nativeList.length >= 3);
  const cycle = !native && !outputs && devices.length >= 2;

  const toggle = useCallback(() => {
    if (native && !legacy) {
      const target = selected?.kind === 'speaker' ? choices.find((c) => c.kind === 'earpiece') : choices.find((c) => c.kind === 'speaker');
      if (target) void choose(target.id);
      return;
    }
    if (cycle) setPicked((i) => (i + 1) % devices.length);
    else setSpeakerOn((on) => !on);
  }, [native, legacy, selected, choices, choose, cycle, devices.length]);

  const current = cycle ? devices[picked % devices.length] : undefined;
  const sinkId = native ? undefined : outputs ? (speakerOn ? outputs.speaker : outputs.inner) : current?.id;
  const kind: AudioOutputKind = ios || (native && !legacy) ? (selected?.kind ?? 'speaker') : speakerOn ? 'speaker' : 'earpiece';
  return {
    available: ios ? choices.length >= 2 : native || !!outputs || cycle,
    cycle,
    speakerOn: ios || (native && !legacy) ? kind === 'speaker' : speakerOn,
    /** Loại thiết bị đang phát (để chọn biểu tượng) */
    kind,
    /** Danh sách thiết bị để người dùng chọn; chỉ dùng khi `listMode` */
    choices,
    listMode,
    choose: ios ? iosOutput.choose : choose,
    toggle,
    sinkId,
    label: current?.label,
  };
}
