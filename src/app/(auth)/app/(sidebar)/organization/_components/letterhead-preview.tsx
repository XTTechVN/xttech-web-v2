import { QUOTATION_TEMPLATE } from '@/config';
import type { CompanyInfo } from '@/types';
import { buildCompanySignName, buildContractPartyB, buildQuotationLetterhead, getFileUrl } from '@/utils';

// Xem trước theo nội dung đang nhập (kể cả chưa lưu)
export function LetterheadPreview({ seller }: { seller: CompanyInfo }) {
  const letterhead = buildQuotationLetterhead(seller);
  const partyB = buildContractPartyB(seller);

  return (
    <section className="rounded-block border border-slate-200/80 bg-white p-4">
      <h2 className="text-sm font-semibold text-slate-900">Xem trước</h2>

      <h3 className="mt-3 text-xs font-medium text-slate-500">Đầu báo giá</h3>
      <div className="mt-1.5 flex items-center gap-3 text-xs leading-snug text-slate-800 [overflow-wrap:anywhere]">
        {seller.logoPath && (
          <img src={getFileUrl(seller.logoPath)} alt="Logo" className="size-16 flex-none object-contain" />
        )}
        <div className="min-w-0">
          <p className="font-bold uppercase text-red-700">{letterhead.name}</p>
          {letterhead.lines.map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </div>
      </div>
      <p className="mt-2 text-center text-xs font-bold text-slate-900 [overflow-wrap:anywhere]">
        {seller.quotationTitle || QUOTATION_TEMPLATE.defaultTitle}
      </p>
      <p className="mt-1 text-right text-xs uppercase text-slate-600">Ký: {buildCompanySignName(seller)}</p>

      <h3 className="mt-4 border-t border-slate-100 pt-3 text-xs font-medium text-slate-500">Bên B trong hợp đồng</h3>
      <div className="mt-1.5 text-xs leading-snug text-slate-800 [overflow-wrap:anywhere]">
        <p className="font-bold uppercase">{partyB.name}</p>
        {partyB.lines.map((line, index) => (
          <p key={index} className="whitespace-pre-wrap">
            {line}
          </p>
        ))}
      </div>
    </section>
  );
}
