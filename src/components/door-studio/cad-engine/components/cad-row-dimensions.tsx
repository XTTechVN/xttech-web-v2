import React from 'react';
import { SceneCellNode } from '../../studio-types';
import { MullionBar } from '../cad-types';
import { ColumnRow, ColumnRowChain } from '../cad-row-chains';

type EditDimensionHandler = (
  target: 'w' | 'h' | 'cell' | 'cell-w' | 'cell-h' | 'handleHeight',
  cellId?: string,
  displayedVal?: number
) => void;

interface CadRowDimensionsProps {
  ox: number;
  oy: number;
  fw: number;
  fh: number;
  h: number;
  dimSubRightX: number;
  /** Nhánh cũ (cửa thẳng hàng): hàng danh nghĩa + đố ngang đã sắp theo y */
  horizSlices: SceneCellNode[];
  horizMullions: MullionBar[];
  /** Nhánh lệch hàng: chuỗi hàng đo thật của cột ngoài cùng bên phải (nhiều hàng) */
  rightChain?: ColumnRow[];
  /** Nhánh lệch hàng: các cột còn lại hiện chip số đo từng hàng */
  chipChains?: ColumnRowChain[];
  onEditDimension?: EditDimensionHandler;
}

const MIN_CHIP_ROW_PX = 14;
const CHIP_THICKNESS_PX = 15;
const CHIP_FONT_SIZE = 11;

/** Cỡ chữ (đơn vị viewBox) của số đo tổng thể W / H */
export const OVERALL_DIMENSION_FONT_SIZE = 15;
const SEGMENT_DIMENSION_FONT_SIZE = 13;
const MIN_DIMENSION_FONT_SIZE = 8.5;
/** Bề rộng trung bình 1 chữ số đậm so với cỡ chữ */
const DIGIT_WIDTH_RATIO = 0.6;
/** Khe hở giữa chữ số và đường thước */
export const DIMENSION_TEXT_GAP = 3;

/** Kiểu chữ dùng chung cho mọi số đo trên bản vẽ: đậm vừa, xanh sẫm, viền trắng mảnh */
export const DIMENSION_TEXT_PROPS = {
  fill: '#0b2559',
  fontFamily: 'system-ui, sans-serif',
  fontWeight: 600,
  textAnchor: 'middle',
  paintOrder: 'stroke',
  stroke: '#ffffff',
  strokeWidth: 3,
  strokeLinejoin: 'round',
} as const;

/** Cỡ chữ số đo theo đoạn: thu nhỏ vừa đủ khi đoạn ngắn hơn chiều dài con số */
export const fitDimensionFontSize = (spanPx: number, label: number): number =>
  Math.max(
    MIN_DIMENSION_FONT_SIZE,
    Math.min(SEGMENT_DIMENSION_FONT_SIZE, (spanPx - 3) / (String(label).length * DIGIT_WIDTH_RATIO))
  );

const RulerSegment: React.FC<{
  ox: number;
  fw: number;
  dimSubRightX: number;
  topY: number;
  botY: number;
  label: number;
  cellId?: string;
  onEditDimension?: EditDimensionHandler;
}> = ({ ox, fw, dimSubRightX, topY, botY, label, cellId, onEditDimension }) => {
  const fontSize = fitDimensionFontSize(botY - topY, label);
  const textX = dimSubRightX - fontSize / 2 - DIMENSION_TEXT_GAP;
  const textY = (topY + botY) / 2;
  return (
    <g>
      <line x1={ox + fw} y1={topY} x2={dimSubRightX} y2={topY} strokeDasharray="2,2" />
      <line x1={ox + fw} y1={botY} x2={dimSubRightX} y2={botY} strokeDasharray="2,2" />
      <line x1={dimSubRightX} y1={topY} x2={dimSubRightX} y2={botY} strokeWidth="0.9" />
      <circle cx={dimSubRightX} cy={topY} r={2} fill="#2563eb" />
      <circle cx={dimSubRightX} cy={botY} r={2} fill="#2563eb" />
      <text
        {...DIMENSION_TEXT_PROPS}
        x={textX}
        y={textY}
        fontSize={fontSize}
        dominantBaseline="middle"
        transform={`rotate(-90, ${textX}, ${textY})`}
        className="cursor-pointer hover:fill-red-600"
        onClick={() => onEditDimension?.('cell-h', cellId, label)}
      >
        {label}
      </text>
    </g>
  );
};

