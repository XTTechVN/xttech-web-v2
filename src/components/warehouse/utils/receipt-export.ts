import toast from 'react-hot-toast';
import type { WarehouseReceipt, WarehouseReceiptItem } from '@/types';
import { RECEIPT_REASON_MAP, RECEIPT_STATUS_MAP } from '@/config';
import { getWarehouseLetterhead } from '@/actions/warehouse';
import { buildWarehouseLetterhead, escapeHtml, getFileUrl, printHtmlDocument, showErrorToast } from '@/utils';
import { downloadOrShareBlob } from '@/utils/file';
import { RECEIPT_PRINT_CSS } from './receipt-print.constants';
import { toDisplayUnit } from './unit-mapping';

/** Các trường bản in và Excel dùng tới; phiếu đang lập chưa có mã, trạng thái, ngày tạo */
export type ReceiptDocument = Pick<
  WarehouseReceipt,
  | 'receiptType'
  | 'receiptReason'
  | 'projectName'
  | 'productionOrderCode'
  | 'supplierName'
  | 'sourceReceiptCode'
  | 'note'
  | 'totalAmount'
> &
  {
    code?: WarehouseReceipt['code'] | null;
    status?: WarehouseReceipt['status'] | null;
    createdAt?: WarehouseReceipt['createdAt'] | null;
    items?: Array<
      Pick<WarehouseReceiptItem, 'itemCode' | 'itemName' | 'unit' | 'quantity' | 'unitPrice' | 'totalPrice' | 'note' | 'offcutLengthMm'> &
        Partial<Pick<WarehouseReceiptItem, 'inputPriceMode' | 'inputUnitPrice' | 'originalInvoiceNumber'>>
    >;
  };

type ReceiptDocumentItem = NonNullable<ReceiptDocument['items']>[number];

// Ghi chú dòng, kèm hóa đơn gốc (phiếu trả) và đơn giá kg nếu dòng nhập theo kg
const lineNote = (it: ReceiptDocumentItem): string => {
  // Ghi chú đề-xê của máy chủ đã có chiều dài, không lặp lại
  const base = it.note || (it.offcutLengthMm ? `Nhôm thừa: ${it.offcutLengthMm}mm` : '');
  const note = [base, it.originalInvoiceNumber && `HĐ gốc: ${it.originalInvoiceNumber}`].filter(Boolean).join(' · ');
  if (it.inputPriceMode !== 'per_kg' || it.inputUnitPrice == null) return note;
  const kg = `Nhập theo kg: ${it.inputUnitPrice.toLocaleString('vi-VN')} đ/kg`;
  return note ? `${note} · ${kg}` : kg;
};

const UNSAVED_LABEL = 'Chưa lưu';
const formatCreatedAt = (createdAt?: string | null) => (createdAt ? new Date(createdAt) : new Date()).toLocaleString('vi-VN');

const isSupplierReturn = (receipt: ReceiptDocument) => receipt.receiptReason === 'supplier_return';
const isIssueReturn = (receipt: ReceiptDocument) => receipt.receiptReason === 'issue_return';
const ISSUE_RETURN_TITLE = 'Nhập lại kho từ phiếu xuất';

// Mọi chuỗi do người dùng nhập phải qua đây trước khi ghép vào HTML của bản in
const esc = (value: string | null | undefined) => escapeHtml(value ?? '');

// Đầu phiếu dùng chung cho bản in và Excel; lấy lúc bấm để luôn đúng hồ sơ doanh nghiệp hiện tại
async function loadReceiptLetterhead() {
  const seller = await getWarehouseLetterhead();
  return { ...buildWarehouseLetterhead(seller), logoUrl: getFileUrl(seller.logoPath) };
}

/**
 * Xuất dữ liệu phiếu xuất/nhập kho thành file Excel (.xlsx) chuẩn
 */
