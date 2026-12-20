import { motion, type Variants } from 'motion/react';
import { ArrowRight, ChevronsUp, Headphones } from 'lucide-react';
import { ZALO_SUPPORT_URL } from '@/config/app';
import { TRIAL_WELCOME_TEXT as TEXT } from '@/config/trial-welcome';

interface WelcomeOfferProps {
  list: Variants;
  item: Variants;
  onDismiss: () => void;
}

// Kéo lên quá ngưỡng này (px) thì coi là "trượt để bắt đầu"
const SWIPE_DISTANCE = -40;

// Nội dung dải dưới: thẻ quà tặng đào tạo, hai nút hành động và gợi ý trượt lên
export function WelcomeOffer({ list, item, onDismiss }: WelcomeOfferProps) {
  return (
    <motion.div
      variants={list}
      initial="hidden"
      animate="shown"
      className="mx-auto flex max-w-3xl flex-col items-center px-5 pb-[max(1.5vh,env(safe-area-inset-bottom),0.75rem)] text-center"
    >
      <motion.div
        variants={item}
        className="flex items-center gap-4 rounded-2xl border border-white/25 bg-white/10 px-4 py-3 text-left shadow-xl backdrop-blur-md"
      >
        <span
          aria-hidden
          className="flex size-12 flex-none items-center justify-center rounded-full border border-white/35 bg-gradient-to-b from-white/30 to-white/5 text-2xl md:size-14 md:text-3xl"
        >
          🎓
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wide text-amber-200 uppercase">{TEXT.giftLabel}</p>
          <p className="font-heading text-lg leading-snug font-bold text-amber-200 tabular-nums md:text-2xl">{TEXT.giftValue}</p>
          <p className="text-xs text-teal-50">{TEXT.giftNote}</p>
        </div>
      </motion.div>

      <motion.div variants={item} className="mt-4 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
        <a
          href={ZALO_SUPPORT_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onDismiss}
          className="flex h-11 items-center justify-center gap-2 rounded-full border border-white/40 bg-white/10 px-8 text-sm font-semibold transition hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
        >
          <Headphones size={18} aria-hidden />
          {TEXT.support}
        </a>
        <button
          type="button"
          onClick={onDismiss}
          className="group flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-amber-100/60 bg-gradient-to-r from-teal-500 via-teal-600 to-amber-400 px-8 text-sm font-semibold shadow-[0_0_24px_rgba(255,217,122,0.4)] transition hover:-translate-y-0.5 hover:brightness-110 focus-visible:ring-2 focus-visible:ring-amber-200 focus-visible:outline-none"
        >
          {TEXT.start}
          <ArrowRight size={18} aria-hidden className="transition-transform group-hover:translate-x-1" />
        </button>
      </motion.div>

      <motion.button
        type="button"
        variants={item}
        onClick={onDismiss}
        onPanEnd={(_, info) => info.offset.y < SWIPE_DISTANCE && onDismiss()}
        className="mt-2 flex cursor-pointer touch-none flex-col items-center rounded-control px-6 text-xs font-semibold text-teal-50 select-none focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
      >
        <ChevronsUp size={20} aria-hidden className="motion-safe:animate-bounce" />
        {TEXT.swipe}
      </motion.button>
    </motion.div>
  );
}
