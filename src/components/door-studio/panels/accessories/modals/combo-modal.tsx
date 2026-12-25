'use client';

import { useEffect, useMemo, useState } from 'react';
import { useForm, useFieldArray, useWatch } from 'react-hook-form';
import { Modal } from '@/components/modal';
import { Input } from '@/components/input';
import { Button } from '@/components/button';
import { COPY_ON_SAVE_TOAST, CopyOnSaveNotice } from '@/components/catalog';
import { useCatalogReadOnly } from '@/hooks';
import {
  Button as DrawerButton,
  ConfirmDiscard,
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  DrawerSection,
} from '@/components-remake';
import { useMutation, useQuery } from '@tanstack/react-query';
import queryClient from '@/utils/query';
import toast from 'react-hot-toast';
import { showErrorToast } from '@/utils';
import { createAccessoryCombo, updateAccessoryCombo, getAccessories, getBrands } from '@/actions';
import {
  normalizeDoorType,
  type Accessory,
  type AccessoryCombo,
  type AccessoryComboCreate,
} from '@/types';
import {
  DEFAULT_VALUES,
  buildAccessoryOptions,
  buildAccessoryPriceMap,
  buildComboSubmitPayload,
  resolveComboItemsForForm,
} from './combo-modal.constants';
import { ComboApplySection, ComboPriceSection } from './combo-form-sections';
import { ComboItemsEditor } from './combo-items-editor';

export interface ComboModalProps {
  isOpen: boolean;
  onClose: () => void;
  combo?: AccessoryCombo | null;
  isCopy?: boolean;
  accessories?: Accessory[];
  brandId?: number | null;
  defaultApplyFor?: 'khung' | 'canh' | 'huong_mo' | 'khac';
  onCreated?: (combo: AccessoryCombo) => void;
  /** Hiện trong ngăn kéo bên phải thay cho hộp thoại (trang cấu hình) */
  asDrawer?: boolean;
}

const COMBO_FORM_ID = 'combo-form';
const REQUIRED = 'Không được để trống';

