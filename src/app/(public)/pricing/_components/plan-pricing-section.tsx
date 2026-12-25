'use client';

import React, { useState } from 'react';
import { Check, ExternalLink, Zap, Layers } from 'lucide-react';
import { CYCLE_MONTHS, formatVnd, savePercent, type Cycle, type PricingPlan as Plan, type PricingSectionData } from '../_constants/pricing.constants';

interface PriceView {
  price: string;
  unit: string | null;
  /** Dòng phụ dưới giá (một dòng duy nhất) */
  note: string | null;
}

const CYCLE_OPTIONS: { id: Cycle; label: string; unit: string }[] = [
  { id: 'm', label: 'Theo tháng', unit: '/tháng' },
  { id: 'y1', label: '1 năm', unit: '/năm' },
  { id: 'y2', label: '2 năm', unit: '/2 năm' },
  { id: 'y3', label: '3 năm', unit: '/3 năm' },
];
const unitOf = (cycle: Cycle) => CYCLE_OPTIONS.find((o) => o.id === cycle)!.unit;

/* Tính nội dung giá hiển thị theo kỳ thanh toán */
const getPriceView = (plan: Plan, cycle: Cycle): PriceView => {
  const total = plan.prices[cycle];
  if (!total) return { price: 'Miễn phí', unit: null, note: plan.priceSubText };
  if (cycle === 'm') return { price: formatVnd(total), unit: '/tháng', note: `Thanh toán ${formatVnd(total)}/tháng` };

  const months = CYCLE_MONTHS[cycle];
  const perMonth = `~${formatVnd(total / months)}/tháng`;
  const percent = savePercent(plan.prices.m, total, months);
  // chỉ hiện "Tiết kiệm" khi thực sự rẻ hơn trả tháng
  return { price: formatVnd(total), unit: unitOf(cycle), note: percent > 0 ? `${perMonth} · Tiết kiệm ${percent}%` : perMonth };
};

/* % tiết kiệm lớn nhất của một kỳ, để hiện trên nút chọn kỳ */
const getMaxSave = (plans: Plan[], cycle: Cycle) =>
  cycle === 'm' ? 0 : Math.max(0, ...plans.filter((p) => p.prices[cycle] > 0).map((p) => savePercent(p.prices.m, p.prices[cycle], CYCLE_MONTHS[cycle])));

/* ---------- Công tắc Theo tháng / Theo năm ---------- */
const CycleToggle = ({ value, onChange, plans }: { value: Cycle; onChange: (v: Cycle) => void; plans: Plan[] }) => (
  <div role="tablist" aria-label="Chu kỳ thanh toán" className="inline-flex flex-wrap items-center gap-1 rounded-3xl bg-primary/5 p-1">
    {CYCLE_OPTIONS.map((opt) => {
      const isActive = value === opt.id;
      const maxSave = getMaxSave(plans, opt.id);
      return (
        <button
          key={opt.id}
          type="button"
          role="tab"
          aria-selected={isActive}
          onClick={() => onChange(opt.id)}
          className={`flex cursor-pointer items-center gap-1.5 rounded-full whitespace-nowrap px-3 py-1.5 text-xs font-bold transition-all sm:px-4 ${
            isActive ? 'bg-primary text-white shadow-sm' : 'text-gray-600 hover:text-primary'
          }`}
        >
          {opt.label}
          {maxSave > 0 && (
            <span className="rounded-full px-1.5 py-0.5 text-[10px] font-extrabold text-white bg-gradient-to-r from-[var(--hero-accent-from)] to-[var(--hero-accent-to)]">
              -{maxSave}%
            </span>
          )}
        </button>
      );
    })}
  </div>
);

