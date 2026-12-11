'use client';

import { useState, useSyncExternalStore } from 'react';
import { Capacitor } from '@capacitor/core';
import { Loader2, MapPin, RefreshCw, Settings } from 'lucide-react';
import { Button, Chip } from '@/components-remake';
import { cn } from '@/utils/cn';
import { googleMapsPinUrl } from '@/utils/navigation';
import {
  COARSE_ACCURACY_BANNER,
  DIAG_SOURCE_LABELS,
  getLocationErrorGuidance,
  WHEN_IN_USE_CHECKIN_BANNER,
  type DiagGuidePlatform,
} from '@/config';
import type { HybridLocationFailure, HybridLocationFix } from '@/types';

const emptySubscribe = () => () => {};

function getGuidePlatformSnapshot(): DiagGuidePlatform {
  if (typeof navigator === 'undefined') return 'android';
  const ua = navigator.userAgent || '';
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
  if (/android/i.test(ua)) return 'android';
  return 'desktop';
}

function getGuidePlatformServerSnapshot(): DiagGuidePlatform {
  return 'android';
}

export interface TimekeepingLocationCardProps {
  location: HybridLocationFix | null;
  locationFailure: HybridLocationFailure | null;
  isLocating: boolean;
  onRetry: () => void;
  onRequestPermission: () => void;
  onOpenSettings: () => void;
  onOpenLocationSettings: () => void;
  onUpgradeAlwaysPermission: () => void;
}

export function TimekeepingLocationCard({
  location,
  locationFailure,
  isLocating,
  onRetry,
  onRequestPermission,
  onOpenSettings,
  onOpenLocationSettings,
  onUpgradeAlwaysPermission,
}: TimekeepingLocationCardProps) {
  const defaultGuidePlatform = useSyncExternalStore(
    emptySubscribe,
    getGuidePlatformSnapshot,
    getGuidePlatformServerSnapshot,
  );
  const [selectedPlatform, setSelectedPlatform] = useState<DiagGuidePlatform | null>(null);
  const guidePlatform = selectedPlatform ?? defaultGuidePlatform;

  const isNative = Capacitor.isNativePlatform();
  const isIosWhenInUse =
    Capacitor.getPlatform() === 'ios' &&
    Boolean(location && location.authorizationStatus === 'when_in_use');

  const mapsEmbedUrl = location ? `https://maps.google.com/maps?q=${location.lat},${location.lng}&z=16&output=embed` : null;
  const mapsLinkUrl = location ? googleMapsPinUrl(location.lat, location.lng) : null;

  const guidance = locationFailure ? getLocationErrorGuidance(locationFailure) : null;

  const handleGuidancePrimaryAction = () => {
    if (!guidance) {
      onRetry();
      return;
    }
    switch (guidance.primaryAction) {
      case 'open_settings':
        onOpenSettings();
        break;
      case 'open_location_settings':
        onOpenLocationSettings();
        break;
      case 'request_permission':
        onRequestPermission();
        break;
      default:
        onRetry();
        break;
    }
  };

  const PLATFORMS: { value: DiagGuidePlatform; label: string }[] = [
    { value: 'android', label: 'Android' },
    { value: 'ios', label: 'iPhone' },
    { value: 'desktop', label: 'Máy tính' },
  ];

  // Một dòng trạng thái vị trí; chỉ mở rộng khi có lỗi cần hướng dẫn hoặc cảnh báo
  return (
    <div className="rounded-block border border-slate-200 px-3 py-2.5">
      <div className="flex items-center gap-3">
        <MapPin size={18} strokeWidth={1.75} className={cn('flex-none', location ? 'text-primary' : guidance ? 'text-amber-500' : 'text-slate-400')} />
        <div className="min-w-0 flex-1">
          {location ? (
            <>
              <p className="text-sm text-slate-900">Đã xác định vị trí</p>
              <p className={cn('text-xs tabular-nums', location.isCoarseWarning ? 'text-amber-600' : 'text-slate-500')} title={DIAG_SOURCE_LABELS[location.source]}>
                Sai số ±{location.accuracy} m{location.isRefining && ' · đang tinh chỉnh'}
              </p>
            </>
          ) : guidance ? (
            <>
              <p className="text-sm text-slate-900">{guidance.title}</p>
              <p className="text-xs text-slate-500">{guidance.description}</p>
            </>
          ) : (
            <p className="flex items-center gap-2 text-sm text-slate-500">
              {isLocating && <Loader2 size={14} className="animate-spin" />}
              {isLocating ? 'Đang xác định vị trí…' : 'Chưa có vị trí'}
            </p>
          )}
        </div>
        {mapsLinkUrl && (
          <a
            href={mapsLinkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-none rounded-control px-2 py-1 text-sm text-primary transition md:hover:bg-primary/10"
          >
            Bản đồ
          </a>
        )}
        {(location || (!guidance && !isLocating)) && (
          <button
            type="button"
            onClick={onRetry}
            disabled={isLocating}
            aria-label="Cập nhật lại vị trí"
            title="Cập nhật lại vị trí"
            className="flex size-10 flex-none cursor-pointer items-center justify-center rounded-control text-slate-500 transition active:bg-slate-100 disabled:opacity-50 md:size-8 md:hover:bg-slate-100"
          >
            <RefreshCw size={15} className={isLocating ? 'animate-spin' : ''} />
          </button>
        )}
      </div>

      {mapsEmbedUrl && (
        <div className="mt-2.5 h-36 overflow-hidden rounded-control bg-slate-100">
          <iframe
            src={mapsEmbedUrl}
            title="Vị trí hiện tại trên bản đồ"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-full w-full border-0"
          />
        </div>
      )}

      {!location && guidance && (
        <div className="mt-3 flex flex-col gap-3 border-t border-slate-100 pt-3">
          <div className="flex gap-2">
            {PLATFORMS.map((p) => (
              <Chip key={p.value} selected={guidePlatform === p.value} onClick={() => setSelectedPlatform(p.value)} className="min-h-8 px-2.5 text-xs">
                {p.label}
              </Chip>
            ))}
          </div>
          <p className="text-sm leading-relaxed text-slate-600">{guidance.steps[guidePlatform]}</p>
          <div className="flex justify-end gap-2">
            {guidance.primaryAction !== 'retry' && (
              <Button variant="ghost" icon={<RefreshCw size={15} />} disabled={isLocating} onClick={onRetry}>
                Thử lại
              </Button>
            )}
            <Button
              variant="outline"
              icon={guidance.primaryAction === 'retry' ? <RefreshCw size={15} className={isLocating ? 'animate-spin' : ''} /> : <Settings size={15} />}
              disabled={isLocating}
              onClick={handleGuidancePrimaryAction}
            >
              {isLocating ? 'Đang lấy…' : guidance.primaryActionLabel}
            </Button>
          </div>
        </div>
      )}

      {location?.isCoarseWarning && (
        <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
          <p className="text-xs leading-relaxed text-amber-700">{COARSE_ACCURACY_BANNER}</p>
          {isNative && (
            <Button variant="outline" className="self-start" icon={<Settings size={15} />} onClick={onOpenSettings}>
              Mở cài đặt
            </Button>
          )}
        </div>
      )}

      {isIosWhenInUse && (
        <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
          <p className="text-xs leading-relaxed text-slate-600">{WHEN_IN_USE_CHECKIN_BANNER}</p>
          <Button variant="outline" className="self-start" icon={<Settings size={15} />} onClick={onUpgradeAlwaysPermission}>
            Mở cài đặt
          </Button>
        </div>
      )}
    </div>
  );
}
