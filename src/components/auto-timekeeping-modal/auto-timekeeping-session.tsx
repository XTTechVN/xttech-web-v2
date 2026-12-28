'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Camera, LogIn, LogOut, RefreshCw } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { autoTimekeeping } from '@/actions';
import { Textarea } from '@/components';
import { Button, DrawerBody, DrawerFooter } from '@/components-remake';
import { BASE_API_URL } from '@/config';
import { useAuthStore } from '@/stores';
import type { Attendance, AttendanceReasonCode, TimekeepingType } from '@/types';
import { getClientPlatform, getErrorCode, NativeTracking, showErrorToast } from '@/utils';
import {
  TimekeepingCameraBox,
  UNSUPPORTED_CAMERA_MESSAGE,
  useIsWebRtcSupported,
  type TimekeepingCameraBoxHandle,
  type TimekeepingStep,
} from './timekeeping-camera-box';
import { TimekeepingLocationCard } from './timekeeping-location-card';
import { useAttendanceLocation } from './use-attendance-location';

function subscribeClock(callback: () => void): () => void {
  const id = setInterval(callback, 1000);
  return () => clearInterval(id);
}

function getClockSecondSnapshot(): number {
  return Math.floor(Date.now() / 1000);
}

function getClockSecondServerSnapshot(): number {
  return 0;
}

export interface AutoTimekeepingSessionProps {
  isOpen: boolean;
  hasCheckedIn: boolean;
  /** Vào ca sau: đóng luôn ca trước quên chấm ra */
  closePrevious?: boolean;
  /** Câu giải thích ở đầu form */
  notice?: string;
  /** Các lối ra khác, nằm dưới nút chấm công */
  extra?: React.ReactNode;
  /** Lịch sử chấm công đã thay đổi ở nơi khác, form này không còn đúng */
  onStale: () => void;
  onSuccess: (attendance: Attendance) => void;
  onSubmittingChange: (submitting: boolean) => void;
  /** Đang vướng gì khiến chưa chấm được; null khi hết vướng */
  onProblemChange?: (problem: AttendanceReasonCode | null) => void;
}

