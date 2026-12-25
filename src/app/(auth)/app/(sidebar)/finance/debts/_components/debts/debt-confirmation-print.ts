import dayjs from 'dayjs';
import { COMPANY_BLANK_TEXT } from '@/config/organization-profile';
import type { DebtConfirmation, DebtConfirmationKind } from '@/types';
import { formatCurrency, readVietnameseNumber } from '@/utils/currency';
import type { VoucherPrintOptions } from '@/utils/finance';
import { escapeHtml } from '@/utils/html';
import { printHtmlDocument } from '@/utils/print';

const PRINT_CSS = `
@page { size: A4 portrait; margin: 15mm; }
body { font-family: 'Times New Roman', Times, serif; color: #0f172a; font-size: 12pt; line-height: 1.35; margin: 0; }
h1 { margin: 10pt 0 2pt; font-size: 15pt; text-align: center; text-transform: uppercase; }
.center { text-align: center; font-style: italic; }
.party { margin-top: 8pt; }
table { width: 100%; border-collapse: collapse; margin: 8pt 0; font-size: 10.5pt; }
th, td { border: 1px solid #475569; padding: 3pt 5pt; vertical-align: top; }
tr { break-inside: avoid; }
th { background: #f1f5f9; }
.num { text-align: right; white-space: nowrap; }
.note { font-size: 10pt; font-style: italic; }
.signs { display: grid; grid-template-columns: 1fr 1fr; gap: 12pt; margin-top: 16pt; text-align: center; break-inside: avoid; }
.space { height: 70pt; }
`;

export const formatDay = (date: string): string => dayjs(date).format('DD/MM/YYYY');

/** Số dư âm nghĩa là đã trả trước, hiện bằng chữ thay cho dấu trừ */
export function formatDebtBalance(value: number, kind: DebtConfirmationKind): string {
  if (value >= 0) return formatCurrency(value);
  return `${kind === 'payable' ? 'Đã trả trước' : 'Khách trả trước'} ${formatCurrency(-value)}`;
}

function closingLabel(value: number, kind: DebtConfirmationKind): string {
  const [debtor, creditor] = kind === 'payable' ? ['Bên A', 'Bên B'] : ['Bên B', 'Bên A'];
  return value >= 0 ? `${debtor} còn phải trả ${creditor}` : `${debtor} đã trả trước cho ${creditor}`;
}

const amountCell = (value: number): string => (value === 0 ? '-' : escapeHtml(formatCurrency(value)));

function party(title: string, name: string, address?: string | null, taxCode?: string | null): string {
  return `<div class="party">
    <div><b>${title}: ${escapeHtml(name)}</b></div>
    <div>Địa chỉ: ${escapeHtml(address || COMPANY_BLANK_TEXT)}</div>
    <div>Mã số thuế: ${escapeHtml(taxCode || COMPANY_BLANK_TEXT)}</div>
  </div>`;
}

export async function printDebtConfirmation(data: DebtConfirmation, options: VoucherPrintOptions): Promise<void> {
  const { kind, closingBalance, unbilledAmount } = data;
  const rows = data.rows
    .map(
      (row) => `<tr>
        <td>${escapeHtml(formatDay(row.postingDate))}</td>
        <td>${escapeHtml(row.documentNo)}</td>
        <td>${escapeHtml(row.description)}${row.isUnbilled ? ' <i>(chưa đủ hóa đơn)</i>' : ''}</td>
        <td class="num">${amountCell(row.increaseAmount)}</td>
        <td class="num">${amountCell(row.decreaseAmount)}</td>
        <td class="num">${escapeHtml(formatDebtBalance(row.balance, kind))}</td>
      </tr>`,
    )
    .join('');

  const html = `
    <h1>Biên bản đối chiếu công nợ</h1>
    <div class="center">Từ ngày ${escapeHtml(formatDay(data.fromDate))} đến ngày ${escapeHtml(formatDay(data.toDate))}</div>
    ${party('Bên A', options.companyName || COMPANY_BLANK_TEXT, options.companyAddress, options.companyTaxCode)}
    ${party(`Bên B (${kind === 'payable' ? 'nhà cung cấp' : 'khách hàng'})`, data.partnerName, data.partnerAddress, data.partnerTaxCode)}
    <p>Số dư đầu kỳ: <b>${escapeHtml(formatDebtBalance(data.openingBalance, kind))}</b></p>
    <table>
      <thead><tr><th>Ngày</th><th>Số chứng từ</th><th>Nội dung</th><th>Phát sinh tăng</th><th>Phát sinh giảm</th><th>Số dư</th></tr></thead>
      <tbody>
        ${rows || '<tr><td colspan="6" class="center">Không có phát sinh trong kỳ</td></tr>'}
        <tr>
          <th colspan="3">Cộng phát sinh</th>
          <th class="num">${escapeHtml(formatCurrency(data.totalIncrease))}</th>
          <th class="num">${escapeHtml(formatCurrency(data.totalDecrease))}</th>
          <th></th>
        </tr>
      </tbody>
    </table>
    <p>Số dư cuối kỳ, ${closingLabel(closingBalance, kind)}: <b>${escapeHtml(formatCurrency(Math.abs(closingBalance)))}</b><br />
    <i>Bằng chữ: ${escapeHtml(readVietnameseNumber(Math.abs(closingBalance)))}</i></p>
    ${
      unbilledAmount !== 0
        ? `<p>Giá trị hàng nhận trong kỳ chưa đủ hóa đơn (tính đến ngày lập biên bản): <b>${escapeHtml(formatCurrency(unbilledAmount))}</b>.</p>
           <p class="note">Số này tính theo phiếu nhận, chưa trừ hàng trả lại và tiền đã thanh toán; phiếu mới có một phần hóa đơn vẫn tính toàn bộ. Chỉ để theo dõi hóa đơn, không cộng thêm vào số dư.</p>`
        : ''
    }
    <p class="note">${kind === 'payable' ? 'Đơn kính chưa sinh chứng từ thì chưa có trong biên bản. ' : ''}Đề nghị Bên B đối chiếu, ký xác nhận và gửi lại cho Bên A một bản.</p>
    <div class="signs">
      <div><b>Đại diện Bên A</b><div class="note">(Ký, họ tên, đóng dấu)</div><div class="space"></div></div>
      <div><b>Đại diện Bên B</b><div class="note">(Ký, họ tên, đóng dấu)</div><div class="space"></div></div>
    </div>`;

  await printHtmlDocument(html, `Doi-chieu-cong-no-${data.partnerName}-${data.toDate}`, PRINT_CSS);
}
