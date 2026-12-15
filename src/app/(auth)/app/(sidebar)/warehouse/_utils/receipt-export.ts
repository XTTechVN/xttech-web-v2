import toast from 'react-hot-toast';
import { WarehouseReceipt } from '@/types';
import { RECEIPT_REASON_MAP, RECEIPT_STATUS_MAP } from '@/config';
import { getWarehouseLetterhead } from '@/actions/warehouse';
import { buildWarehouseLetterhead, escapeHtml, getFileUrl, printHtmlDocument, showErrorToast } from '@/utils';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import { RECEIPT_PRINT_CSS } from '../_constants/receipt-print.constants';

const isSupplierReturn = (receipt: WarehouseReceipt) => receipt.receiptReason === 'supplier_return';
const isIssueReturn = (receipt: WarehouseReceipt) => receipt.receiptReason === 'issue_return';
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
export async function exportReceiptToExcel(receipt: WarehouseReceipt): Promise<void> {
  const items = receipt.items || [];
  if (items.length === 0) {
    toast.error('Phiếu kho không có mặt hàng nào để xuất Excel!');
    return;
  }

  try {
    const letterhead = await loadReceiptLetterhead();
    const XLSX = await import('xlsx');
    const isImport = receipt.receiptType === 'import';
    const typeTitle = isImport ? 'PHIẾU NHẬP KHO' : 'PHIẾU XUẤT KHO';
    const reasonLabel = RECEIPT_REASON_MAP[receipt.receiptReason] || receipt.receiptReason;
    const statusLabel = RECEIPT_STATUS_MAP[receipt.status]?.label || receipt.status;
    const createdDateStr = new Date(receipt.createdAt).toLocaleString('vi-VN');
    const transactionType = isSupplierReturn(receipt)
      ? 'Xuất trả nhà cung cấp'
      : isIssueReturn(receipt)
        ? ISSUE_RETURN_TITLE
        : isImport
          ? 'Nhập kho'
          : 'Xuất kho';

    const rows: (string | number)[][] = [
      [letterhead.name],
      ...letterhead.addressLines.map((line) => [line]),
      [letterhead.contactLine],
      [],
      [typeTitle],
      [`Mã phiếu: ${receipt.code}`, `Trạng thái: ${statusLabel}`],
      [`Loại giao dịch: ${transactionType}`, `Lý do: ${reasonLabel}`],
      [`Công trình: ${receipt.projectName || 'Kho xưởng tổng'}`, `Lệnh sản xuất: ${receipt.productionOrderCode || '-'}`],
      [`Nhà cung cấp: ${receipt.supplierName || '-'}`, `Thời gian tạo: ${createdDateStr}`],
    ];

    if (receipt.sourceReceiptCode) {
      rows.push([`Chứng từ gốc: ${receipt.sourceReceiptCode}`]);
    }

    if (receipt.note) {
      rows.push([`Ghi chú: ${receipt.note}`]);
    }

    rows.push([]);
    rows.push(['STT', 'Mã hàng', 'Tên mặt hàng', 'Số lượng', 'Đơn vị tính', 'Đơn giá (VNĐ)', 'Thành tiền (VNĐ)', 'Ghi chú']);

    items.forEach((it, idx) => {
      const noteParts: string[] = [];
      if (it.offcutLengthMm) {
        noteParts.push(`Nhôm thừa: ${it.offcutLengthMm}mm`);
      }
      if (it.note) {
        noteParts.push(it.note);
      }

      rows.push([
        idx + 1,
        it.itemCode,
        it.itemName,
        it.quantity,
        toDisplayUnit(it.unit),
        it.unitPrice || 0,
        it.totalPrice || 0,
        noteParts.join(' | '),
      ]);
    });

    rows.push([]);
    rows.push(['', '', '', '', 'TỔNG CỘNG TIỀN (VNĐ):', '', receipt.totalAmount || 0, '']);

    const ws = XLSX.utils.aoa_to_sheet(rows);

    // Căn độ rộng cột tối ưu
    ws['!cols'] = [{ wch: 6 }, { wch: 18 }, { wch: 34 }, { wch: 12 }, { wch: 10 }, { wch: 16 }, { wch: 18 }, { wch: 26 }];

    const wb = XLSX.utils.book_new();
    const sheetName = isImport ? 'PhieuNhapKho' : 'PhieuXuatKho';
    XLSX.utils.book_append_sheet(wb, ws, sheetName);

    const filename = `${isImport ? 'Phieu_Nhap_Kho' : 'Phieu_Xuat_Kho'}_${receipt.code}.xlsx`;
    XLSX.writeFile(wb, filename);
    toast.success('Đã xuất file Excel phiếu kho thành công!');
  } catch (err: unknown) {
    showErrorToast(err, 'Lỗi xuất file Excel phiếu kho');
  }
}

/**
 * Mở hộp thoại in phiếu xuất/nhập kho theo mẫu biểu chuẩn công ty
 */
export async function printReceiptDocument(receipt: WarehouseReceipt): Promise<void> {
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
    const createdDateStr = new Date(receipt.createdAt).toLocaleString('vi-VN');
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
          </td>
          <td style="text-align: right; font-weight: 700;">${it.quantity.toLocaleString('vi-VN')}</td>
          <td style="text-align: center;">${esc(toDisplayUnit(it.unit))}</td>
          <td style="text-align: right;">${(it.unitPrice || 0).toLocaleString('vi-VN')} đ</td>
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
        <div class="receipt-code">Số phiếu: <b>${esc(receipt.code)}</b></div>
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

    await printHtmlDocument(html, `${typeTitle} - ${receipt.code}`, RECEIPT_PRINT_CSS);
  } catch (err: unknown) {
    showErrorToast(err, 'Lỗi in phiếu kho');
  }
}
