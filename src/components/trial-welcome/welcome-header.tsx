import { motion, type Variants } from 'motion/react';
import { Check, Sparkle } from 'lucide-react';
import { TRIAL_WELCOME_PERKS as PERKS, TRIAL_WELCOME_TEXT as TEXT } from '@/config/trial-welcome';
import type { TrialWelcome } from '@/types/me';

const formatDay = (iso: string) => new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

const TWINKLES = ['-top-1 -right-2 size-3.5', 'top-3 -left-4 size-2.5', '-bottom-1 -left-1 size-3'];

// Nội dung dải trên: biểu tượng quà, lời chúc mừng, tên gói và hạn dùng thử
export function WelcomeHeader({ welcome, list, item }: { welcome: TrialWelcome; list: Variants; item: Variants }) {
  return (
    <motion.div
      variants={list}
      initial="hidden"
      animate="shown"
      className="mx-auto flex max-w-3xl flex-col items-center px-5 pt-[max(3vh,env(safe-area-inset-top),1.25rem)] text-center"
    >
      <motion.div variants={item} aria-hidden className="relative">
        <span className="flex size-16 items-center justify-center rounded-full border border-white/40 bg-gradient-to-b from-white/30 to-white/5 text-3xl shadow-[0_0_30px_rgba(255,217,122,0.45),inset_0_1px_8px_rgba(255,255,255,0.5)] md:size-[clamp(4rem,9vh,5rem)] md:text-4xl">
          🎁
        </span>
        {TWINKLES.map((position) => (
          <Sparkle key={position} className={`absolute fill-amber-200 text-amber-200 motion-safe:animate-pulse ${position}`} />
        ))}
      </motion.div>
      <motion.p variants={item} className="mt-3 flex items-center gap-2 text-sm font-semibold tracking-widest text-amber-200 uppercase">
        <Sparkle aria-hidden className="size-3 fill-current" />
        {TEXT.eyebrow}
        <Sparkle aria-hidden className="size-3 fill-current" />
      </motion.p>
      <motion.h2 variants={item} className="mt-1 font-heading text-2xl leading-tight font-bold drop-shadow-md md:text-[clamp(1.75rem,4.4vh,2.75rem)]">
        {TEXT.titleLead(welcome.trialDays)}
        <span className="block">
          {TEXT.titleTrial}{' '}
          <span className="bg-gradient-to-b from-amber-100 to-amber-300 bg-clip-text text-transparent">{TEXT.titlePlan(welcome.planName)}</span>
        </span>
      </motion.h2>
      <motion.p variants={item} className="mt-2 text-sm text-teal-50 md:text-base">
        {TEXT.expiresLabel} <span className="font-semibold text-white tabular-nums">{formatDay(welcome.expiresAt)}</span>
      </motion.p>
      {welcome.planName.startsWith(PERKS.planPrefix) && (
        <motion.ul variants={item} className="mt-3 grid grid-cols-1 gap-x-5 gap-y-1 text-left text-xs sm:grid-cols-2 md:text-[13px]">
          {PERKS.items.map((perk) => (
            <li key={perk} className="flex items-center gap-1.5">
              <Check aria-hidden className="size-4 flex-none text-amber-200" />
              {perk}
            </li>
          ))}
        </motion.ul>
      )}
    </motion.div>
  );
}
