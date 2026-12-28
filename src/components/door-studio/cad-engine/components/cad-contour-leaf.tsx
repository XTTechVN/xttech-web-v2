import React, { useId } from 'react';
import { SashConfig } from '../../studio-types';
import { resolveLeverHandleStyle } from '../../utils/door-handle-style';
import { ContourBox } from '../arch-contour';
import { CadContour, insetRect, regionPath } from '../cad-contour';
import {
  hasDefaultLeafHandle,
  isSecondaryLeafOfPair,
  LeafGeometry,
  resolveHandleHeightMm,
  resolveHandleY,
} from '../cad-leaf-geometry';
import { buildSashSubPanes, SashSubPane } from '../cad-leaf-subpanes';
import { isLeafReversalOpenBottom, resolveLeafReversalBoxRect } from '../cad-reversal-utils';
import { CadMetrics, LeafCell } from '../cad-types';
import { CadContourRing, CadContourSymbol, CadRegionClip, CadRegionOutline } from './cad-contour-parts';
import { CadGlassEffectOverlay } from './cad-glass-effect-overlay';
import { renderCadGrille } from './cad-grille';
import { CadDoubleDoorHardware, CadLeafHardware, resolveLeafHandleFlags } from './cad-leaf-hardware';

interface CadContourLeafProps {
  leaf: LeafCell;
  allLeaves: LeafCell[];
  geometry: LeafGeometry;
  metrics: CadMetrics;
  contour: CadContour;
  /** Độ lùi phần cung của ô: khung bao + đảo cụm (px) */
  arcInset: number;
  /** Hoành độ đỉnh vòm khi thanh uốn được cắt đôi tại đỉnh (px) */
  apexCutX?: number;
  selectedCellId: string | null;
  doorHeightMm: number;
  originY: number;
  frameHeightPx: number;
  aluminumColor: string;
  hardwareColor: string;
  sashConfig?: SashConfig;
  onSelectCell: (cellId: string | null) => void;
}

const uniform = (v: number, bottom = v) => ({ left: v, top: v, right: v, bottom });

/**
 * Ô cánh / vách kính bị cung cửa cắt: đảo, khung cánh, đố, nẹp, kính, lưới, tia mở đều chạy theo viền chung của cả cửa.
 * Ô không chạm cung vẫn vẽ bằng `CadRectangularLeaf`.
 */