export async function exportReceiptToExcel(receipt: ReceiptDocument): Promise<void> {
  const items = receipt.items || [];
  if (items.length === 0) {
    toast.error('Phiếu kho không có mặt hàng nào để xuất Excel!');
    return;
  }

  try {
    const letterhead = await loadReceiptLetterhead();
    // Nạp khi bấm để thư viện Excel không nằm trong gói tải đầu của màn kho
    const [{ buildTableSheet }, { packWorksheetsToXlsx }] = await Promise.all([
      import('@/utils/glass-excel/table-sheet-builder'),
      import('@/utils/glass-excel/xlsx-openxml-packager'),
    ]);
    const isImport = receipt.receiptType === 'import';
    const typeTitle = isImport ? 'PHIẾU NHẬP KHO' : 'PHIẾU XUẤT KHO';
    const reasonLabel = RECEIPT_REASON_MAP[receipt.receiptReason] || receipt.receiptReason;
    const statusLabel = receipt.status ? RECEIPT_STATUS_MAP[receipt.status]?.label || receipt.status : UNSAVED_LABEL;
    const createdDateStr = formatCreatedAt(receipt.createdAt);
    const transactionType = isSupplierReturn(receipt)
      ? 'Xuất trả nhà cung cấp'
      : isIssueReturn(receipt)
        ? ISSUE_RETURN_TITLE
        : isImport
          ? 'Nhập kho'
          : 'Xuất kho';

    const metaRows = [
      [`Mã phiếu: ${receipt.code ?? UNSAVED_LABEL}`, `Trạng thái: ${statusLabel}`],
      [`Loại giao dịch: ${transactionType}`, `Lý do: ${reasonLabel}`],
      [`Công trình: ${receipt.projectName || 'Kho xưởng tổng'}`, `Lệnh sản xuất: ${receipt.productionOrderCode || '-'}`],
      [`Nhà cung cấp: ${receipt.supplierName || '-'}`, `Thời gian tạo: ${createdDateStr}`],
    ];
    if (receipt.sourceReceiptCode) metaRows.push([`Chứng từ gốc: ${receipt.sourceReceiptCode}`]);
    if (receipt.note) metaRows.push([`Ghi chú: ${receipt.note}`]);

    const delivererLabel = isIssueReturn(receipt) ? 'Người trả vật tư' : 'Người giao hàng';
    const sheet = buildTableSheet({
      name: isImport ? 'PhieuNhapKho' : 'PhieuXuatKho',
      letterhead: [letterhead.name, ...letterhead.addressLines, letterhead.contactLine],
      title: typeTitle,
      metaRows,
      columns: [
        { header: 'STT', width: 6, kind: 'center' },
        { header: 'Mã hàng', width: 19, kind: 'code' },
        { header: 'Tên mặt hàng', width: 40, kind: 'text' },
        { header: 'Số lượng', width: 10, kind: 'quantity' },
        { header: 'ĐVT', width: 8, kind: 'center' },
        { header: 'Đơn giá (VNĐ)', width: 15, kind: 'money' },
        { header: 'Thành tiền (VNĐ)', width: 17, kind: 'amount' },
        { header: 'Ghi chú', width: 44, kind: 'text' },
      ],
      body: items.map((it, idx) => [
        idx + 1,
        it.itemCode,
        it.itemName,
        it.quantity,
        toDisplayUnit(it.unit),
        it.unitPrice || 0,
        it.totalPrice || 0,
        lineNote(it),
      ]),
      totalLabel: 'TỔNG CỘNG TIỀN (VNĐ):',
      totals: { 6: receipt.totalAmount || 0 },
      signatures: [
        { title: 'Người lập phiếu', from: 0, to: 1 },
        { title: isSupplierReturn(receipt) ? 'Nhà cung cấp nhận hàng' : isImport ? delivererLabel : 'Người nhận vật tư', from: 2, to: 2 },
        { title: 'Thủ kho', from: 3, to: 5 },
        { title: 'Quản đốc xưởng duyệt', from: 6, to: 7 },
      ],
    });

    const filename = `${isImport ? 'Phieu_Nhap_Kho' : 'Phieu_Xuat_Kho'}_${receipt.code ?? 'Chua_Luu'}.xlsx`;
    await downloadOrShareBlob(new Uint8Array(packWorksheetsToXlsx([sheet], [])).buffer, filename);
    toast.success('Đã xuất file Excel phiếu kho thành công!');
  } catch (err: unknown) {
    showErrorToast(err, 'Lỗi xuất file Excel phiếu kho');
  }
}

/**
 * Mở hộp thoại in phiếu xuất/nhập kho theo mẫu biểu chuẩn công ty
 */
