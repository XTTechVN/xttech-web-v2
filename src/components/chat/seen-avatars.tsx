import { Avatar } from '@/components';

export interface SeenPerson {
  id: string;
  name: string;
  src?: string;
}

const MAX_SHOWN = 3;

/** Dải avatar nhỏ xếp chồng hé nhau; quá 3 người thì chấm cuối là "+N" */
export function AvatarStack({ people, max = MAX_SHOWN }: { people: SeenPerson[]; max?: number }) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <span className="inline-flex items-center -space-x-1.5" title={people.map((p) => p.name).join(', ')}>
      {shown.map((p) => (
        <span key={p.id} className="inline-flex rounded-full ring-1 ring-white">
          <Avatar src={p.src} name={p.name} size="xs" className="!size-4 !text-[8px]" />
        </span>
      ))}
      {rest > 0 && (
        <span className="inline-flex size-4 items-center justify-center rounded-full bg-slate-100 text-[9px] font-medium tabular-nums text-slate-600 ring-1 ring-white">
          +{rest}
        </span>
      )}
    </span>
  );
}

/** Avatar những người đã xem, nằm dưới tin cuối của mình (kiểu Messenger) */
export function SeenAvatars({ people }: { people: SeenPerson[] }) {
  if (people.length === 0) return null;
  return (
    <div className="mt-0.5 flex justify-end pr-1" aria-label={`Đã xem: ${people.map((p) => p.name).join(', ')}`}>
      <AvatarStack people={people} />
    </div>
  );
}
