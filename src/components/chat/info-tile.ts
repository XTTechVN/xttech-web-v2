import { INFO_META } from './info-type';

// Ô thao tác của cột thông tin: vòng tròn nhỏ, nét mảnh, nhãn tối đa hai dòng
export const TILE = `${INFO_META} group flex min-w-0 max-w-[4.5rem] flex-1 cursor-pointer flex-col items-center gap-1.5 text-center text-slate-600`;
export const TILE_CIRCLE = 'flex size-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition group-active:bg-slate-200 md:group-hover:bg-slate-200';
export const TILE_ICON = { size: 17, strokeWidth: 1.5, 'aria-hidden': true } as const;