export async function printReceiptDocument(receipt: ReceiptDocument): Promise<void> {
  const items = receipt.items || [];
  if (items.length === 0) {
    toast.error('Phiếu kho không có mặt hàng nào để in!');
    return;
  }

  try {
    const letterhead = await loadReceiptLetterhead();
    const logoHtml = letterhead.logoUrl ? `<img class="company-logo" src="${esc(letterhead.logoUrl)}" alt="" />` : '';
    const subLinesHtml = [...letterhead.addressLines, letterhead.contactLine]
      .map((line) => `<div class="company-sub">${esc(line)}</div>`)
      .join('');
    const isImport = receipt.receiptType === 'import';
    const typeTitle = isImport ? 'PHIẾU NHẬP KHO' : 'PHIẾU XUẤT KHO';
    const reasonLabel = RECEIPT_REASON_MAP[receipt.receiptReason] || receipt.receiptReason;
    const createdDateStr = formatCreatedAt(receipt.createdAt);
    const isReturn = isSupplierReturn(receipt);
    // Chỉ xuất theo lệnh mới ghi "sản xuất"; lý do xuất khác in theo nhãn lý do
    const exportLabel = receipt.receiptReason === 'production_issue' ? 'Xuất kho sản xuất' : reasonLabel;
    const importLabel = isIssueReturn(receipt) ? ISSUE_RETURN_TITLE : 'Nhập kho vật tư';
    const transactionLabel = isReturn ? 'Xuất trả nhà cung cấp' : isImport ? importLabel : exportLabel;
    // Nhập lại kho: người mang vật tư về là nội bộ, không phải người giao hàng của NCC
    const delivererLabel = isIssueReturn(receipt) ? 'Người trả vật tư' : 'Người giao hàng';
    const receiverLabel = isReturn ? 'Nhà cung cấp nhận hàng' : isImport ? delivererLabel : 'Người nhận vật tư';

    const itemsRowsHtml = items
      .map(
        (it, idx) => `
        <tr>
          <td style="text-align: center;">${idx + 1}</td>
          <td style="font-family: monospace; font-weight: 600;">${esc(it.itemCode)}</td>
          <td>
            <div style="font-weight: 500;">${esc(it.itemName)}</div>
            ${
              it.offcutLengthMm
                ? `<div style="font-size: 10px; color: #6b21a8; font-family: monospace;">(Thanh thừa: ${it.offcutLengthMm}mm)</div>`
                : ''
            }
            ${it.originalInvoiceNumber ? `<div style="font-size: 10px; color: #475569;">HĐ gốc: ${esc(it.originalInvoiceNumber)}</div>` : ''}
          </td>
          <td style="text-align: right; font-weight: 700;">${it.quantity.toLocaleString('vi-VN')}</td>
          <td style="text-align: center;">${esc(toDisplayUnit(it.unit))}</td>
          <td style="text-align: right;">
            ${(it.unitPrice || 0).toLocaleString('vi-VN')} đ
            ${
              it.inputPriceMode === 'per_kg' && it.inputUnitPrice != null
                ? `<div style="font-size: 10px; color: #475569;">(${it.inputUnitPrice.toLocaleString('vi-VN')} đ/kg)</div>`
                : ''
            }
          </td>
          <td style="text-align: right; font-weight: 700;">${(it.totalPrice || 0).toLocaleString('vi-VN')} đ</td>
        </tr>`,
      )
      .join('');

    const html = `
      <div class="company-header">
        ${logoHtml}
        <div>
          <div class="company-name">${esc(letterhead.name)}</div>
          ${subLinesHtml}
        </div>
      </div>
      <div class="receipt-title">
        <h2>${typeTitle}</h2>
        <div class="receipt-code">Số phiếu: <b>${esc(receipt.code ?? UNSAVED_LABEL)}</b></div>
        <div class="receipt-date">Ngày lập: ${createdDateStr}</div>
      </div>
      <div class="meta-box">
        <div class="meta-row">
          <div><b>Loại giao dịch:</b> ${esc(transactionLabel)}</div>
          <div><b>Lý do nghiệp vụ:</b> ${esc(reasonLabel)}</div>
        </div>
        <div class="meta-row">
          <div><b>Công trình:</b> ${esc(receipt.projectName || 'Kho xưởng tổng')}</div>
          <div><b>Lệnh sản xuất:</b> ${esc(receipt.productionOrderCode || 'Không')}</div>
        </div>
        ${receipt.supplierName ? `<div class="meta-row"><div><b>Nhà cung cấp:</b> ${esc(receipt.supplierName)}</div></div>` : ''}
        ${receipt.sourceReceiptCode ? `<div class="meta-row"><div><b>Chứng từ gốc:</b> ${esc(receipt.sourceReceiptCode)}</div></div>` : ''}
        ${receipt.note ? `<div class="meta-row"><div><b>Ghi chú:</b> ${esc(receipt.note)}</div></div>` : ''}
      </div>
      <table class="items-table">
        <thead>
          <tr>
            <th style="width: 35px; text-align: center;">STT</th>
            <th style="width: 110px;">Mã hàng</th>
            <th>Tên mặt hàng & Quy cách</th>
            <th style="width: 65px; text-align: right;">SL</th>
            <th style="width: 55px; text-align: center;">ĐVT</th>
            <th style="width: 95px; text-align: right;">Đơn giá</th>
            <th style="width: 110px; text-align: right;">Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRowsHtml}
          <tr class="total-row">
            <td colspan="6" style="text-align: right; font-weight: bold; text-transform: uppercase;">Tổng cộng tiền hàng:</td>
            <td style="text-align: right; font-weight: bold; font-size: 13px;">${(receipt.totalAmount || 0).toLocaleString('vi-VN')} đ</td>
          </tr>
        </tbody>
      </table>
      <div class="signatures-grid">
        <div class="sig-col">
          <b>Người lập phiếu</b>
          <div class="sig-note">(Ký, họ tên)</div>
        </div>
        <div class="sig-col">
          <b>${receiverLabel}</b>
          <div class="sig-note">(Ký, họ tên)</div>
        </div>
        <div class="sig-col">
          <b>Thủ kho</b>
          <div class="sig-note">(Ký, họ tên)</div>
        </div>
        <div class="sig-col">
          <b>Quản đốc xưởng duyệt</b>
          <div class="sig-note">(Ký, họ tên)</div>
        </div>
      </div>
    `;

    await printHtmlDocument(html, `${typeTitle} - ${receipt.code ?? UNSAVED_LABEL}`, RECEIPT_PRINT_CSS);
  } catch (err: unknown) {
    showErrorToast(err, 'Lỗi in phiếu kho');
  }
}
