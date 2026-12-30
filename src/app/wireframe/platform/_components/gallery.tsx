'use client';

import { Fragment, useContext, useState } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { FLOWS, type Flow } from '../_constants/flows';
import { cx, PhoneContext } from './kit';
import { SCREENS, screenOf } from './screens';

const BASE = '/wireframe/platform';
const FEATURES = [...new Set(FLOWS.map((f) => f.feature))];
const anchor = (feature: string) => `f-${FEATURES.indexOf(feature)}`;
// Màn quên đưa vào luồng vẫn hiện ở cuối trang, không biến mất im lặng
const ORPHANS = Object.keys(SCREENS).filter((id) => !FLOWS.some((f) => f.steps.some((s) => s.id === id)));

function ModeSwitch({ phone, onChange }: { phone: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="inline-flex gap-1 rounded-control border border-slate-300 bg-white p-1">
      {[false, true].map((v) => (
        <button key={String(v)} type="button" aria-pressed={phone === v} onClick={() => onChange(v)} className={cx('min-h-9 rounded-control px-3 text-sm', phone === v ? 'bg-primary text-white' : 'text-slate-600')}>
          {v ? 'Điện thoại' : 'Máy tính'}
        </button>
      ))}
    </div>
  );
}

function Figure({ id }: { id: string }) {
  const s = screenOf(id)!;
  const phone = useContext(PhoneContext);
  return (
    <figure className="shrink-0">
      {/* Màn vẽ chỉ để nhìn: ẩn khỏi trình đọc màn hình, đã có tên và ghi chú bên dưới */}
      {/* Vẽ đúng cỡ thật rồi thu nhỏ */}
      <div aria-hidden="true" className={phone ? '[zoom:0.7]' : '[zoom:0.55]'}>{s.node}</div>
      <figcaption className="mt-2 max-w-72 text-center">
        <Link href={`${BASE}/${id}`} className="font-heading text-sm font-medium text-primary underline-offset-4 hover:underline">{s.title}</Link>
        <p className="text-xs text-slate-500">{s.note}</p>
      </figcaption>
    </figure>
  );
}

function FlowRow({ flow }: { flow: Flow }) {
  return (
    <div className="mb-8">
      <h3 className="mb-2 text-sm text-slate-500">{flow.title}</h3>
      <div className="flex items-center overflow-x-auto pb-3">
        {flow.steps.map((step, i) => (
          <Fragment key={step.id}>
            {i > 0 &&
              (flow.set ? (
                <div className="w-6 shrink-0" />
              ) : (
                <div className="flex w-28 shrink-0 flex-col items-center gap-1 px-2 text-center">
                  <span className="rounded-block bg-amber-100 px-2 py-1 text-[11px] font-medium leading-tight text-slate-800">{step.via}</span>
                  <ArrowRight size={18} className="text-primary" aria-hidden="true" />
                </div>
              ))}
            <Figure id={step.id} />
          </Fragment>
        ))}
      </div>
    </div>
  );
}

export function Gallery() {
  const [phone, setPhone] = useState(false);
  return (
    <PhoneContext.Provider value={phone}>
      <div className="flex min-h-dvh items-start gap-6 bg-slate-100 px-4 font-body text-slate-900 md:px-8">
      {/* Mục lục: dính bên trái, bấm để cuộn tới chức năng; màn hẹp dùng hàng nút ở đầu trang */}
      <nav aria-label="Chức năng" className="sticky top-0 hidden h-dvh w-44 shrink-0 flex-col gap-1 overflow-y-auto py-8 lg:flex">
        {FEATURES.map((f) => (
          <a key={f} href={`#${anchor(f)}`} className="rounded-control px-3 py-2 text-sm font-medium text-slate-600 hover:bg-primary/10 hover:text-primary">{f}</a>
        ))}
      </nav>
      <main className="min-w-0 flex-1 py-4 md:py-8">
        <h1 className="font-heading text-2xl font-semibold">Wireframe khu Quản trị nền tảng</h1>
        <p className="mt-1 text-sm text-slate-600">
          {Object.keys(SCREENS).length} màn, dữ liệu giả. Chỉ quản trị nền tảng vào được và làm được mọi thao tác; người khác bị đưa về /app/dashboard.{' '}
          <Link href="/wireframe" className="font-medium text-primary underline">Bản bấm được</Link>
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <ModeSwitch phone={phone} onChange={setPhone} />
          <nav aria-label="Chức năng" className="flex flex-wrap gap-1 lg:hidden">
            {FEATURES.map((f) => (
              <a key={f} href={`#${anchor(f)}`} className="inline-flex min-h-9 items-center rounded-control border border-slate-300 bg-white px-3 text-sm text-slate-600">{f}</a>
            ))}
          </nav>
        </div>
        {FEATURES.map((feature) => (
          <section key={feature} id={anchor(feature)} className="mt-8 scroll-mt-4">
            <h2 className="mb-3 border-b border-slate-300 pb-2 font-heading text-lg font-semibold">{feature}</h2>
            {FLOWS.filter((f) => f.feature === feature).map((f) => (
              <FlowRow key={f.title} flow={f} />
            ))}
          </section>
        ))}
        {ORPHANS.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 font-heading text-lg font-semibold">Chưa nằm trong luồng nào</h2>
            <div className="flex gap-6 overflow-x-auto">
              {ORPHANS.map((id) => (
                <Figure key={id} id={id} />
              ))}
            </div>
          </section>
        )}
      </main>
      </div>
    </PhoneContext.Provider>
  );
}

/** Xem riêng một màn, kèm các màn đi tiếp được theo luồng. */
export function Single({ id }: { id: string }) {
  const [phone, setPhone] = useState(false);
  const s = screenOf(id);
  const next = new Map(
    FLOWS.filter((f) => !f.set).flatMap((f) => f.steps.flatMap((step, i) => (step.id === id && f.steps[i + 1] ? [[f.steps[i + 1].id, f.steps[i + 1].via] as const] : []))),
  );
  if (!s) notFound();
  return (
    <PhoneContext.Provider value={phone}>
      <main className="flex min-h-dvh flex-col items-center gap-3 bg-slate-100 p-4 font-body text-slate-900">
        <div className="flex w-full max-w-[940px] flex-wrap items-center justify-between gap-2">
          <Link href={BASE} className="inline-flex min-h-11 items-center text-sm font-medium text-primary">← Tất cả màn</Link>
          <ModeSwitch phone={phone} onChange={setPhone} />
        </div>
        <h1 className="text-center font-heading text-lg font-semibold">{s.title}</h1>
        <p className="text-center text-sm text-slate-500">{s.note}</p>
        <div className="max-w-full overflow-x-auto" aria-hidden="true">
          <div className={phone ? '[zoom:0.8]' : '[zoom:0.75]'}>{s.node}</div>
        </div>
        <ul className="flex flex-col items-center gap-1">
          {[...next].map(([to, via]) => (
            <li key={to}>
              <Link href={`${BASE}/${to}`} className="inline-flex min-h-11 items-center text-sm text-primary underline">{via} → {screenOf(to)!.title}</Link>
            </li>
          ))}
        </ul>
      </main>
    </PhoneContext.Provider>
  );
}
