// hook-allow: R008 — User yêu cầu popup giống cấu hình đố chia trong Door Studio (màn hình cũ)
'use client';

import React, { useState } from 'react';
import { Check, Ruler, X } from 'lucide-react';
import { Modal } from '@/components';
import { Select } from '@/components/select';
import type { ProfileBar } from '@/types/profile';
import type { ProfileIdRef, SceneCellNode } from '../studio-types';
import { findNode } from '../utils/door-tree-utils';
import { isSameProfileId, parseStudioProfileId } from '../utils/profile-combine-utils';

interface CouplingSeamPopupProps {
  rootCell: SceneCellNode;
  /** Nút `coupling` của khe đang cấu hình; null = đóng */
  nodeId: string | null;
  profiles: ProfileBar[];
  defaultProfileId?: ProfileIdRef;
  onSave: (nodeId: string, coupling?: ProfileIdRef) => void;
  onClose: () => void;
}

type CouplingSeamFormProps = Omit<CouplingSeamPopupProps, 'rootCell' | 'nodeId'> & {
  node: SceneCellNode;
  /** false: khe nằm trong ô chia đố nên bảng vật tư chưa bóc thanh nối */
  isCounted: boolean;
};

const MISSING_LABEL = 'Thanh không còn trong danh mục';
const USE_DEFAULT_LABEL = '(Dùng mặc định)';

/** Bảng vật tư chỉ tính khe khi mọi tổ tiên từ gốc đến khe đều là nút nối khung */
const isCountedSeam = (node: SceneCellNode, nodeId: string): boolean =>
  node.splitType === 'coupling' &&
  (node.id === nodeId || (node.children ?? []).some((child) => isCountedSeam(child, nodeId)));

const formatWidth = (profile?: ProfileBar): string =>
  profile?.sectionHeightMm ? `${profile.sectionHeightMm} mm` : '—';

const profileLabel = (profile: ProfileBar): string =>
  `${profile.code} – ${profile.name}${profile.sectionHeightMm ? ` (${formatWidth(profile)})` : ''}`;

const CouplingSeamForm: React.FC<CouplingSeamFormProps> = ({
  node,
  isCounted,
  profiles,
  defaultProfileId,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState(() => String(node.coupling ?? ''));

  // So khớp chính xác: không để id combine rơi về thanh gốc trong khi bảng vật tư không tìm thấy
  const findExact = (id?: ProfileIdRef) => profiles.find((p) => isSameProfileId(p.id, id));
  const defaultProfile = findExact(defaultProfileId);
  const couplingProfiles = profiles.filter((p) => p.barType === 'COUPLING');

  const options = [
    { value: '', label: USE_DEFAULT_LABEL },
    ...couplingProfiles.map((p) => ({ value: String(p.id), label: profileLabel(p) })),
  ];
  if (node.coupling && !couplingProfiles.some((p) => isSameProfileId(p.id, node.coupling))) {
    const saved = findExact(node.coupling);
    options.push({ value: String(node.coupling), label: saved ? profileLabel(saved) : MISSING_LABEL });
  }

  const defaultText = !defaultProfileId
    ? 'chưa chọn (không tính thanh nối)'
    : defaultProfile
      ? `${defaultProfile.code} (${formatWidth(defaultProfile)})`
      : MISSING_LABEL.toLowerCase();

  const handleSave = () => {
    // Không đổi giá trị thì chỉ đóng, tránh thêm một bước hoàn tác rỗng
    if (draft !== String(node.coupling ?? '')) onSave(node.id, parseStudioProfileId(draft));
    onClose();
  };

  return (
    <div className="flex flex-col select-none">
      <div className="px-5 pt-4 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
          <Ruler size={16} className="text-primary rotate-45" />
          <span>{node.splitDirection === 'vertical' ? 'Nối khung dọc' : 'Nối khung ngang'}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="w-7 h-7 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X size={16} />
        </button>
      </div>

      <div className="p-5 pt-2 flex flex-col gap-3">
        <div className="flex flex-col gap-1 text-[11px] text-slate-600 px-0.5">
          <div className="flex items-center justify-between gap-3">
            <span>Bề rộng hiện tại:</span>
            <strong className="font-mono tabular-nums text-slate-900">
              {formatWidth(findExact(node.coupling || defaultProfileId))}
            </strong>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span>Mặc định:</span>
            <strong className="text-right text-slate-900">{defaultText}</strong>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-slate-600">Thanh nối cho khe này:</label>
          <Select
            searchable
            fullWidth
            value={draft}
            onChange={(e) => setDraft(String(e.target.value))}
            options={options}
            placeholder={USE_DEFAULT_LABEL}
            className="h-9 py-0 rounded-xl border-slate-300 text-xs md:text-xs font-medium text-slate-800 bg-white"
          />
          {draft && (
            <button
              type="button"
              onClick={() => setDraft('')}
              className="text-[11px] font-semibold text-orange-600 hover:text-orange-700 self-start cursor-pointer transition-colors"
            >
              × Reset về mặc định
            </button>
          )}
        </div>

        {couplingProfiles.length === 0 && (
          <p className="text-xs text-slate-500">Danh mục của hãng chưa có thanh nối khung.</p>
        )}
        {!isCounted && (
          <p role="alert" className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
            Khe này chưa được tính thanh nối vào bảng vật tư.
          </p>
        )}

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 h-10 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all bg-orange-500 hover:bg-orange-600 text-white cursor-pointer hover:shadow-md active:scale-[0.98]"
          >
            <Check size={15} />
            <span>Lưu</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-10 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer active:scale-[0.98]"
          >
            Hủy
          </button>
        </div>
      </div>
    </div>
  );
};

export const CouplingSeamPopup: React.FC<CouplingSeamPopupProps> = ({ rootCell, nodeId, ...formProps }) => {
  const found = nodeId ? findNode(rootCell, nodeId) : null;
  const node = found?.splitType === 'coupling' ? found : null;

  return (
    <Modal
      isOpen={Boolean(node)}
      onClose={formProps.onClose}
      hideHeader
      fullScreenMobile={false}
      size="sm"
      containerClassName="px-4"
      className="max-w-[400px] md:max-w-[400px] rounded-3xl"
      bodyClassName="p-0"
    >
      {node && <CouplingSeamForm key={node.id} node={node} isCounted={isCountedSeam(rootCell, node.id)} {...formProps} />}
    </Modal>
  );
};
