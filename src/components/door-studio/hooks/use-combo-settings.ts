import { useCallback, useState } from 'react';
import type { ComboSetResult, ComboTarget } from '@/types';

export type ComboOverrides = Record<string, Record<string, number>>;

export interface ComboSettings {
  /** Combo đang để backend tự điền số bộ */
  autoIds: number[];
  targets: Record<string, ComboTarget>;
  overrides: ComboOverrides;
}

const EMPTY: ComboSettings = { autoIds: [], targets: {}, overrides: {} };

const withoutKey = <T,>(record: Record<string, T>, key: string): Record<string, T> =>
  Object.fromEntries(Object.entries(record).filter(([k]) => k !== key));

const asRecord = <T,>(raw: unknown): Record<string, T> =>
  raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, T>) : {};

/** Ba khóa luôn được gửi (kể cả rỗng): payload trải từ cấu hình cũ nên bỏ khóa thì giá trị đã xóa sẽ sống lại. */
export function toComboSettingsPayload(settings: ComboSettings, comboIds: number[]) {
  const keys = new Set(comboIds.map(String));
  const pick = <T,>(record: Record<string, T>) =>
    Object.fromEntries(Object.entries(record).filter(([k]) => keys.has(k)));
  return {
    autoComboIds: settings.autoIds.filter((id) => keys.has(String(id))),
    selectedComboTargets: pick(settings.targets),
    selectedComboOverrides: pick(settings.overrides),
  };
}

/** Số bộ của combo tự động = số backend vừa áp dụng, để combo mất đề xuất vẫn giữ số cũ. Không đổi gì thì trả `prev`. */
export function syncAutoQuantities(
  prev: Record<string, number>,
  comboSets: ComboSetResult[] | undefined,
  autoIds: number[],
): Record<string, number> {
  const changed = (comboSets ?? []).filter(
    (s) => autoIds.includes(s.comboId) && (prev[String(s.comboId)] ?? 1) !== s.appliedQuantity,
  );
  if (changed.length === 0) return prev;
  return { ...prev, ...Object.fromEntries(changed.map((s) => [String(s.comboId), s.appliedQuantity])) };
}

export function useComboSettings() {
  const [settings, setSettings] = useState<ComboSettings>(EMPTY);

  const reset = useCallback(() => setSettings(EMPTY), []);

  const load = useCallback((config: Record<string, unknown>) => {
    setSettings({
      autoIds: Array.isArray(config.autoComboIds) ? config.autoComboIds.map(Number) : [],
      targets: asRecord<ComboTarget>(config.selectedComboTargets),
      overrides: asRecord<Record<string, number>>(config.selectedComboOverrides),
    });
  }, []);

  /** Bỏ mọi thiết lập của combo; `auto` = vừa chọn mới nên để tự điền */
  const resetCombo = useCallback((comboId: number, auto: boolean) => {
    setSettings((prev) => {
      const others = prev.autoIds.filter((id) => id !== comboId);
      return {
        autoIds: auto ? [...others, comboId] : others,
        targets: withoutKey(prev.targets, String(comboId)),
        overrides: withoutKey(prev.overrides, String(comboId)),
      };
    });
  }, []);

  const setAuto = useCallback((comboId: number, auto: boolean) => {
    setSettings((prev) => {
      if (prev.autoIds.includes(comboId) === auto) return prev;
      const others = prev.autoIds.filter((id) => id !== comboId);
      return { ...prev, autoIds: auto ? [...others, comboId] : others };
    });
  }, []);

  const setTarget = useCallback((comboId: number, target: ComboTarget) => {
    setSettings((prev) => ({ ...prev, targets: { ...prev.targets, [String(comboId)]: target } }));
  }, []);

  /** `quantity = null` là xóa ghi đè */
  const setOverride = useCallback((comboId: number, accessoryId: number, quantity: number | null) => {
    setSettings((prev) => {
      const key = String(comboId);
      const items =
        quantity === null
          ? withoutKey(prev.overrides[key] ?? {}, String(accessoryId))
          : { ...prev.overrides[key], [String(accessoryId)]: quantity };
      const overrides =
        Object.keys(items).length > 0 ? { ...prev.overrides, [key]: items } : withoutKey(prev.overrides, key);
      return { ...prev, overrides };
    });
  }, []);

  return { settings, reset, load, resetCombo, setAuto, setTarget, setOverride };
}

export type ComboSettingsControl = Pick<ReturnType<typeof useComboSettings>, 'settings' | 'setAuto' | 'setTarget' | 'setOverride'>;
