import type { Spotlight } from './use-spotlight';

const PAD = 4;
const DIM = 'rgb(15 30 36 / 0.42)';

// Làm tối nhẹ toàn màn hình, chừa lại khung sáng viền vàng quanh nhóm menu kèm nhãn số bước
export function TourSpotlight({ spotlight, label }: { spotlight: Spotlight; label: string }) {
  const { group } = spotlight;
  if (!group) return <div aria-hidden className="absolute inset-0" style={{ background: DIM }} />;

  const bottom = group.top + group.height + PAD;
  // nhóm sát đáy màn hình thì đưa nhãn lên phía trên khung
  const labelTop = bottom + 34 > window.innerHeight ? group.top - PAD - 26 : bottom + 6;

  return (
    <div aria-hidden>
      <div
        className="pointer-events-none absolute rounded-2xl border-2 border-amber-300 transition-all duration-300 ease-out motion-reduce:transition-none"
        style={{
          top: group.top - PAD,
          left: group.left - PAD,
          width: group.width + PAD * 2,
          height: group.height + PAD * 2,
          boxShadow: `0 0 0 200vmax ${DIM}, 0 0 22px 4px rgb(252 211 77 / 0.65), inset 0 0 10px rgb(252 211 77 / 0.35)`,
        }}
      />
      <p
        className="pointer-events-none absolute rounded-md bg-amber-200 px-2.5 py-1 text-[11px] font-bold whitespace-nowrap text-amber-900 uppercase shadow-md transition-all duration-300"
        style={spotlight.isHeader ? { top: group.top + 4, right: window.innerWidth - group.left + 10 } : { top: labelTop, left: group.left + 24 }}
      >
        {label}
      </p>
    </div>
  );
}
