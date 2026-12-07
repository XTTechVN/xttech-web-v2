'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useSyncExternalStore,
} from 'react';
import { Camera, RefreshCw } from 'lucide-react';
import { Button } from '@/components-remake';

export type TimekeepingStep = 'camera' | 'preview';

export const UNSUPPORTED_CAMERA_MESSAGE =
  'Thiết bị không hỗ trợ xem camera trực tiếp. Bấm "Mở camera máy" để chụp ảnh.';

type LegacyGetUserMediaFn = (
  constraints: MediaStreamConstraints,
  success: (stream: MediaStream) => void,
  error: (err: unknown) => void,
) => void;

interface NavigatorWithLegacyMedia extends Navigator {
  webkitGetUserMedia?: LegacyGetUserMediaFn;
  mozGetUserMedia?: LegacyGetUserMediaFn;
  getUserMedia?: LegacyGetUserMediaFn;
}

const emptySubscribe = () => () => {};

function getWebRtcSupportSnapshot(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as NavigatorWithLegacyMedia;
  return Boolean(
    navigator.mediaDevices?.getUserMedia ||
      nav.webkitGetUserMedia ||
      nav.mozGetUserMedia ||
      nav.getUserMedia,
  );
}

function getWebRtcSupportServerSnapshot(): boolean {
  return false;
}

export function useIsWebRtcSupported(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    getWebRtcSupportSnapshot,
    getWebRtcSupportServerSnapshot,
  );
}

async function requestMediaStream(constraints: MediaStreamConstraints): Promise<MediaStream> {
  if (typeof navigator === 'undefined') {
    throw new Error('NOT_SUPPORTED');
  }
  if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
    return navigator.mediaDevices.getUserMedia(constraints);
  }
  const nav = navigator as NavigatorWithLegacyMedia;
  const legacyGUM = nav.webkitGetUserMedia || nav.mozGetUserMedia || nav.getUserMedia;
  if (legacyGUM) {
    return new Promise<MediaStream>((resolve, reject) => {
      legacyGUM.call(navigator, constraints, resolve, reject);
    });
  }
  throw new Error('NOT_SUPPORTED');
}

function mapCameraErrorMessage(err: unknown): string {
  const error = err as { name?: string; message?: string } | null;
  const errName = error?.name || '';

  if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError' || errName === 'SecurityError') {
    return 'Chưa có quyền dùng camera. Hãy cho phép camera trong cài đặt trình duyệt hoặc ứng dụng.';
  }
  if (errName === 'NotReadableError' || errName === 'TrackStartError') {
    return 'Camera đang được ứng dụng khác sử dụng. Hãy đóng ứng dụng đó rồi thử lại.';
  }
  if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError' || errName === 'OverconstrainedError') {
    return 'Không tìm thấy camera phù hợp trên thiết bị.';
  }
  console.warn('[TimekeepingCamera]', errName, error?.message);
  return 'Không mở được camera. Hãy kiểm tra quyền camera và thử lại.';
}

export interface TimekeepingCameraBoxHandle {
  captureFromVideo: () => void;
  openNativeCamera: () => void;
}

export interface TimekeepingCameraBoxProps {
  isOpen: boolean;
  step: TimekeepingStep;
  previewUrl: string | null;
  isWebRtcSupported: boolean;
  cameraError: string | null;
  onCameraErrorChange: (message: string | null) => void;
  onCaptured: (file: File, previewUrl: string) => void;
  onCameraSettled: () => void;
  onBeforeExternalCapture: () => void;
  onAfterExternalCapture: () => void;
}

export const TimekeepingCameraBox = forwardRef<
  TimekeepingCameraBoxHandle,
  TimekeepingCameraBoxProps