export function AutoTimekeepingSession({
  isOpen,
  hasCheckedIn,
  closePrevious,
  notice,
  extra,
  onStale,
  onSuccess,
  onSubmittingChange,
  onProblemChange,
}: AutoTimekeepingSessionProps) {
  const queryClient = useQueryClient();
  const cameraBoxRef = useRef<TimekeepingCameraBoxHandle>(null);

  const [step, setStep] = useState<TimekeepingStep>('camera');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [capturedFile, setCapturedFile] = useState<File | null>(null);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [submitFailed, setSubmitFailed] = useState(false);

  const isWebRtcSupported = useIsWebRtcSupported();
  const effectiveCameraError = !isWebRtcSupported ? UNSUPPORTED_CAMERA_MESSAGE : cameraError;

  const epochSeconds = useSyncExternalStore(
    subscribeClock,
    getClockSecondSnapshot,
    getClockSecondServerSnapshot,
  );

  const nowDate = epochSeconds > 0 ? new Date(epochSeconds * 1000) : null;
  const currentTime = nowDate
    ? nowDate.toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '--:--:--';
  const currentDate = nowDate
    ? nowDate.toLocaleDateString('vi-VN', {
        weekday: 'long',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      })
    : '';

  const cameraSettlementRef = useRef<{ promise: Promise<void>; resolve: () => void } | null>(null);
  const getCameraSettlement = useCallback(() => {
    if (!cameraSettlementRef.current) {
      let resolveFn = () => {};
      const promise = new Promise<void>((resolve) => {
        resolveFn = resolve;
      });
      cameraSettlementRef.current = { promise, resolve: resolveFn };
    }
    return cameraSettlementRef.current;
  }, []);

  const waitForCameraPrompt = useCallback(
    () => getCameraSettlement().promise,
    [getCameraSettlement],
  );
  const notifyCameraSettled = useCallback(() => {
    getCameraSettlement().resolve();
  }, [getCameraSettlement]);

  const actionType: TimekeepingType = hasCheckedIn ? 'check_out' : 'check_in';

  const {
    location,
    locationFailure,
    isLocating,
    retryLocation,
    requestPermissionAndRetry,
    openAppSettings,
    openLocationSettings,
    upgradeToAlwaysPermission,
    pauseForExternalCapture,
    notifyExternalCaptureReturned,
  } = useAttendanceLocation({
    enabled: isOpen,
    actionType,
    waitForCameraPrompt,
  });

  const problem: AttendanceReasonCode | null =
    effectiveCameraError && !capturedFile ? 'camera' : locationFailure && !location ? 'gps' : submitFailed ? 'network' : null;
  useEffect(() => {
    onProblemChange?.(problem);
  }, [problem, onProblemChange]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleCaptured = useCallback((file: File, nextPreviewUrl: string) => {
    setCapturedFile(file);
    setPreviewUrl(nextPreviewUrl);
    setStep('preview');
  }, []);

  const handleRetake = useCallback(() => {
    setPreviewUrl(null);
    setCapturedFile(null);
    setStep('camera');
    setCameraError(null);
    if (!isWebRtcSupported) {
      cameraBoxRef.current?.openNativeCamera();
    }
  }, [isWebRtcSupported]);

  const refreshAttendance = () =>
    Promise.all(
      ['my-today-attendance', 'attendances', 'dashboard-summary', 'attendance-gate'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
    );

  const handleSubmit = async (type: TimekeepingType) => {
    if (!capturedFile) {
      toast.error('Vui lòng chụp ảnh trước khi chấm công.');
      return;
    }
    if (!location) {
      toast.error('Chưa lấy được vị trí GPS. Vui lòng thử lại.');
      return;
    }

    setIsSubmitting(true);
    onSubmittingChange(true);
    try {
      const attendance = await autoTimekeeping(
        {
          latitude: location.lat,
          longitude: location.lng,
          accuracy: location.accuracy,
          locationSource: location.source,
          isPreciseLocation: location.isPrecise,
          note: note || undefined,
          type,
          closePrevious: closePrevious || undefined,
          platform: getClientPlatform(),
        },
        capturedFile,
      );

      if (Capacitor.isNativePlatform()) {
        try {
          if (type === 'check_in') {
            const authState = useAuthStore.getState();
            await NativeTracking.startTracking({
              token: authState.accessToken,
              refreshToken: authState.refreshToken,
              apiUrl: BASE_API_URL,
            });
          } else if (type === 'check_out') {
            await NativeTracking.stopTracking();
          }
        } catch (nativeErr: unknown) {
          console.warn('[AutoTimekeepingModal] Không thể cập nhật Native Tracking tức thời:', nativeErr);
        }
      }

      await refreshAttendance();

      const label = type === 'check_in' ? 'Check-in' : 'Check-out';
      toast.success(`${label} thành công!`);
      onSuccess(attendance);
    } catch (err: unknown) {
      setSubmitFailed(true);
      showErrorToast(err, 'Chấm công thất bại, vui lòng thử lại');
      // Ca đã đóng ở nơi khác (hệ thống hoặc máy khác): đóng form, để lần bấm tiếp theo không thành vào ca nhầm
      if (getErrorCode(err) === 'NO_OPEN_SESSION') {
        onStale();
        await refreshAttendance();
      }
    } finally {
      setIsSubmitting(false);
      onSubmittingChange(false);
    }
  };

  const timeParts = currentTime.split(':');

  return (
    <>
      <DrawerBody>
        <div className="flex flex-col gap-5 pt-5">
          {notice && <p className="rounded-control bg-primary/5 px-3 py-2.5 text-sm text-slate-700">{notice}</p>}
          {/* Giờ hiện tại: số lớn, mảnh; giây và ngày chữ nhỏ, nhạt */}
          <div className="flex items-end justify-between gap-3">
            <p className="font-heading text-5xl font-light leading-none tracking-tight tabular-nums text-slate-900">
              {timeParts[0]}:{timeParts[1]}
              <span className="ml-1 text-xl text-slate-400">{timeParts[2]}</span>
            </p>
            <p className="pb-1 text-right text-sm capitalize text-slate-500">{currentDate}</p>
          </div>

          <TimekeepingCameraBox
            ref={cameraBoxRef}
            isOpen={isOpen}
            step={step}
            previewUrl={previewUrl}
            isWebRtcSupported={isWebRtcSupported}
            cameraError={effectiveCameraError}
            onCameraErrorChange={setCameraError}
            onCaptured={handleCaptured}
            onCameraSettled={notifyCameraSettled}
            onBeforeExternalCapture={pauseForExternalCapture}
            onAfterExternalCapture={notifyExternalCaptureReturned}
          />

          <TimekeepingLocationCard
            location={location}
            locationFailure={locationFailure}
            isLocating={isLocating}
            onRetry={retryLocation}
            onRequestPermission={requestPermissionAndRetry}
            onOpenSettings={openAppSettings}
            onOpenLocationSettings={openLocationSettings}
            onUpgradeAlwaysPermission={upgradeToAlwaysPermission}
          />

          <Textarea
            label="Ghi chú (không bắt buộc)"
            placeholder="Ví dụ: đi công tác, làm việc ngoài văn phòng"
            rows={2}
            fullWidth
            value={note}
            disabled={isSubmitting}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </DrawerBody>

      <DrawerFooter>
        {step === 'camera' ? (
          <Button
            className="w-full"
            icon={<Camera size={18} />}
            disabled={isSubmitting}
            onClick={() =>
              effectiveCameraError ? cameraBoxRef.current?.openNativeCamera() : cameraBoxRef.current?.captureFromVideo()
            }
          >
            {effectiveCameraError ? 'Mở camera máy' : 'Chụp ảnh'}
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" icon={<RefreshCw size={16} />} disabled={isSubmitting} onClick={handleRetake}>
              Chụp lại
            </Button>
            <Button
              id={hasCheckedIn ? 'btn-check-out' : 'btn-check-in'}
              className="flex-1"
              icon={hasCheckedIn ? <LogOut size={18} /> : <LogIn size={18} />}
              disabled={!location}
              loading={isSubmitting}
              onClick={() => handleSubmit(actionType)}
            >
              {hasCheckedIn ? 'Xác nhận check-out' : 'Xác nhận check-in'}
            </Button>
          </div>
        )}
        {extra}
      </DrawerFooter>
    </>
  );
}