export const CadContourLeaf: React.FC<CadContourLeafProps> = ({
  leaf,
  allLeaves,
  geometry,
  metrics,
  contour,
  arcInset,
  apexCutX,
  selectedCellId,
  doorHeightMm,
  originY,
  frameHeightPx,
  aluminumColor,
  hardwareColor,
  sashConfig,
  onSelectCell,
}) => {
  const uid = `contour-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const { node } = leaf;
  const { isFixed, isDouble, hasReversalWall, hasReversalSash, reversalD, sashBox, inner, sashJoint, thickness } =
    geometry;
  const isHydraulic = Boolean(sashConfig?.isHydraulic || node.isHydraulic);
  const isReversalOpenBottom = isLeafReversalOpenBottom(leaf, isHydraulic);
  const hasReversal = hasReversalWall || hasReversalSash;
  const sashArc = arcInset + reversalD;
  const paneArc = sashArc + thickness.top;
  const flags = resolveLeafHandleFlags(node);
  const isSlim = !isFixed && !isDouble && sashConfig?.sashStyle === 'slim' && !flags.isSlidingDoorSash;

  const select = (id: string) => (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelectCell(id);
  };

  const sashRing = (key: string, box: ContourBox) => (
    <g key={key} onClick={select(node.id)} className="cursor-pointer">
      <CadContourRing contour={contour} d={sashArc} box={box} bars={thickness} fill={aluminumColor} joint={sashJoint} />
    </g>
  );

  /** Nẹp + kính + lưới + viền chọn của một ô kính; symbol: ký hiệu mở đi kèm ô (cánh đôi) */
  const pane = (sub: SashSubPane, key: string, symbol?: string) => {
    const bw = Math.min(leaf.beadW ?? metrics.bead, Math.max(0.5, (Math.min(sub.w, sub.h) - 4) / 2));
    const isOpenBead = sub.bead.gh2 > sub.h - 2 * bw + 0.1;
    const glassBox = insetRect(sub, bw, bw, bw, isOpenBead ? 0 : bw);
    const glass = contour.region(paneArc + bw, glassBox);
    const clipId = `${uid}-${key}`;
    const grille = sub.node.grilleConfig || node.grilleConfig;
    const paneType = sub.node.paneType ?? 'glass';
    const bars = uniform(bw, isOpenBead ? 0 : bw);
    return (
      <g key={key}>
        <CadContourRing
          contour={contour}
          d={paneArc}
          box={sub}
          bars={bars}
          fill={aluminumColor}
          joint={(sub.node.beadJoint || node.beadJoint) === '45' ? '45' : '90_vert'}
          strokeWidth="0.5"
        />
        {glass && (
          <>
            <CadRegionClip id={clipId} region={glass} />
            <path
              d={regionPath(glass)}
              fill={sub.paneFill}
              fillOpacity={sub.paneOpacity}
              onClick={select(sub.id)}
              className="cursor-pointer"
            />
            {paneType === 'glass' && (
              <CadGlassEffectOverlay
                cellId={key}
                pathD={regionPath(glass)}
                bbox={{ x: glassBox.x, y: glassBox.y, width: glassBox.w, height: glassBox.h }}
                clipId={clipId}
                effect={sub.node.glassVisualEffect}
                color={sub.node.glassVisualColor}
                splitCount={sub.node.glassSplitCount ?? node.glassSplitCount}
              />
            )}
            {paneType === 'glass' && grille && (
              <g clipPath={`url(#${clipId})`} className="pointer-events-none">
                {renderCadGrille(glassBox.x, glassBox.y, glassBox.w, glassBox.h, grille)}
              </g>
            )}
            {symbol && <CadContourSymbol type={symbol} region={glass} clipId={clipId} />}
            {selectedCellId === sub.id && !isDouble && (
              <path
                d={regionPath(glass)}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="1.8"
                strokeDasharray="4,2"
                pointerEvents="none"
              />
            )}
          </>
        )}
      </g>
    );
  };

  const reversalRing = hasReversal && reversalD > 0 && (
    <CadContourRing
      contour={contour}
      d={arcInset}
      box={resolveLeafReversalBoxRect(leaf, isHydraulic)}
      bars={uniform(reversalD, isReversalOpenBottom ? 0 : reversalD)}
      fill={aluminumColor}
    />
  );

  const hardwareGeometryY = () =>
    resolveHandleY(geometry, resolveHandleHeightMm(node, Boolean(sashConfig?.isHydraulic)), {
      doorHeightMm,
      originY,
      frameHeightPx,
    });

  if (isSlim) {
    const region = contour.region(sashArc, sashBox);
    if (!region) return null;
    const clipId = `${uid}-slim`;
    return (
      <g onClick={select(node.id)} className="cursor-pointer">
        {reversalRing}
        <CadRegionClip id={clipId} region={region} />
        <path d={regionPath(region)} fill={aluminumColor} stroke="#27272a" strokeWidth="0.9" />
        <g clipPath={`url(#${clipId})`}>
          {[0.25, 0.75].map((ratio) => (
            <line
              key={ratio}
              x1={sashBox.x + sashBox.w * ratio}
              y1={sashBox.y}
              x2={sashBox.x + sashBox.w * ratio}
              y2={sashBox.y + sashBox.h}
              stroke="#18181b"
              strokeOpacity={0.35}
              strokeWidth="0.5"
            />
          ))}
        </g>
        <CadContourSymbol type={node.sashType} region={region} clipId={clipId} />
      </g>
    );
  }

  if (isDouble) {
    const astragal = metrics.astragal;
    const sashW = (sashBox.w - astragal) / 2;
    const sides = [
      { key: 'l', x: sashBox.x, symbol: 'swing_left' },
      { key: 'r', x: sashBox.x + sashW + astragal, symbol: 'swing_right' },
    ];
    const astragalRegion = contour.region(sashArc, { x: sashBox.x + sashW, y: sashBox.y, w: astragal, h: sashBox.h });
    return (
      <g onClick={select(node.id)} className="cursor-pointer">
        {reversalRing}
        {sides.map((side) => {
          const box = { x: side.x, y: sashBox.y, w: sashW, h: sashBox.h };
          const paneBox = insetRect(box, thickness.left, thickness.top, thickness.right, thickness.bottom);
          const { subPanes } = buildSashSubPanes({
            node: { ...node, sashMullions: undefined, children: undefined },
            inner: paneBox,
            isFixed: false,
            mullionThickness: metrics.sashMullion,
            beadWidth: leaf.beadW ?? metrics.bead,
            aluminumColor,
          });
          return (
            <g key={side.key}>
              {sashRing(side.key, box)}
              {subPanes.map((sub) => pane(sub, `${side.key}-${sub.id}`, side.symbol))}
            </g>
          );
        })}
        {astragalRegion && (
          <path d={regionPath(astragalRegion)} fill={aluminumColor} stroke="#27272a" strokeWidth="0.7" />
        )}
        <CadDoubleDoorHardware
          leftSashRightStileCenterX={sashBox.x + sashW - thickness.right / 2}
          rightSashLeftStileCenterX={sashBox.x + sashW + astragal + thickness.left / 2}
          handleY={hardwareGeometryY()}
          maxPullLengthPx={sashBox.h - 40}
          scale={metrics.scale}
          hardwareColor={hardwareColor}
          isHydraulic={isHydraulic}
          leverStyle={resolveLeverHandleStyle(sashConfig?.family, doorHeightMm)}
        />
        {selectedCellId === node.id && (
          <CadRegionOutline region={contour.region(paneArc, inner)} />
        )}
      </g>
    );
  }

  const { subPanes, mullionBars } = buildSashSubPanes({
    node,
    inner,
    isFixed,
    mullionThickness: metrics.sashMullion,
    beadWidth: leaf.beadW ?? metrics.bead,
    aluminumColor,
    isOpenBottom: Boolean(isFixed && hasReversalWall && isReversalOpenBottom),
  });
  // Vạch cắt đỉnh: chỉ khi đỉnh vòm nằm trong ô và cạnh trên ô chạy theo cung tại đó
  const isApexInside =
    apexCutX !== undefined &&
    apexCutX > sashBox.x + 1 &&
    apexCutX < sashBox.x + sashBox.w - 1 &&
    contour.topAt(sashArc, apexCutX) >= sashBox.y - 0.5;
  const apexPane = isApexInside
    ? { beaded: !mullionBars.some((bar) => apexCutX >= bar.x && apexCutX <= bar.x + bar.w) }
    : null;
  const openingRegion = isFixed ? null : contour.region(paneArc, inner);
  const openingClipId = `${uid}-open`;
  const hasHandle =
    !isFixed && !isSecondaryLeafOfPair(node, leaf.y, allLeaves) && (node.hasLock ?? hasDefaultLeafHandle(node.sashType));

  return (
    <g onClick={select(node.id)} className="cursor-pointer">
      {reversalRing}
      {!isFixed && sashRing('sash', sashBox)}
      {mullionBars.map((bar) => {
        const region = contour.region(paneArc, bar);
        return region && <path key={bar.id} d={regionPath(region)} fill={aluminumColor} stroke="#27272a" strokeWidth="0.7" />;
      })}
      {subPanes.map((sub) => pane(sub, sub.id))}
      {apexPane && apexCutX !== undefined && (
        <line
          x1={apexCutX}
          y1={contour.topAt(sashArc, apexCutX)}
          x2={apexCutX}
          y2={contour.topAt(paneArc + (apexPane.beaded ? leaf.beadW ?? metrics.bead : 0), apexCutX)}
          stroke="#18181b"
          strokeWidth="0.85"
          pointerEvents="none"
        />
      )}
      {openingRegion && (
        <>
          <CadRegionClip id={openingClipId} region={openingRegion} />
          <CadContourSymbol type={node.sashType} region={openingRegion} clipId={openingClipId} />
        </>
      )}
      {hasHandle && (
        <CadLeafHardware
          node={node}
          geometry={geometry}
          handleY={hardwareGeometryY()}
          scale={metrics.scale}
          hardwareColor={hardwareColor}
          isHydraulic={isHydraulic}
          leverStyle={resolveLeverHandleStyle(sashConfig?.family, doorHeightMm)}
        />
      )}
      {!isFixed && selectedCellId === node.id && <CadRegionOutline region={openingRegion} />}
    </g>
  );
};
