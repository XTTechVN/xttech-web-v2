// Trợ lý XT, module Kho, đơn kính: nhãn tương ứng gói `modules/warehouse` của backend
import type { AssistantCapabilityLabels, AssistantDraftKindLabels } from '@/types';
import { SUPPLIER_TYPE_MAP, RECEIPT_REASON_MAP, RECEIPT_STATUS_MAP, RECEIPT_TYPE_MAP, WAREHOUSE_ITEM_TYPE_MAP } from '../warehouse';
import { fromStatusMap } from './to-enum-map';

export const warehouseCapabilities = {
  find_stock_items: { running: 'Đang tra tồn kho', suggestions: ['Vật tư nào sắp hết?'] },
  get_stock_history: { running: 'Đang xem lịch sử nhập, xuất', suggestions: [] },
  get_warehouse_receipts: { running: 'Đang xem phiếu kho', suggestions: ['Phiếu kho nào đang chờ duyệt?'] },
  check_material_shortage: { running: 'Đang đối chiếu vật tư với tồn kho', suggestions: ['Dự án này còn thiếu vật tư gì?'] },
  find_offcuts: { running: 'Đang tìm nhôm đề-xê', suggestions: [] },
  find_warehouse_suppliers: { running: 'Đang tìm nhà cung cấp', suggestions: [] },
  get_supplier_detail: { running: 'Đang xem liên hệ nhà cung cấp', suggestions: [] },
  draft_create_supplier: { running: 'Đang soạn thẻ nhà cung cấp mới', suggestions: [] },
  get_glass_orders: { running: 'Đang xem đơn kính', suggestions: ['Đơn kính của một dự án đã về chưa?'] },
  draft_receive_glass_order: { running: 'Đang soạn thẻ nhận kính', suggestions: [] },
} satisfies AssistantCapabilityLabels;

export const warehouseDrafts = {
  'supplier.create': { title: 'Tạo nhà cung cấp', confirmLabel: 'Tạo nhà cung cấp', done: 'Đã tạo nhà cung cấp.', linkLabel: 'Mở trang Kho', listPath: '/app/warehouse' },
  'glass_order.receive': { title: 'Nhận kính về xưởng', confirmLabel: 'Xác nhận đã nhận đủ', done: 'Đã cập nhật: đơn kính đã về xưởng.', linkLabel: 'Mở dự án', listPath: '/app/projects', warnings: { cannot_undo: 'Xác nhận xong thì không có nút hoàn tác. Kính thiếu hoặc vỡ thì đừng xác nhận, hãy báo trên màn dự án.' } },
} satisfies AssistantDraftKindLabels;

export const warehouseTables = {
  stock_items: 'Tồn kho',
  warehouse_receipts: 'Phiếu kho',
  supplier_profile: 'Nhà cung cấp',
};

export const warehouseEnums = {
  stockItemType: WAREHOUSE_ITEM_TYPE_MAP,
  stockUnit: { bar: 'Thanh', set: 'Bộ', pcs: 'Cái', meter: 'Mét', box: 'Hộp', bottle: 'Chai', m2: 'm²' },
  supplierType: SUPPLIER_TYPE_MAP,
  receiptType: RECEIPT_TYPE_MAP,
  receiptReason: RECEIPT_REASON_MAP,
  receiptStatus: fromStatusMap(RECEIPT_STATUS_MAP),
};

export const warehouseFields = {
  supplierCode: 'Mã nhà cung cấp',
  supplierName: 'Tên nhà cung cấp',
  contactName: 'Người liên hệ',
  itemCode: 'Mã',
  itemName: 'Tên',
  unit: 'Đơn vị',
  stock: 'Tồn',
  available: 'Còn dùng được',
  costPrice: 'Giá vốn',
  receiptCode: 'Phiếu',
  receiptType: 'Loại',
  receiptReason: 'Lý do',
  receiptStatus: 'Trạng thái',
  createdDate: 'Ngày lập',
  orderCode: 'Đơn kính',
  supplier: 'Nhà cung cấp',
  paneCount: 'Số tấm',
  areaM2: 'Diện tích (m²)',
  doorCodes: 'Cửa trong đơn',
  expectedDate: 'Ngày hẹn giao',
  deliveryDate: 'Ngày nhận kính',
};
