import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { reportChatCallDiagnostic } from '@/actions/chat';
import type { AudioOutputDevice, AudioOutputKind } from '@/types';
import { NativeCall } from '@/utils/native-call';

/** Mã của mục "tai nghe do iOS tự chọn": trả loa về mặc định của hệ thống */
const SYSTEM_ROUTE = '';
/** Chờ WebKit dựng xong đường phát của luồng mới rồi mới áp lại lựa chọn */
const REAPPLY_MS = 600;

/** iPhone / iPad: app XTTech hoặc trình duyệt (mọi trình duyệt iOS đều chạy WebKit) */
export const isIosWebKit = (): boolean => NativeCall.isIos() || (typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent));

/** Nhãn do iOS đặt theo ngôn ngữ máy; không nhận ra thì `other` và giao diện hiện nguyên tên */
const kindOf = (label: string): AudioOutputKind => {
  if (/airpods|bluetooth|buds/i.test(label)) return 'bluetooth';
  if (/headphone|headset|tai nghe/i.test(label)) return 'wired';
  if (/receiver|earpiece|loa trong|loa thoại|ống nghe|bộ thu/i.test(label)) return 'earpiece';
  if (/speaker|loa/i.test(label)) return 'speaker';
  return 'other';
};

type Output = Omit<AudioOutputDevice, 'selected'>;

const listOutputs = async (): Promise<Output[]> => {
  const all = await navigator.mediaDevices.enumerateDevices();
  const outputs = all
    .filter((d) => d.kind === 'audiooutput' && d.deviceId && d.deviceId !== 'default')
    .map((d): Output => ({ id: d.deviceId, kind: kindOf(d.label), name: d.label || 'Thiết bị phát' }));
  if (outputs.length === 0) return []; // iOS dưới 26: trang web không được chọn loa
  // Hai thiết bị cùng loại (vd loa Bluetooth tên "... Speaker"): hiện tên thật để phân biệt
  const list = outputs.map((o): Output => (outputs.filter((x) => x.kind === o.kind).length > 1 ? { ...o, kind: 'other' } : o));
  // Tai nghe chỉ thấy ở phía micro: vẫn chọn được bằng cách trả về mặc định, iOS tự đưa tiếng sang tai nghe đang kết nối
  const headset = all.find((d) => d.kind === 'audioinput' && d.label && !/iphone|ipad|default/i.test(d.label));
  const hasHeadset = list.some((o) => o.kind !== 'speaker' && o.kind !== 'earpiece');
  if (headset && !hasHeadset) list.push({ id: SYSTEM_ROUTE, kind: 'bluetooth', name: headset.label });
  return list;
};

/**
 * Phần tử phụ phát một luồng im lặng tạo tại máy, chỉ dùng để đổi loa. WebKit trên iOS có một đường ra chung nên tiếng cuộc gọi đổi theo.
 * Không gọi `setSinkId` trên phần tử phát tiếng người kia: với luồng WebRTC một track, WebKit báo thành công nhưng loa không đổi
 * (https://bugs.webkit.org/show_bug.cgi?id=320087).
 */
const createSteer = () => {
  const context = new AudioContext();
  const source = context.createOscillator();
  const gain = context.createGain();
  const output = context.createMediaStreamDestination();
  gain.gain.value = 0.0001; // không nghe thấy, nhưng vẫn là luồng có tiếng
  source.connect(gain).connect(output);
  source.start();
  const element = new Audio();
  element.srcObject = output.stream;
  const play = () => void element.play().catch(() => undefined);
  return {
    /** Phải gọi ngay trong thao tác bấm (WebKit yêu cầu), không `await` gì trước */
    select: (id: string): Promise<void> => {
      const applied = element.setSinkId(id);
      void context.resume().catch(() => undefined);
      play();
      return applied;
    },
    /** Phát lại từ đầu thì WebKit áp lại loa đã chọn; không cần thao tác bấm */
    reapply: () => {
      element.pause();
      play();
    },
    dispose: () => {
      element.pause();
      element.srcObject = null;
      void context.close().catch(() => undefined);
    },
  };
};

/** Chọn loa ngoài / loa trong / tai nghe trên iPhone. Người dùng chưa đổi loa thì không tạo gì thêm, cuộc gọi chạy như thường */
export function useIosAudioOutput(enabled: boolean, callId: string, remoteStream: MediaStream | null) {
  const [outputs, setOutputs] = useState<Output[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const steer = useRef<ReturnType<typeof createSteer> | null>(null);

  const report = useCallback(
    // `callId` rỗng (khách): không gửi, API chẩn đoán cần đăng nhập
    (detail: Record<string, unknown>) => void (callId && reportChatCallDiagnostic({ callId, event: 'audio_output', detail }).catch(() => undefined)),
    [callId],
  );

  useEffect(() => {
    if (!enabled || !('setSinkId' in HTMLMediaElement.prototype)) return;
    let alive = true;
    const scan = async () => {
      const list = await listOutputs();
      if (!alive) return;
      setOutputs(list);
      report({ kinds: list.map((o) => o.kind).join(',') }); // chỉ loại thiết bị, không gửi tên tai nghe
    };
    const onChange = () => void scan().catch(() => undefined);
    onChange();
    navigator.mediaDevices.addEventListener('devicechange', onChange);
    return () => {
      alive = false;
      navigator.mediaDevices.removeEventListener('devicechange', onChange);
      steer.current?.dispose();
      steer.current = null;
      setOutputs([]);
      setPicked(null);
    };
  }, [enabled, report]);

  // Luồng người kia đổi (chuyển sang video, nối lại) hoặc app trở lại phía trước: WebKit có thể kéo về loa ngoài
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const reapply = () => {
      clearTimeout(timer);
      timer = setTimeout(() => steer.current?.reapply(), REAPPLY_MS);
    };
    const onVisible = () => document.visibilityState === 'visible' && reapply();
    reapply();
    remoteStream?.addEventListener('addtrack', reapply);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearTimeout(timer);
      remoteStream?.removeEventListener('addtrack', reapply);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, remoteStream]);

  const choose = useCallback(
    async (id: string) => {
      const kind = outputs.find((o) => o.id === id)?.kind;
      try {
        steer.current ??= createSteer();
        await steer.current.select(id);
        setPicked(id);
        report({ kind, ok: true });
      } catch (e) {
        report({ kind, ok: false, error: e instanceof Error ? e.name : 'unknown' });
      }
    },
    [outputs, report],
  );

  // Chưa chọn (hoặc thiết bị đã chọn vừa rút): iOS dùng tai nghe đang kết nối, không có thì loa ngoài
  const devices = useMemo((): AudioOutputDevice[] => {
    const current =
      outputs.find((o) => o.id === picked) ??
      outputs.find((o) => o.kind === 'bluetooth' || o.kind === 'wired') ??
      outputs.find((o) => o.kind === 'speaker');
    return outputs.map((o) => ({ ...o, selected: o.id === current?.id }));
  }, [outputs, picked]);

  return { devices, choose };
}