/* ---------- Thẻ một gói ---------- */
const PlanCard = ({ plan, cycle }: { plan: Plan; cycle: Cycle }) => {
  const view = getPriceView(plan, cycle);
  const tax = plan.taxes[cycle];
  const highlights = tax ? [...plan.highlights, { bold: 'Kế toán có thuế', rest: `+${formatVnd(tax)}${unitOf(cycle)}` }] : plan.highlights;

  return (
    <div
      className={`group relative flex h-full w-[280px] shrink-0 snap-center flex-col rounded-3xl border border-primary/10 bg-white p-6 text-gray-900 shadow-sm transition-all duration-300 ease-out hover:-translate-y-2 hover:scale-[1.02] hover:border-primary hover:bg-primary hover:text-white hover:shadow-2xl hover:shadow-primary/30 sm:w-auto sm:shrink sm:snap-align-none ${
        plan.isPopular ? 'lg:z-10' : ''
      }`}
    >
      {plan.isPopular && (
        <div className="absolute -top-3.5 left-6 whitespace-nowrap rounded-full bg-gradient-to-r from-[var(--hero-accent-from)] to-[var(--hero-accent-to)] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm transition-transform duration-300 group-hover:scale-105">
          Bán chạy nhất
        </div>
      )}

      <h3 className="line-clamp-1 text-lg font-bold transition-colors duration-300 group-hover:text-white">{plan.name}</h3>

      <div className="group/price mt-3 flex h-9 cursor-pointer items-baseline gap-x-1.5">
        <span className="inline-block origin-left text-3xl font-extrabold tracking-tight text-primary transition-all duration-300 ease-out group-hover:scale-105 group-hover:text-[var(--hero-accent-to)]">
          {view.price}
        </span>
        {view.unit && <span className="text-sm text-gray-500 transition-colors duration-300 group-hover:text-white/80">{view.unit}</span>}
      </div>
      <p className="mb-5 mt-2 flex min-h-[34px] items-center text-xs leading-snug text-gray-500 transition-colors duration-300 group-hover:font-semibold group-hover:text-[var(--hero-accent-to)]">
        {view.note}
      </p>

      <button
        type="button"
        className="flex h-[44px] min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border-2 border-primary bg-white px-4 py-2.5 text-sm font-bold text-primary transition-all duration-300 group-hover:border-transparent group-hover:bg-gradient-to-r group-hover:from-[var(--hero-accent-from)] group-hover:to-[var(--hero-accent-to)] group-hover:text-white"
      >
        {plan.buttonText}
      </button>

      <ul className="mt-6 flex-1 space-y-3.5 border-t border-primary/10 pt-5 transition-colors duration-300 group-hover:border-white/20">
        {highlights.map((h) => (
          <li key={h.bold} className="flex gap-2.5 text-sm leading-snug">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary transition-colors duration-300 group-hover:text-[var(--hero-accent-to)]" strokeWidth={3} />
            <span className="text-gray-500 transition-colors duration-300 group-hover:text-white/80">
              <b className="font-bold text-gray-900 transition-colors duration-300 group-hover:text-white">{h.bold}</b>
              {h.rest && ` ${h.rest}`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

/* ---------- Mua lẻ theo phân hệ ---------- */
const RetailTable = ({ retail, cycle }: { retail: PricingSectionData['retail']; cycle: Cycle }) => {
  const [tier, setTier] = useState(retail.tiers[0]?.code ?? '');

  return (
    <div className="rounded-3xl border border-primary/10 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="text-lg font-bold">Mua lẻ theo phân hệ</h3>
          <p className="text-xs text-gray-500">Phân hệ không mua vẫn dùng ở mức gói Cu</p>
        </div>
        <div role="group" aria-label="Hạng mua lẻ" className="inline-flex w-fit items-center gap-1 rounded-full bg-primary/5 p-1">
          {retail.tiers.map((t) => (
            <button
              key={t.code}
              type="button"
              aria-pressed={tier === t.code}
              onClick={() => setTier(t.code)}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                tier === t.code ? 'bg-primary text-white shadow-sm' : 'text-gray-600 hover:text-primary'
              }`}
            >
              Hạng {t.name}
            </button>
          ))}
        </div>
      </div>
      <ul className="mt-4 grid grid-cols-[minmax(0,1fr)] border-t border-primary/10 md:grid-cols-2 md:gap-x-10">
        {retail.rows.map((row) => {
          const price = row.prices[tier]?.[cycle];
          return (
            <li key={row.name} className="flex items-center justify-between gap-3 border-b border-primary/5 py-3 text-sm">
              <span className="min-w-0 text-gray-700">{row.name}</span>
              <span className="shrink-0 font-bold text-primary">{price == null ? 'Tặng kèm' : formatVnd(price)}</span>
            </li>
          );
        })}
      </ul>
      {retail.gifts.length > 0 && <p className="mt-3 text-xs text-gray-500">Tặng kèm khi mua: {retail.gifts.join(', ')}.</p>}
    </div>
  );
};

/* ---------- Section bảng giá theo ngành (Nhôm / Xây dựng / Kinh doanh) ---------- */
const PlanPricingSection = ({ data }: { data: PricingSectionData }) => {
  const { header, plans, addOns, footerNote, retail } = data;
  const [cycle, setCycle] = useState<Cycle>('y1');

  return (
    <div className="w-full bg-white px-4 py-6 font-sans text-gray-900 sm:px-8 lg:px-16 xl:px-24">
      <div className="mx-auto w-full max-w-7xl space-y-4">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Layers className="h-5 w-5" />
              </div>
              <h2 className="flex items-center gap-2 text-xl font-extrabold text-primary sm:text-2xl">
                {header.title}
                <ExternalLink className="h-4 w-4 shrink-0 text-primary" />
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded bg-primary/10 px-2 py-0.5 font-medium text-primary">{header.badge}</span>
              <span className="text-gray-500">{header.subTitle}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-gray-500 md:justify-end md:gap-4">
            <div className="flex items-center gap-1.5">{header.resetNote}</div>
            <CycleToggle value={cycle} onChange={setCycle} plans={plans} />
          </div>
        </div>

        {/* Mobile: vuốt ngang, mỗi lần dừng ở một thẻ · Tablet: 2 cột · Desktop: 4 cột */}
        <div className="-mx-4 overflow-x-auto px-4 pb-4 pt-6 sm:mx-0 sm:overflow-visible sm:px-0 lg:py-8">
          <div className="flex snap-x snap-mandatory gap-4 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {plans.map((plan) => (
              <PlanCard key={plan.id} plan={plan} cycle={cycle} />
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center gap-3">
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-primary/10 bg-white px-4 py-3 shadow-sm sm:rounded-full sm:px-5">
            <div className="mr-1 flex items-center gap-1.5 text-xs font-bold text-gray-800">
              <Zap className="h-3.5 w-3.5 fill-primary text-primary" />
              <span>Hết hạn mức? Mua thêm</span>
            </div>
            {addOns.map((addOn) => (
              <div key={addOn.text} className="flex items-center gap-1 rounded-full bg-primary/5 px-3 py-1.5 text-xs font-medium text-gray-700">
                <span>{addOn.text}</span>
                <span className="font-bold text-primary">{addOn.price}</span>
              </div>
            ))}
          </div>
          <p className="text-center text-[11px] text-gray-500">{footerNote}</p>
        </div>

        <RetailTable retail={retail} cycle={cycle} />
      </div>
    </div>
  );
};

export default PlanPricingSection;
