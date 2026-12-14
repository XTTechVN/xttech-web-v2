'use client';

import { useCan } from '@/hooks';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Boxes, Plus, RefreshCw } from 'lucide-react';
import { getProjectGlassOrders, getWarehouseSuppliers } from '@/actions';
import { Button } from '@/components';
import { GlassOrderGenerateModal, GlassOrdersTable } from '@/components/warehouse';
import { showErrorToast } from '@/utils';

interface ProjectGlassOrdersPanelProps {
  projectId: number;
}

export function ProjectGlassOrdersPanel({ projectId }: ProjectGlassOrdersPanelProps) {
  const { can } = useCan();
  const [showGenerateModal, setShowGenerateModal] = useState(false);

  const orders = useQuery({
    queryKey: ['project_glass_orders', projectId],
    queryFn: async () => {
      try {
        return await getProjectGlassOrders(projectId);
      } catch (err: unknown) {
        showErrorToast(err, 'Lỗi tải danh sách đơn đặt kính');
        throw err;
      }
    },
    enabled: !!projectId,
    staleTime: 0, // mở lại tab là tải mới
    retry: false, // tránh toast lặp
  });
  const suppliers = useQuery({
    queryKey: ['warehouse', 'suppliers'],
    queryFn: () => getWarehouseSuppliers({ limit: 100 }),
    enabled: can('warehouse_supplier:read'),
  });
  const glassOrders = orders.data?.items ?? [];
  const fetchOrders = () => void orders.refetch();

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-block border border-slate-200">
        <div className="flex items-center gap-2">
          <Boxes className="w-5 h-5 text-primary" />
          <h3 className="text-sm font-semibold text-slate-800">
            Quản Lý Đơn Đặt Kính Dự Án ({glassOrders.length} đơn)
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchOrders}
            leftIcon={<RefreshCw size={13} className={orders.isFetching ? 'animate-spin' : ''} />}
            className="text-xs"
          >
            Làm mới
          </Button>
          {can('glass_order:create') && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowGenerateModal(true)}
              leftIcon={<Plus size={14} />}
              className="text-xs"
            >
              Tạo Đơn Đặt Kính
            </Button>
          )}
        </div>
      </div>

      <GlassOrdersTable
        key={projectId}
        projectId={projectId}
        orders={glassOrders}
        loading={orders.isLoading}
        onRefresh={fetchOrders}
      />

      <GlassOrderGenerateModal
        isOpen={showGenerateModal}
        onClose={() => setShowGenerateModal(false)}
        projectId={projectId}
        glassSuppliers={(suppliers.data?.items ?? []).filter((s) => s.supplierType === 'glass')}
        onSuccess={fetchOrders}
      />
    </div>
  );
}