/** Chip số đo chiều cao hàng đặt ở mép trái hàng trong cột (nền trắng viền xanh, xoay -90°) */
const RowChip: React.FC<{
  xLeft: number;
  row: ColumnRow;
  onEditDimension?: EditDimensionHandler;
}> = ({ xLeft, row, onEditDimension }) => {
  if (row.yBottom - row.yTop < MIN_CHIP_ROW_PX) return null;
  const centerY = (row.yTop + row.yBottom) / 2;
  const centerX = xLeft + CHIP_THICKNESS_PX / 2 + 2;
  const chipLength = Math.min(
    row.yBottom - row.yTop - 2,
    String(row.mm).length * CHIP_FONT_SIZE * DIGIT_WIDTH_RATIO + 8
  );
  return (
    <g
      className={row.editableCellId ? 'cursor-pointer' : 'cursor-default'}
      onClick={(event) => {
        event.stopPropagation();
        if (row.editableCellId) onEditDimension?.('cell-h', row.editableCellId, row.mm);
      }}
    >
      <rect
        x={centerX - CHIP_THICKNESS_PX / 2}
        y={centerY - chipLength / 2}
        width={CHIP_THICKNESS_PX}
        height={chipLength}
        rx={3}
        fill="#ffffff"
        stroke="#2563eb"
        strokeWidth="0.8"
      />
      <text
        x={centerX}
        y={centerY}
        fontSize={Math.min(CHIP_FONT_SIZE, fitDimensionFontSize(chipLength, row.mm))}
        fontWeight={DIMENSION_TEXT_PROPS.fontWeight}
        fill={DIMENSION_TEXT_PROPS.fill}
        fontFamily={DIMENSION_TEXT_PROPS.fontFamily}
        textAnchor="middle"
        dominantBaseline="middle"
        transform={`rotate(-90, ${centerX}, ${centerY})`}
      >
        <title>{`Chiều cao hàng: ${row.mm} mm (Nhấp để sửa)`}</title>
        {row.mm}
      </text>
    </g>
  );
};

/**
 * Thước chiều cao phụ bên phải bản vẽ.
 * - Cửa thẳng hàng: giữ nguyên cách vẽ cũ (hàng danh nghĩa, gióng theo đố ngang).
 * - Cửa lệch hàng: dùng chuỗi hàng đo thật của cột ngoài cùng bên phải + chip số đo ở các cột còn lại.
 */
export const CadRowDimensions: React.FC<CadRowDimensionsProps> = ({
  ox,
  oy,
  fw,
  fh,
  h,
  dimSubRightX,
  horizSlices,
  horizMullions,
  rightChain,
  chipChains,
  onEditDimension,
}) => {
  const segmentProps = { ox, fw, dimSubRightX, onEditDimension };

  if (rightChain) {
    return (
      <>
        <g stroke="#2563eb" strokeWidth="0.8">
          {rightChain.map((row, idx) => (
            <RulerSegment
              key={idx}
              {...segmentProps}
              topY={Number(row.yTop.toFixed(2))}
              botY={Number(row.yBottom.toFixed(2))}
              label={row.mm}
              cellId={row.editableCellId}
            />
          ))}
        </g>
        {(chipChains ?? []).map((chain) =>
          chain.rows.map((row, idx) => (
            <RowChip key={`chip-${chain.columnIndex}-${idx}`} xLeft={chain.xLeft} row={row} onEditDimension={onEditDimension} />
          ))
        )}
      </>
    );
  }

  const count = horizSlices.length;
  const rowScaledHeights = horizSlices.map((child) => (child.h / h) * fh);
  return (
    <g stroke="#2563eb" strokeWidth="0.8">
      {horizSlices.map((child, idx) => {
        const childHScale = rowScaledHeights[idx];
        const fallbackCurY = oy + rowScaledHeights.slice(0, idx).reduce((sum, value) => sum + value, 0);

        // Gióng chuẩn vào tim đố ngang (Center of Horizontal Mullion)
        const topY =
          idx === 0
            ? oy
            : horizMullions[idx - 1]
              ? Number((horizMullions[idx - 1].y + horizMullions[idx - 1].h / 2).toFixed(2))
              : Number(fallbackCurY.toFixed(2));
        const botY =
          idx === count - 1
            ? oy + fh
            : horizMullions[idx]
              ? Number((horizMullions[idx].y + horizMullions[idx].h / 2).toFixed(2))
              : Number((fallbackCurY + childHScale).toFixed(2));

        return (
          <RulerSegment key={idx} {...segmentProps} topY={topY} botY={botY} label={child.h} cellId={child.id} />
        );
      })}
    </g>
  );
};
