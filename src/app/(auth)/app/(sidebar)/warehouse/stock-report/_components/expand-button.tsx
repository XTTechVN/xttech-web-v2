import { Minus, Plus } from 'lucide-react';

interface Props {
  open: boolean;
  itemCode: string;
  onClick: () => void;
}

export function ExpandButton({ open, itemCode, onClick }: Props) {
  const label = `${open ? 'Ẩn' : 'Xem'} phiếu của ${itemCode}`;
  const Icon = open ? Minus : Plus;
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={open}
      title={label}
      onClick={onClick}
      className="inline-flex size-11 flex-none cursor-pointer items-center justify-center rounded-control text-primary active:bg-primary/10 md:size-10 md:hover:bg-primary/10"
    >
      <span className="flex size-5 items-center justify-center rounded border border-primary/40 bg-white">
        <Icon size={14} aria-hidden="true" />
      </span>
    </button>
  );
}
