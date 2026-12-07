'use client';

import { Modal } from '@/components';
import { SellerProfileWarning } from '@/components/organization-profile';
import type { ProjectContractItem, ProjectDetail } from '@/types';
import { ContractPreview } from '../components/contract-preview';
import { buildSourceFromContract } from '../utils/contract-source';

interface ContractPreviewModalProps {
  contract: ProjectContractItem | null;
  project?: ProjectDetail | null;
  quotationCode?: string | null;
  onClose: () => void;
}

export function ContractPreviewModal({ contract, project, quotationCode, onClose }: ContractPreviewModalProps) {
  return (
    <Modal
      isOpen={!!contract}
      onClose={onClose}
      title={contract ? `Hợp đồng ${contract.contractCode}` : 'Hợp đồng'}
      size="full"
      bodyClassName="no-scrollbar overflow-hidden"
    >
      {contract && (
        <div className="flex h-full flex-col gap-2">
          {!contract.sellerInfo.legalName && <SellerProfileWarning message="Phần Bên B còn trống sẽ in dấu chấm." />}
          <div className="min-h-0 flex-1">
            <ContractPreview
              source={buildSourceFromContract(contract, project, quotationCode)}
              terms={contract.contractTerms}
              printTitle={`Hop-dong-${contract.contractCode}`}
            />
          </div>
        </div>
      )}
    </Modal>
  );
}