export function ComboModal({
  isOpen,
  onClose,
  combo,
  isCopy = false,
  accessories: initialAccessories,
  brandId,
  defaultApplyFor = 'khung',
  onCreated,
  asDrawer = false,
}: ComboModalProps) {
  const { isPlatformAdmin } = useCatalogReadOnly();
  const isEdit = Boolean(combo && !isCopy);
  const isSystemEdit = Boolean(combo && !isCopy && combo.isSystem && !isPlatformAdmin);
  const form = useForm<AccessoryComboCreate>({ defaultValues: DEFAULT_VALUES });
  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isDirty },
  } = form;

  const [asking, setAsking] = useState(false);
  const formBrandId = watch('brandId');
  const effectiveBrandId =
    formBrandId !== undefined
      ? (formBrandId ? Number(formBrandId) : null)
      : (brandId || null);

  const { data: accessoryBrandsData } = useQuery({
    queryKey: ['brands', 'accessory'],
    queryFn: async () => {
      const res = await getBrands({ limit: 9999, offset: 0, allowDeleted: false, brandType: 'accessory' });
      if (res.items && res.items.length > 0) return res.items;
      const allRes = await getBrands({ limit: 9999, offset: 0, allowDeleted: false });
      return allRes.items || [];
    },
    enabled: isOpen,
  });

  const brandOptions = useMemo(() => {
    const list = accessoryBrandsData ?? [];
    return [...list].sort((a, b) => a.name.localeCompare(b.name, 'vi', { sensitivity: 'base' }));
  }, [accessoryBrandsData]);

  const { data: fetchedAccessories } = useQuery({
    queryKey: ['all-accessories-dropdown', effectiveBrandId],
    queryFn: async () => (await getAccessories({ limit: 9999, brandId: effectiveBrandId || undefined })).items,
    enabled: isOpen,
  });

  const accessories = useMemo(() => {
    if (fetchedAccessories && fetchedAccessories.length > 0) return fetchedAccessories;
    if (initialAccessories && initialAccessories.length > 0) {
      if (effectiveBrandId) {
        const byBrand = initialAccessories.filter((a) => a.brandId === effectiveBrandId);
        if (byBrand.length > 0) return byBrand;
      }
      return initialAccessories;
    }
    return [];
  }, [initialAccessories, fetchedAccessories, effectiveBrandId]);

  const accessoryPriceMap = useMemo(() => buildAccessoryPriceMap(accessories, combo), [accessories, combo]);
  const accessoryOptions = useMemo(() => buildAccessoryOptions(accessories, combo), [accessories, combo]);

  const { fields, append, remove } = useFieldArray({ control, name: 'comboItems' });
  const comboItems = useWatch({ control, name: 'comboItems' });

  const suggestedTotal = useMemo(() => {
    if (!comboItems?.length || !accessoryPriceMap.size) return 0;
    return comboItems.reduce((sum, item) => {
      const price = accessoryPriceMap.get(Number(item?.accessoryId)) ?? 0;
      return sum + (Number(item?.quantity) || 1) * price;
    }, 0);
  }, [comboItems, accessoryPriceMap]);

  useEffect(() => {
    if (!isOpen) return;
    if (combo) {
      const normalizedTypes = Array.from(
        new Set((combo.doorTypes || []).map((t) => normalizeDoorType(t)).filter(Boolean)),
      );
      reset({
        code: isCopy ? `${combo.code}_COPY` : combo.code,
        name: isCopy ? `${combo.name} (Bản sao)` : combo.name,
        doorTypeId: combo.doorTypeId ?? null,
        doorTypes: normalizedTypes,
        applyFor: combo.applyFor ?? 'khung',
        openingType: combo.openingType ?? null,
        sashesPerSet: combo.sashesPerSet ?? null,
        description: combo.description ?? '',
        brandId: combo.brandId ?? (brandId ?? null),
        comboItems: resolveComboItemsForForm(combo.comboItems, accessories),
        totalComboPrice: Number(combo.totalComboPrice) || 0,
        isDefault: isCopy ? false : (combo.isDefault ?? false),
        isActive: combo.isActive ?? true,
      });
    } else {
      reset({
        ...DEFAULT_VALUES,
        applyFor: defaultApplyFor,
        brandId: brandId ?? brandOptions[0]?.id ?? null,
        comboItems: [{ accessoryId: 0, quantity: 1, note: '' }],
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [combo, isCopy, isOpen, reset, defaultApplyFor, brandId]);

  const { mutate, isPending } = useMutation({
    mutationFn: async (data: AccessoryComboCreate) => {
      const payload = buildComboSubmitPayload(data, suggestedTotal, accessories, combo, brandId);
      // Không đổi giá thì giữ giá gốc (kể cả 0), không thay bằng tổng gợi ý
      if (isSystemEdit && combo && Number(data.totalComboPrice) === (Number(combo.totalComboPrice) || 0)) {
        payload.totalComboPrice = Number(combo.totalComboPrice) || 0;
      }
      return isEdit && combo ? updateAccessoryCombo(combo.id, payload) : createAccessoryCombo(payload);
    },
    onSuccess: (savedCombo) => {
      queryClient.invalidateQueries({ queryKey: ['accessory-combos'] });
      queryClient.invalidateQueries({ queryKey: ['accessory-combos-list'] });
      toast.success(
        isSystemEdit ? COPY_ON_SAVE_TOAST : isEdit ? 'Cập nhật gói combo thành công' : isCopy ? 'Sao chép gói combo thành công' : 'Thêm gói combo thành công',
      );
      if (!isEdit && savedCombo) onCreated?.(savedCombo);
      onClose();
    },
    onError: (err) => showErrorToast(err, isEdit ? 'Lỗi khi cập nhật' : 'Lỗi khi tạo mới'),
  });

  const modalTitle = isEdit
    ? 'Sửa gói combo phụ kiện'
    : isCopy
      ? 'Sao chép gói combo phụ kiện'
      : 'Tạo gói combo phụ kiện mới';
  const submitLabel = isEdit ? 'Lưu thay đổi' : 'Tạo mới combo';

  // Đóng form đang nhập dở thì hỏi lại; lưu thành công thì đóng thẳng
  const discard = () => {
    setAsking(false);
    onClose();
  };
  const requestClose = () => (isDirty && !isPending ? setAsking(true) : discard());

  const content = (
    <form id={COMBO_FORM_ID} onSubmit={handleSubmit((d) => mutate(d))} className={asDrawer ? 'py-4' : undefined}>
      {isSystemEdit && <CopyOnSaveNotice className="mb-4" />}
      <DrawerSection title="Thông tin gói">
        <div className="grid gap-3 md:grid-cols-2">
          <Input label="Mã gói *" placeholder="VD: COMBO_CD_1C_KL" error={errors.code && REQUIRED} {...register('code', { required: true })} />
          <Input label="Tên gói *" placeholder="VD: Combo Cửa đi 1 cánh Kinlong" error={errors.name && REQUIRED} {...register('name', { required: true })} />
        </div>
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-gray-700">
          Mô tả
          <textarea
            rows={2}
            placeholder="VD: Dùng cho cửa đi 1 cánh hệ 55, bản lề 4D + khóa đa điểm..."
            {...register('description')}
            className="w-full resize-none rounded-md border border-slate-200 bg-white px-3 py-2 text-base font-normal text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/20 md:text-sm"
          />
        </label>
      </DrawerSection>

      <ComboApplySection form={form} brandOptions={brandOptions} />

      <DrawerSection title={`Các món (${fields.length})`}>
        <ComboItemsEditor
          fields={fields}
          comboItems={comboItems}
          accessoryOptions={accessoryOptions}
          priceMap={accessoryPriceMap}
          register={register}
          setValue={setValue}
          onAppend={() => append({ accessoryId: 0, quantity: 1, note: '' })}
          onRemove={remove}
        />
      </DrawerSection>

      <ComboPriceSection form={form} suggestedTotal={suggestedTotal} />

      {!asDrawer && (
        <div className="mt-4 flex justify-end gap-2 border-t border-gray-100 pt-4">
          <Button variant="outline" onClick={onClose} type="button">Hủy</Button>
          <Button variant="primary" type="submit" loading={isPending}>{submitLabel}</Button>
        </div>
      )}
    </form>
  );

  if (asDrawer) {
    return (
      <Drawer isOpen={isOpen} onClose={requestClose} label={modalTitle} width={760}>
        <DrawerHeader compact title={modalTitle} onClose={requestClose} />
        <DrawerBody>{content}</DrawerBody>
        <DrawerFooter>
          <div className="flex justify-end gap-2">
            <DrawerButton variant="outline" className="flex-1 md:flex-none" disabled={isPending} onClick={requestClose}>
              Hủy
            </DrawerButton>
            <DrawerButton type="submit" form={COMBO_FORM_ID} className="flex-1 md:flex-none" loading={isPending}>
              {submitLabel}
            </DrawerButton>
          </div>
        </DrawerFooter>
        <ConfirmDiscard isOpen={asking} onKeep={() => setAsking(false)} onDiscard={discard} />
      </Drawer>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={modalTitle} size="lg">
      {content}
    </Modal>
  );
}
