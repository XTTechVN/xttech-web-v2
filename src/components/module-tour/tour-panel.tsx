import { motion } from 'motion/react';
import { Lightbulb } from 'lucide-react';
import { MODULE_TOUR_ITEMS, MODULE_TOUR_TEXT as TEXT } from '@/config/module-tour';
import type { TourStep } from './use-tour-steps';

const HEADING = 'flex items-center gap-2 font-heading text-sm font-bold text-white';
const GLASS = 'rounded-xl border border-white/15 bg-white/10';

// Nội dung một bước trên nền kính mờ: module làm gì, chủ và nhân viên được gì, từng mục con, nên bắt đầu từ đâu
export function TourPanel({ step, reduced }: { step: TourStep; reduced: boolean }) {
  const { title, section, content } = step;
  return (
    <motion.article
      initial={{ opacity: 0, y: reduced ? 0 : 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      aria-live="polite"
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 py-4 md:px-5"
    >
      <header>
        <p className="text-xs font-bold tracking-widest text-amber-200 uppercase">✨ {title} ✨</p>
        <h2 className="mt-2 font-heading text-xl leading-snug font-bold md:text-[22px]">{content.headline}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-100">{content.summary}</p>
      </header>

      <section className="grid gap-3 sm:grid-cols-2">
        {[
          { icon: '🎯', title: TEXT.owner, points: content.owner },
          { icon: '🤝', title: TEXT.staff, points: content.staff },
        ].map((group) => (
          <div key={group.title} className="flex flex-col gap-2">
            <h3 className={HEADING}>
              <span aria-hidden>{group.icon}</span>
              {group.title}
            </h3>
            <ul className="flex flex-1 flex-col gap-2">
              {group.points.map((point) => (
                <li key={point} className={`flex flex-1 items-start gap-2 px-3 py-2 text-[13px] leading-relaxed ${GLASS}`}>
                  <span aria-hidden className="mt-2 size-1.5 flex-none rounded-full bg-amber-300" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section>
        <h3 className={HEADING}>
          <span aria-hidden>⚡</span>
          {step.featuresTitle ?? TEXT.features}
        </h3>
        <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(165px,1fr))] gap-2">
          {section.items.map((item) => (
            <li key={item.id} className={`p-3 ${GLASS}`}>
              <span
                aria-hidden
                className="flex size-9 items-center justify-center rounded-lg border border-amber-200/50 bg-gradient-to-br from-amber-200/30 to-teal-300/30 text-amber-100"
              >
                {item.icon}
              </span>
              <p className="mt-2 text-[13px] font-semibold">{item.label}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">{MODULE_TOUR_ITEMS[item.id]}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={`flex items-center gap-3 p-3 ${GLASS}`}>
        <span
          aria-hidden
          className="flex size-10 flex-none items-center justify-center rounded-full border border-amber-200/60 bg-amber-300/20 text-amber-200 shadow-[0_0_16px_rgba(252,211,77,0.4)]"
        >
          <Lightbulb size={20} />
        </span>
        <div>
          <h3 className="font-heading text-sm font-bold">{TEXT.firstStep}</h3>
          <p className="mt-0.5 text-[13px] leading-relaxed text-slate-100">{content.firstStep}</p>
        </div>
      </section>
    </motion.article>
  );
}
