import React from 'react';
import { ContourBox, ContourRegion } from '../arch-contour';
import { CadContour, insetRect, regionPath, ringCornerLines, ringPath } from '../cad-contour';
import { CadOpeningSymbol } from './cad-opening-symbol';

interface Insets {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface CadContourRingProps {
  contour: CadContour;
  /** Độ lùi phần cung của mép ngoài (px) */
  d: number;
  box: ContourBox;
  /** Bản rộng từng cạnh thẳng; phần cong dùng bản cạnh trên */
  bars: Insets;
  fill: string;
  joint?: string;
  strokeWidth?: string;
}

/** Vành 4 cạnh (đảo, khung cánh, nẹp) uốn theo viền cửa */
export const CadContourRing: React.FC<CadContourRingProps> = ({
  contour,
  d,
  box,
  bars,
  fill,
  joint = '45',
  strokeWidth = '0.7',
}) => {
  const outer = contour.region(d, box);
  if (!outer) return null;
  const inner = contour.region(d + bars.top, insetRect(box, bars.left, bars.top, bars.right, bars.bottom));
  return (
    <g stroke="#27272a" strokeWidth={strokeWidth}>
      <path d={ringPath(outer, inner)} fill={fill} fillRule="evenodd" />
      {inner &&
        ringCornerLines(outer, inner, box, joint).map(([[x1, y1], [x2, y2]]) => (
          <line key={`${x1}-${y1}`} x1={x1} y1={y1} x2={x2} y2={y2} />
        ))}
    </g>
  );
};

const LEFT_HINGE = ['swing_left', 'le-trai-mo-ra', 'le-trai-mo-vao', 'gap-xep-le-trai', 'canh-quay', 'tilt_turn'];
const RIGHT_HINGE = ['swing_right', 'le-phai-mo-ra', 'le-phai-mo-vao', 'gap-xep-le-phai'];
const DASHED = ['le-trai-mo-vao', 'le-phai-mo-vao'];

interface CadContourSymbolProps {
  type: string;
  /** Vùng lòng cánh đã cắt theo viền */
  region: ContourRegion;
  clipId: string;
}

/**
 * Ký hiệu chiều mở trong lòng cánh cong: cánh quay dựng tam giác có đỉnh nằm trên viền (co vào trong kính),
 * các ký hiệu khác giữ dạng chữ nhật và cắt theo viền.
 */
export const CadContourSymbol: React.FC<CadContourSymbolProps> = ({ type, region, clipId }) => {
  const first = region[0];
  const last = region[region.length - 1];
  const top = Math.min(...region.map((c) => c.t));
  const bottom = Math.max(...region.map((c) => c.b));
  const yMid = (top + bottom) / 2;
  const width = last.x - first.x;

  /** Đầu trái/phải của viền tại tung độ y */
  const xAtY = (y: number, isLeft: boolean): number => {
    const cols = isLeft ? region : [...region].reverse();
    const k = cols.findIndex((c) => c.t <= y && c.b >= y);
    if (k <= 0) return cols[0].x;
    const a = cols[k - 1];
    const c = cols[k];
    const ratio = a.t > y ? (a.t - y) / Math.max(1e-6, a.t - c.t) : (y - a.b) / Math.max(1e-6, c.b - a.b);
    return a.x + (c.x - a.x) * Math.max(0, Math.min(1, ratio));
  };

  const types = type.split(',').map((s) => s.trim().toLowerCase());

  return (
    <g className="pointer-events-none">
      {types.map((symbol) => {
        const isLeft = LEFT_HINGE.includes(symbol);
        if (!isLeft && !RIGHT_HINGE.includes(symbol)) {
          return (
            <g key={symbol} clipPath={`url(#${clipId})`}>
              <CadOpeningSymbol cx={first.x} cy={top} cw={width} ch={bottom - top} type={symbol} />
            </g>
          );
        }
        const free = isLeft ? last : first;
        const points = [`${free.x},${free.t}`, `${xAtY(yMid, isLeft)},${yMid}`, `${free.x},${free.b}`];
        return (
          <g key={symbol} fill="none" stroke="#dc2626" strokeWidth="1.1">
            <polyline points={points.join(' ')} strokeDasharray={DASHED.includes(symbol) ? '3,3' : undefined} />
            {symbol === 'tilt_turn' && (
              <polyline
                points={`${first.x},${first.t} ${first.x + width / 2},${bottom} ${last.x},${last.t}`}
                strokeDasharray="3,3"
              />
            )}
          </g>
        );
      })}
    </g>
  );
};

/** Khai báo clipPath theo một vùng viền */
export const CadRegionClip: React.FC<{ id: string; region: ContourRegion }> = ({ id, region }) => (
  <defs>
    <clipPath id={id}>
      <path d={regionPath(region)} />
    </clipPath>
  </defs>
);

/** Viền cam nét đứt của ô đang chọn */
export const CadRegionOutline: React.FC<{ region: ContourRegion | null }> = ({ region }) =>
  region && (
    <path
      d={regionPath(region)}
      fill="none"
      stroke="#f59e0b"
      strokeWidth="1.5"
      strokeDasharray="5,3"
      pointerEvents="none"
    />
  );
