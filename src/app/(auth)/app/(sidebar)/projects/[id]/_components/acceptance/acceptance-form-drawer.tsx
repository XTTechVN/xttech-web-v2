'use client';

import React, { useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { createProjectAcceptance } from '@/actions';
import { Textarea } from '@/components';
import {
  Button,
  ConfirmDiscard,
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  DrawerSection,
} from '@/components-remake';
import { showErrorToast } from '@/utils';
import queryClient from '@/utils/query';
import type {
  AcceptanceItemInput,
  EvidenceMediaItem,
  ProjectDoorPosition,
  SignatureInput,
} from '@/types';
import { EvidenceUploader } from '../shared';
import { AcceptanceDoorPicker, type DoorEvalState } from './acceptance-door-picker';
import { AcceptanceSignatureSection, type SignMode } from './acceptance-signature-section';

interface AcceptanceFormDrawerProps {
  projectId: number;
  isOpen: boolean;
  onClose: () => void;
  installedPositions: ProjectDoorPosition[];
}

const INVALIDATE_KEYS = [
  'project_acceptances',
  'progress_matrix',
  'project_positions',
  'project',
  'project_overview',
  'project_warranty',
];

/** Mỗi lần mở là một phiên mới (key đổi) nên toàn bộ form luôn bắt đầu sạch. */
export function AcceptanceFormDrawer(props: AcceptanceFormDrawerProps) {
  const [session, setSession] = useState(0);
  const [wasOpen, setWasOpen] = useState(props.isOpen);
  if (props.isOpen !== wasOpen) {
    setWasOpen(props.isOpen);
    if (props.isOpen) setSession((s) => s + 1);
  }
  return <AcceptanceFormDrawerContent key={session} {...props} />;
}

function AcceptanceFormDrawerContent({ projectId, isOpen, onClose, installedPositions }: AcceptanceFormDrawerProps) {
  const [evalMap, setEvalMap] = useState<Record<number, DoorEvalState>>(() => {
    const initial: Record<number, DoorEvalState> = {};
    installedPositions.forEach((p) => {
      initial[p.id] = { checked: true, result: 'passed', note: '' };
    });
    return initial;
  });
  const [photos, setPhotos] = useState<EvidenceMediaItem[]>([]);
  const [note, setNote] = useState('');
  const [mode, setMode] = useState<SignMode>('onsite');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [companySignature, setCompanySignature] = useState<SignatureInput | null>(null);
  const [customerSignature, setCustomerSignature] = useState<SignatureInput | null>(null);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  const selectedItems = useMemo<AcceptanceItemInput[]>(() => {
    const list: AcceptanceItemInput[] = [];
    installedPositions.forEach((pos) => {
      const st = evalMap[pos.id];
      if (st?.checked) {
        list.push({ positionId: pos.id, result: st.result, note: st.note.trim() || undefined });
      }
    });
    return list;
  }, [installedPositions, evalMap]);

  const passedCount = selectedItems.filter((it) => it.result === 'passed').length;
  const failedCount = selectedItems.filter((it) => it.result === 'failed').length;

  const updateDoorEval = (id: number, patch: Partial<DoorEvalState>) => {
    setEvalMap((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? { checked: true, result: 'passed', note: '' }), ...patch },
    }));
  };

  const toggleMany = (ids: number[], checked: boolean) => {
    setEvalMap((prev) => {
      const next = { ...prev };
      ids.forEach((id) => {
        next[id] = { ...(next[id] ?? { result: 'passed', note: '' }), checked };
      });
      return next;
    });
  };

  const create = useMutation({
    mutationFn: () =>
      createProjectAcceptance(projectId, {
        positionIds: selectedItems.map((it) => it.positionId),
        items: selectedItems,
        photos,
        note: note.trim() || undefined,
        companySignature: companySignature as SignatureInput,
        customerSignature: mode === 'onsite' ? (customerSignature ?? undefined) : undefined,
        sendLink: mode === 'link',
        recipientEmail: recipientEmail.trim() || undefined,
      }),
    onSuccess: (result) => {
      INVALIDATE_KEYS.forEach((key) => queryClient.invalidateQueries({ queryKey: [key, projectId] }));
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success(
        result.status === 'signed'
          ? `Biên bản ${result.code} đã đủ chữ ký 2 bên (${passedCount} cửa đạt, ${failedCount} cửa hẹn nghiệm thu lại)`
          : `Đã lập biên bản ${result.code}, đang chờ khách ký`,
      );
      onClose();
    },
    onError: (error) => showErrorToast(error, 'Không lập được biên bản nghiệm thu'),
  });

  const missing = useMemo(() => {
    const list: string[] = [];
    if (selectedItems.length === 0) list.push('chưa chọn cửa');
    if (photos.length === 0) list.push('ảnh/video');
    if (!companySignature) list.push('chữ ký công ty');
    if (mode === 'onsite' && !customerSignature) list.push('chữ ký khách');
    return list;
  }, [selectedItems, photos, companySignature, customerSignature, mode]);

  const hasDraft =
    photos.length > 0 ||
    note.trim().length > 0 ||
    Boolean(companySignature) ||
    Boolean(customerSignature) ||
    Object.values(evalMap).some((st) => st.result !== 'passed' || st.note.trim().length > 0);

  // Đóng bằng Hủy, scrim, Esc hoặc nút ✕: hỏi lại nếu đã nhập dở; đang gửi thì không đóng
  const requestClose = () => {
    if (create.isPending) return;
    if (hasDraft) setConfirmingDiscard(true);
    else onClose();
  };

  return (
    <>
      <Drawer isOpen={isOpen} onClose={requestClose} label="Lập biên bản nghiệm thu" width={720}>
        <DrawerHeader compact title="Lập biên bản nghiệm thu" onClose={requestClose} />
        <DrawerBody>
          <div className="pt-4">
            <AcceptanceDoorPicker
              positions={installedPositions}
              evalMap={evalMap}
              onChange={updateDoorEval}
              onToggleMany={toggleMany}
            />
            <DrawerSection>
              <EvidenceUploader
                projectId={projectId}
                value={photos}
                onChange={setPhotos}
                label="Ảnh / video nghiệm thu thực tế"
                required
              />
            </DrawerSection>
            <DrawerSection title="Ghi chú chung">
              <Textarea
                aria-label="Ghi chú chung của biên bản"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                fullWidth
              />
            </DrawerSection>
            <AcceptanceSignatureSection
              mode={mode}
              onModeChange={setMode}
              recipientEmail={recipientEmail}
              onRecipientEmailChange={setRecipientEmail}
              onCompanySignatureChange={setCompanySignature}
              onCustomerSignatureChange={setCustomerSignature}
            />
          </div>
        </DrawerBody>
        <DrawerFooter>
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-3">
            <p className="min-w-0 text-xs text-slate-500" aria-live="polite">
              {missing.length > 0 ? `Thiếu: ${missing.join(' · ')}` : 'Đã đủ thông tin để lập biên bản'}
            </p>
            <div className="flex flex-none gap-2">
              <Button variant="outline" className="flex-1 md:flex-none" disabled={create.isPending} onClick={requestClose}>
                Hủy
              </Button>
              <Button
                className="flex-1 md:flex-none"
                disabled={missing.length > 0}
                loading={create.isPending}
                onClick={() => create.mutate()}
              >
                {mode === 'onsite' ? 'Hoàn tất nghiệm thu' : 'Lập biên bản'}
              </Button>
            </div>
          </div>
        </DrawerFooter>
      </Drawer>
      <ConfirmDiscard
        isOpen={confirmingDiscard}
        onKeep={() => setConfirmingDiscard(false)}
        onDiscard={() => {
          setConfirmingDiscard(false);
          onClose();
        }}
      />
    </>
  );
}
