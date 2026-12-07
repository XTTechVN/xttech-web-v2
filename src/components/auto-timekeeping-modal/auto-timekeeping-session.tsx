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
import type { TimekeepingType } from '@/types';
import { getClientPlatform, NativeTracking, showErrorToast } from '@/utils';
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
  onClose: () => void;
  onSuccess?: () => void;
  onSubmittingChange: (submitting: boolean) => void;
}

export function AutoTimekeepingSession({
  isOpen,
  hasCheckedIn,
  onClose,
  onSuccess,
  onSubmittingChange,
}: AutoTimekeepingSessionProps) {
  const queryClient = useQueryClient();
  const cameraBoxRef = useRef<TimekeepingCameraBoxHandle>(null);

  const [step, setStep] = useState<TimekeepingStep>('camera');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [capturedFile, setCapturedFile] = useState<File | null>(null);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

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
      await autoTimekeeping(
        {
          latitude: location.lat,
          longitude: location.lng,
          accuracy: location.accuracy,
          locationSource: location.source,
          isPreciseLocation: location.isPrecise,
          note: note || undefined,
          type,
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

      await queryClient.invalidateQueries({ queryKey: ['my-today-attendance'] });
      await queryClient.invalidateQueries({ queryKey: ['attendances'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });

      const label = type === 'check_in' ? 'Check-in' : 'Check-out';
      toast.success(`${label} thành công!`);
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      showErrorToast(err, 'Chấm công thất bại, vui lòng thử lại');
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
      </DrawerFooter>
    </>
  );
}
