const TILE = 256;
const ZOOM = 16;
/** Số ô lấy mỗi phía quanh điểm: đủ phủ khung rộng ~600px, cao ~160px */
const SPAN_X = 3;
const SPAN_Y = 1;

// Tọa độ điểm trên lưới ô (đơn vị: ô, có phần lẻ) theo phép chiếu Web Mercator
const tileOf = (lat: number, lng: number) => {
  const n = 2 ** ZOOM;
  const rad = (lat * Math.PI) / 180;
  return { x: ((lng + 180) / 360) * n, y: ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n };
};

/** Bản đồ tĩnh quanh một điểm, ghép từ các ô ảnh (cùng nguồn với bản đồ nhân sự), không cần thư viện bản đồ trong từng tin */
export function MapPreview({ lat, lng, label }: { lat: number; lng: number; label: string }) {
  const p = tileOf(lat, lng);
  const cx = Math.floor(p.x);
  const cy = Math.floor(p.y);
  const tiles: { x: number; y: number }[] = [];
  for (let dy = -SPAN_Y; dy <= SPAN_Y; dy++) for (let dx = -SPAN_X; dx <= SPAN_X; dx++) tiles.push({ x: cx + dx, y: cy + dy });
  return (
    <span role="img" aria-label={label} className="relative block h-32 overflow-hidden bg-slate-100">
      {tiles.map((t) => (
        <img
          key={`${t.x}-${t.y}`}
          src={`https://mt${(t.x + t.y) % 4}.google.com/vt/lyrs=m&x=${t.x}&y=${t.y}&z=${ZOOM}`}
          alt=""
          draggable={false}
          loading="lazy"
          width={TILE}
          height={TILE}
          className="absolute max-w-none select-none"
          style={{ left: `calc(50% + ${(t.x - p.x) * TILE}px)`, top: `calc(50% + ${(t.y - p.y) * TILE}px)` }}
        />
      ))}
      <span aria-hidden className="absolute left-1/2 top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-primary shadow-md ring-4 ring-primary/25" />
    </span>
  );
}
