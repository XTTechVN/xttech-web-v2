'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Store } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  bulkCreateProjectPositions,
  createProjectPosition,
  getWarehouseSuppliers,
} from '@/actions';
import { Modal } from '@/components';
import type {
  PositionCostStatus,
  ProjectDoorPosition,
  ProjectFloor,
  SupplierDoor,
} from '@/types';
import { clampPositionQuantity, hasPositionCodeErrors, showErrorToast } from '@/utils';
import queryClient from '@/utils/query';
import {
  SupplierDoorCatalogGrid,
  SupplierDoorInfoStep,
  useSupplierPricing,
} from '../components/supplier-picker';
import { generateNextPositionCode } from './position-draw-init-modal';

interface SupplierDoorPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: number;
  floors: ProjectFloor[];
  selectedFloorId: number | 'all';
  existingPositions: ProjectDoorPosition[];
  onOpenSketchAfterCreate?: (created: ProjectDoorPosition) => void;
}

export function SupplierDoorPickerModal(props: SupplierDoorPickerModalProps) {
  const modalKey = `${props.projectId}-${props.selectedFloorId}-${props.isOpen ? 'open' : 'closed'}`;
  return <SupplierDoorPickerInner key={modalKey} {...props} />;
}

function SupplierDoorPickerInner({
  isOpen,
  onClose,
  projectId,
  floors,
  selectedFloorId,
  existingPositions,
  onOpenSketchAfterCreate,
}: SupplierDoorPickerModalProps) {
  const defaultFloorId = useMemo(() => {
    if (typeof selectedFloorId === 'number') return String(selectedFloorId);
    return floors[0]?.id ? String(floors[0].id) : '';
  }, [selectedFloorId, floors]);

  const [step, setStep] = useState<'select' | 'info'>('select');
  const [selectedDoor, setSelectedDoor] = useState<SupplierDoor | null>(null);
  const [supplierId, setSupplierId] = useState<string>('');
  const [codes, setCodes] = useState<string[]>(() => [generateNextPositionCode(existingPositions)]);
  const [groupDoors, setGroupDoors] = useState<boolean>(true);
  const existingCodes = useMemo(() => existingPositions.map((p) => p.code), [existingPositions]);
  const [floorId, setFloorId] = useState<string>(defaultFloorId);
  const [width, setWidth] = useState<number>(900);
  const [height, setHeight] = useState<number>(2200);
  const [quantity, setQuantity] = useState<number>(1);
  const [description, setDescription] = useState<string>('');
  const [costStatus, setCostStatus] = useState<PositionCostStatus>('estimated');
  // null = lấy mặc định theo cờ "đã gồm lắp đặt" của bảng giá NCC; người dùng bật/tắt thì ghi đè
  const [installationOverride, setInstallationOverride] = useState<boolean | null>(null);

  const { data: suppliersData } = useQuery({
    queryKey: ['warehouse-suppliers', 'door_set'],
    queryFn: () => getWarehouseSuppliers({ supplier_type: 'door_set', is_active: true, limit: 200 }),
    enabled: isOpen,
  });

  const pricing = useSupplierPricing({
    supplierId: supplierId ? Number(supplierId) : (selectedDoor?.supplierId ?? null),
    door: selectedDoor,
    widthMm: width,
    heightMm: height,
  });
  const isInstallationIncluded = installationOverride ?? pricing.catalog?.priceList.includesInstallation ?? false;

  const { mutate: createOutsourcedMutate, isPending } = useMutation({
    mutationFn: async (openSketchAfter: boolean) => {
      const parsedSupplierId = supplierId ? Number(supplierId) : selectedDoor?.supplierId;
      if (!parsedSupplierId) throw new Error('Vui lòng chọn nhà cung cấp');
      // Chỉ gửi giá tay khi người dùng nhập; giá theo bảng giá do Backend tính từ supplierPricing
      const manualCost = pricing.manualCostValue;
      const supplierPricing = pricing.supplierPricing;
      const validQty = clampPositionQuantity(quantity);
      const trimmedCodes = codes.slice(0, validQty).map((c) => c.trim());
      const visualMode = selectedDoor?.imagePath ? ('catalog_image' as const) : ('cad' as const);
      const parsedFloorId = floorId ? Number(floorId) : undefined;

      if (validQty === 1) {
        const created = await createProjectPosition(projectId, {
          projectId,
          code: trimmedCodes[0] ?? '',
          floorId: parsedFloorId,
          description: description.trim() || selectedDoor?.name || 'Cửa nhập NCC',
          doorType: selectedDoor?.doorType || 'casement_door',
          width,
          height,
          fulfillmentType: 'outsourced',
          supplierId: parsedSupplierId,
          supplierDoorId: selectedDoor?.id ?? null,
          costStatus,
          supplierCostPrice: manualCost ?? undefined,
          supplierPricing,
          isInstallationIncluded,
          visualMode,
        });
        return { items: [created], openSketchAfter };
      }

      const items = await bulkCreateProjectPositions(projectId, {
        projectId,
        floorId: parsedFloorId,
        codes: trimmedCodes,
        groupDoors,
        quantity: validQty,
        description: description.trim() || selectedDoor?.name || 'Cửa nhập NCC',
        doorType: selectedDoor?.doorType || 'casement_door',
        width,
        height,
        fulfillmentType: 'outsourced',
        supplierId: parsedSupplierId,
        supplierDoorId: selectedDoor?.id ?? null,
        costStatus,
        supplierCostPrice: manualCost ?? undefined,
        supplierPricing,
        isInstallationIncluded,
        visualMode,
      });
      return { items, openSketchAfter: false };
    },
    onSuccess: ({ items, openSketchAfter }) => {
      queryClient.invalidateQueries({ queryKey: ['project_positions', projectId] });
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      toast.success(
        items.length > 1 && items[0]?.doorGroupId
          ? `Đã thêm ${items.length} bộ cửa nhập NCC vào dự án (gộp 1 card)`
          : `Đã thêm ${items.length} bộ cửa nhập NCC vào dự án`,
      );
      onClose();
      if (openSketchAfter && items[0]) {
        onOpenSketchAfterCreate?.(items[0]);
      }
    },
    onError: (err) => showErrorToast(err, 'Không thể thêm cửa nhập NCC'),
  });

  const handleSelectCatalog = (door: SupplierDoor) => {
    setSelectedDoor(door);
    setSupplierId(String(door.supplierId));
    setDescription(door.name);
    setInstallationOverride(null);
    setStep('info');
  };

  const handleSelectCustom = () => {
    setSelectedDoor(null);
    setSupplierId('');
    setDescription('');
    setInstallationOverride(null);
    setStep('info');
  };

  const handleSubmit = (openSketchAfter: boolean) => {
    if (hasPositionCodeErrors(codes, quantity, existingCodes)) {
      return toast.error('Mã vị trí cửa phải đủ, không trùng nhau và không trùng mã đã có trong dự án');
    }
    if (width <= 0 || height <= 0) return toast.error('Kích thước phải lớn hơn 0');
    if (!supplierId && !selectedDoor?.supplierId) return toast.error('Vui lòng chọn nhà cung cấp');
    if (pricing.supplierPricing && pricing.manualCostValue === null && !pricing.quote?.complete) {
      return toast.error('Giá theo bảng giá chưa đầy đủ: chọn lại hạng mục hoặc nhập tay giá vốn');
    }
    createOutsourcedMutate(openSketchAfter);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={
        <div className="flex items-center gap-2">
          <Store className="w-5 h-5 text-primary" />
          <span>{step === 'select' ? 'Chọn mẫu cửa nhập nguyên bộ (NCC)' : 'Thông số cửa nhập NCC'}</span>
        </div>
      }
    >
      {step === 'select' ? (
        <SupplierDoorCatalogGrid
          onSelectCatalogDoor={handleSelectCatalog}
          onSelectCustomDoor={handleSelectCustom}
        />
      ) : (
        <SupplierDoorInfoStep
          selectedDoor={selectedDoor}
          suppliers={suppliersData?.items ?? []}
          floors={floors}
          supplierId={supplierId}
          onChangeSupplierId={setSupplierId}
          codes={codes}
          onChangeCodes={setCodes}
          existingCodes={existingCodes}
          groupDoors={groupDoors}
          onChangeGroupDoors={setGroupDoors}
          floorId={floorId}
          onChangeFloorId={setFloorId}
          width={width}
          onChangeWidth={setWidth}
          height={height}
          onChangeHeight={setHeight}
          quantity={quantity}
          onChangeQuantity={setQuantity}
          description={description}
          onChangeDescription={setDescription}
          pricing={pricing}
          costStatus={costStatus}
          onChangeCostStatus={setCostStatus}
          isInstallationIncluded={isInstallationIncluded}
          onChangeInstallationIncluded={setInstallationOverride}
          isSubmitting={isPending}
          onBack={() => setStep('select')}
          onSubmit={handleSubmit}
        />
      )}
    </Modal>
  );
}
