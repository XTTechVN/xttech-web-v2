'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { GLASS_ORDERS_QUERY_KEY, GlassOrderGenerateModal, GlassOrdersList } from '@/components/warehouse';
import { Button } from '@/components-remake';
import { useCan } from '@/hooks';

interface ProjectGlassOrdersPanelProps {
  projectId: number;
}

export function ProjectGlassOrdersPanel({ projectId }: ProjectGlassOrdersPanelProps) {
  const { can } = useCan();
  const queryClient = useQueryClient();
  const [showGenerateModal, setShowGenerateModal] = useState(false);

  return (
    <>
      <GlassOrdersList
        key={projectId}
        projectId={projectId}
        actions={
          can('glass_order:create') && (
            <Button icon={<Plus size={18} />} iconOnly="mobile" onClick={() => setShowGenerateModal(true)}>
              Tạo đơn đặt kính
            </Button>
          )
        }
      />
      <GlassOrderGenerateModal
        isOpen={showGenerateModal}
        onClose={() => setShowGenerateModal(false)}
        projectId={projectId}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: [GLASS_ORDERS_QUERY_KEY] })}
      />
    </>
  );
}
