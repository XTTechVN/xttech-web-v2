import { motion } from 'motion/react';
import { cn } from '@/utils/cn';
import type { ChatReaction } from '@/types';

// Bộ cảm xúc nhanh; phải khớp ALLOWED_REACTIONS ở API
export const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'] as const;

/** Hàng chọn cảm xúc; bấm đúng cảm xúc đang chọn thì gỡ */
export function EmojiRow({ mine, onPick, className }: { mine?: string; onPick: (emoji: string) => void; className?: string }) {
  return (
    <div role="group" aria-label="Thả cảm xúc" className={cn('flex items-center gap-0.5', className)}>
      {REACTION_EMOJIS.map((emoji, i) => (
        <motion.button
          key={emoji}
          initial={{ opacity: 0, scale: 0.4, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 520, damping: 20, delay: 0.03 * i }}
          whileHover={{ scale: 1.25 }}
          whileTap={{ scale: 0.9 }}
          type="button"
          aria-label={`Thả ${emoji}`}
          aria-pressed={mine === emoji}
          onClick={() => onPick(emoji)}
          className={cn('inline-flex size-9 items-center justify-center rounded-full text-xl leading-none', mine === emoji && 'bg-primary/10')}
        >
          {emoji}
        </motion.button>
      ))}
    </div>
  );
}

/** Huy hiệu cảm xúc dưới bong bóng: mỗi loại một ô kèm số người; ô của mình có viền primary, bấm để thả/gỡ */
export function ReactionBadges({ reactions, meId, align, onToggle }: { reactions: ChatReaction[]; meId: string; align: 'start' | 'end'; onToggle?: (emoji: string) => void }) {
  if (reactions.length === 0) return null;
  const groups = new Map<string, { count: number; mine: boolean }>();
  for (const r of reactions) {
    const g = groups.get(r.emoji) ?? { count: 0, mine: false };
    groups.set(r.emoji, { count: g.count + 1, mine: g.mine || r.userId === meId });
  }
  return (
    <div className={cn('relative z-10 -mt-1.5 flex flex-wrap gap-1 px-2', align === 'end' ? 'justify-end' : 'justify-start')}>
      {[...groups].map(([emoji, g]) => (
        <button
          key={emoji}
          type="button"
          disabled={!onToggle}
          onClick={() => onToggle?.(emoji)}
          aria-label={`${emoji} ${g.count} người${g.mine ? ', gồm bạn' : ''}`}
          aria-pressed={g.mine}
          className={cn(
            'inline-flex h-6 items-center gap-1 rounded-full border bg-white px-1.5 text-xs leading-none shadow-sm tabular-nums',
            g.mine ? 'border-primary text-primary' : 'border-slate-200 text-slate-600',
          )}
        >
          <span className="text-sm">{emoji}</span>
          {g.count > 1 && <span>{g.count}</span>}
        </button>
      ))}
    </div>
  );
}