>(function TimekeepingCameraBox(
  {
    isOpen,
    step,
    previewUrl,
    isWebRtcSupported,
    cameraError,
    onCameraErrorChange,
    onCaptured,
    onCameraSettled,
    onBeforeExternalCapture,
    onAfterExternalCapture,
  },
  ref,
) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestIdRef = useRef(0);

  const stopActiveStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const startCameraStream = useCallback(async () => {
    if (!isWebRtcSupported) {
      onCameraSettled();
      return;
    }

    const requestId = ++requestIdRef.current;
    stopActiveStream();

    try {
      let stream: MediaStream | null = null;
      try {
        stream = await requestMediaStream({
          video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch {
        try {
          stream = await requestMediaStream({
            video: { facingMode: 'user' },
            audio: false,
          });
        } catch {
          stream = await requestMediaStream({
            video: true,
            audio: false,
          });
        }
      }

      if (requestId !== requestIdRef.current) {
        stream?.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      onCameraErrorChange(null);
    } catch (err: unknown) {
      if (requestId !== requestIdRef.current) {
        return;
      }
      onCameraErrorChange(mapCameraErrorMessage(err));
    } finally {
      onCameraSettled();
    }
  }, [isWebRtcSupported, onCameraErrorChange, onCameraSettled, stopActiveStream]);

  useEffect(() => {
    if (!isOpen || step !== 'camera') {
      requestIdRef.current += 1;
      stopActiveStream();
      return;
    }

    if (!isWebRtcSupported) {
      onCameraSettled();
      return;
    }

    void startCameraStream();

    return () => {
      requestIdRef.current += 1;
      stopActiveStream();
    };
  }, [isOpen, isWebRtcSupported, onCameraSettled, startCameraStream, step, stopActiveStream]);

  const handleCapture = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `timekeeping-${Date.now()}.jpg`, { type: 'image/jpeg' });
        const url = URL.createObjectURL(blob);
        requestIdRef.current += 1;
        stopActiveStream();
        onCameraErrorChange(null);
        onCaptured(file, url);
      },
      'image/jpeg',
      0.9,
    );
  }, [onCameraErrorChange, onCaptured, stopActiveStream]);

  const handleOpenNativeCamera = useCallback(() => {
    onBeforeExternalCapture();
    fileInputRef.current?.click();
  }, [onBeforeExternalCapture]);

  const handleRetryCamera = useCallback(() => {
    onCameraErrorChange(null);
    void startCameraStream();
  }, [onCameraErrorChange, startCameraStream]);

  const handleNativeFileCapture = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) {
        onAfterExternalCapture();
        return;
      }

      const url = URL.createObjectURL(file);
      requestIdRef.current += 1;
      stopActiveStream();
      onCameraErrorChange(null);
      onCaptured(file, url);
      onAfterExternalCapture();
    },
    [onAfterExternalCapture, onCameraErrorChange, onCaptured, stopActiveStream],
  );

  useImperativeHandle(
    ref,
    () => ({
      captureFromVideo: handleCapture,
      openNativeCamera: handleOpenNativeCamera,
    }),
    [handleCapture, handleOpenNativeCamera],
  );

  return (
    <>
      {/* Khung ảnh tối giản: không nhãn, không khung ngắm; lỗi camera hiện gọn trên nền sáng */}
      <div className="relative aspect-square w-full flex-none overflow-hidden rounded-block bg-slate-100 md:aspect-[4/3]">
        {step === 'camera' && !cameraError && (
          <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" style={{ transform: 'scaleX(-1)' }} />
        )}
        {step === 'preview' && previewUrl && <img src={previewUrl} alt="Ảnh chụp chấm công" className="h-full w-full object-cover" />}

        {step === 'camera' && cameraError && (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-5 text-center">
            <Camera size={24} strokeWidth={1.5} className="text-slate-400" />
            <p className="max-w-xs text-sm leading-relaxed text-slate-600">{cameraError}</p>
            <div className="flex items-center gap-2">
              <Button variant="outline" icon={<Camera size={16} />} onClick={handleOpenNativeCamera}>
                Mở camera máy
              </Button>
              {isWebRtcSupported && (
                <Button variant="ghost" icon={<RefreshCw size={16} />} onClick={handleRetryCamera}>
                  Thử lại
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      <canvas ref={canvasRef} className="hidden" />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="user"
        className="hidden"
        onChange={handleNativeFileCapture}
      />
    </>
  );
});
