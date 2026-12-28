'use client';

import React from 'react';
import { SceneCellNode } from '../studio-types';
import { ensureRootCellDimensions, isFootGapCell } from '../utils/door-tree-utils';
import { CAD_CONFIG } from './cad-config';
import { computeCadMetrics, resolveReversalMm } from './cad-metrics';
import { resolveBottomOpenPlan } from './cad-cell-config-resolver';
import { hasDefaultLeafHandle, resolveHandleHeightMm } from './cad-leaf-geometry';
import { DoorCadRendererProps } from './cad-types';
import { isArchOpenBottomShape } from './cad-geometry';
import {
  createCadContour,
  insetRect,
  regionPath,
  resolveContourHandleMinY,
  ringCornerLines,
  ringPath,
} from './cad-contour';
import { buildCadLayout, getVerticalSlices, getHorizontalSlices, collectLeafSashMullions } from './cad-tree-traverser';
import { resolveCurvedDoorReversalPx } from './cad-reversal-utils';
import { resolveLeafGeometry } from './cad-leaf-geometry';
import { CadMiteredFrame } from './components/cad-mitered-frame';
import { CadCurvedDoubleDoor, CadCurvedSingleDoor } from './components/cad-curved-door';
import { CadContourLeaf } from './components/cad-contour-leaf';
import { CadContourRing } from './components/cad-contour-parts';
import { CadRectangularLeaf } from './components/cad-rectangular-leaf';
import { CadSashBox } from './components/cad-sash-box';
import { CadDimensionOverlay } from './components/cad-dimension-overlay';
import { CadSplitResizer } from './components/cad-split-resizer';

export { CAD_CONFIG };
export * from './cad-types';
export * from './cad-geometry';
export * from './cad-tree-traverser';

const LEFT_SWING_SASH_TYPES = ['swing_left', 'le-trai-mo-ra', 'le-trai-mo-vao'];
const RIGHT_SWING_SASH_TYPES = ['swing_right', 'le-phai-mo-ra', 'le-phai-mo-vao'];

/**
 * Component chính DoorCadRenderer:
 * Chịu trách nhiệm thiết lập SVG Viewport, tỉ lệ scale, và phối hợp các sub-renderers.
 */
export const DoorCadRenderer: React.FC<DoorCadRendererProps> = ({
  id,
  hideDimensions = false,
  w,
  h,
  aluminumColor,
  hardwareColor,
  frameShape,
  rootCell: rawRootCell,
  selectedCellId,
  selectedMullionId,
  onSelectCell,
  onSelectMullion,
  onSelectCoupling,
  onEditDimension,
  onUpdateDimension,
  onResizeSplit,
  frameConfig,
  sashConfig,
  availableProfiles,
}) => {
  const rootCell = React.useMemo(
    () => ensureRootCellDimensions(rawRootCell, w, h),
    [rawRootCell, w, h]
  );
  // Aspect ratio của bộ cửa thực tế
  const aspect = w / (h || 1);

  // ViewBox thích ứng theo tỉ lệ kích thước cửa:
  // Cửa rộng ngang (aspect >= 1.25) -> mở rộng vbW tới 780px
  // Cửa cao đứng (aspect <= 0.8) -> mở rộng vbH tới 680px
  // Cửa thông thường -> 540 x 500
  // Nếu hideDimensions (dùng cho thumbnail) -> 400 x 400 cân đối
  const vbW = hideDimensions ? 400 : aspect >= 1.25 ? Math.min(780, Math.max(540, Math.round(520 * Math.sqrt(aspect / 1.1)))) : 540;
  const vbH = hideDimensions ? 400 : aspect <= 0.8 ? Math.min(680, Math.max(500, Math.round(500 * Math.sqrt(0.9 / aspect)))) : 500;

  // Dimensions & slices definition
  const vertSlices = getVerticalSlices(rootCell);
  const horizSlices = getHorizontalSlices(rootCell);
  const hasVertSubDims = !hideDimensions && vertSlices.length > 1;
  const hasHorizSubDims = !hideDimensions && horizSlices.length > 1;

  // Đếm số mức cao độ tay nắm khóa khác nhau để dành khoảng lề trái phù hợp (1 tầng hoặc nhiều tầng khi khóa lệch nhau)
  const collectLockHeights = (node: SceneCellNode, acc: Set<number>) => {
    if (!node.children || node.children.length === 0 || node.splitType === 'sash_mullion') {
      if (node.sashType === 'fixed') return;
      const isBottomOrTop =
        node.sashType === 'awning' ||
        node.sashType === 'tilt' ||
        node.sashType === 'mo-hat' ||
        node.sashType === 'mo-lat' ||
        node.sashType === 'tilt_down';
      if (isBottomOrTop) return;

      if ((node.hasLock ?? hasDefaultLeafHandle(node.sashType)) && node.hasLock !== false) {
        acc.add(resolveHandleHeightMm(node, Boolean(sashConfig?.isHydraulic)));
      }
      return;
    }
    node.children.forEach((c) => collectLockHeights(c, acc));
  };

  const lockHeightsSet = new Set<number>();
  if (!hideDimensions) {
    collectLockHeights(rootCell, lockHeightsSet);
  }
  const lockLevelsCount = lockHeightsSet.size;

  // Ghi đè Hở/Kín đáy theo từng ô: không có ghi đè => plan.mode 'global' và isOpenBottom giữ nguyên như cũ
  const isGlobalOpenBottom = Boolean((frameConfig?.isOpenBottom ?? false) || isArchOpenBottomShape(frameShape));
  const bottomOpenPlan = resolveBottomOpenPlan(rootCell, isGlobalOpenBottom);
  const isOpenBottom = bottomOpenPlan.isOpenBottom;
  const isPartialBottomOpen = bottomOpenPlan.mode === 'partial';
  const collectMinHoNen = (node: SceneCellNode): number => {
    if (!node.children || node.children.length === 0 || node.splitType === 'sash_mullion') {
      if (node.sashType === 'fixed') return 0;
      return node.hoNenMm ?? sashConfig?.hoNenMm ?? 8;
    }
    return Math.min(0, ...node.children.map(collectMinHoNen));
  };
  const minHoNenMm = isOpenBottom || isPartialBottomOpen ? Math.min(0, collectMinHoNen(rootCell)) : 0;
  const bottomOverhangMm = minHoNenMm < 0 ? Math.min(Math.round(h * 0.5), Math.abs(minHoNenMm)) : 0;

  // Kích thước lề dành cho thước đo 2 bên và trên dưới
  const leftRulerW = lockLevelsCount > 1 ? 56 : lockLevelsCount === 1 ? 38 : 0;
  const rightRulerW = hasHorizSubDims ? 55 : 36;
  const bottomRulerH = hasVertSubDims ? 55 : 36;
  const topRulerH = 12;

  // Vùng vẽ tối đa dành cho khung cửa (chừa lề đối xứng và cân đối cho các tầng thước đo)
  const availW = hideDimensions ? vbW - 16 : vbW - (leftRulerW + rightRulerW + 28);
  const availH = hideDimensions ? vbH - 16 : vbH - (topRulerH + bottomRulerH + 20);
  const scale = Math.min(availW / w, availH / (h + bottomOverhangMm));

  const fw = Math.round(w * scale);
  const fh = Math.round(h * scale);
  const bottomOverhangPx = Math.round(bottomOverhangMm * scale);

  // Căn giữa cửa cân đối hoàn hảo trong viewBox theo kích thước bao của cửa và các thước
  const totalContentW = leftRulerW + fw + rightRulerW;
  const ox = hideDimensions ? Math.round((vbW - fw) / 2) : Math.round((vbW - totalContentW) / 2) + leftRulerW;

  const totalContentH = topRulerH + fh + bottomOverhangPx + bottomRulerH;
  const oy = hideDimensions
    ? Math.round((vbH - (fh + bottomOverhangPx)) / 2)
    : Math.round((vbH - totalContentH) / 2) + topRulerH;

  // Số đo thực (px = mm × scale): độ dày từng cạnh khung bao / cánh, nẹp, đố, đảo khung, độ ngậm cánh lùa
  const metrics = React.useMemo(
    () =>
      computeCadMetrics({
        scale,
        doorHeightMm: h,
        frameShape,
        isThumbnail: hideDimensions,
        frameConfig,
        sashConfig,
        availableProfiles,
      }),
    [scale, h, frameShape, hideDimensions, frameConfig, sashConfig, availableProfiles]
  );
  // Khung vòm / bo góc vẽ theo 1 độ dày đồng nhất (lấy theo cạnh trên); khung chữ nhật dùng độ dày từng cạnh
  const frameD = metrics.frame.top;
  const mullionT = Math.max(metrics.vertMullion, metrics.horizMullion);

  const clipId = `door-inner-clip-${id || 'root'}`;

  // Xây dựng sơ đồ khung, đố và ô lá từ cây scene
  const isDoorOpenBottom = isGlobalOpenBottom;
  const isDoorHydraulic = Boolean(sashConfig?.isHydraulic);
  const {
    frames,
    mullions,
    couplingSeams,
    leaves,
    reversals,
    bottomSills,
    isLeftBottomOpen,
    isRightBottomOpen,
    bottomBarSegments,
  } = React.useMemo(
    () =>
      buildCadLayout(rootCell, ox, oy, fw, fh, frameD, mullionT, {
        frameEdges: metrics.frame,
        isOpenBottom: isDoorOpenBottom,
        isHydraulic: isDoorHydraulic,
        vertMullionT: metrics.vertMullion,
        horizMullionT: metrics.horizMullion,
        frameConfig,
        sashConfig,
        slidingOverlapPx: metrics.slidingOverlap,
        availableProfiles,
        scale,
        resolveReversalPx: (profileId) => resolveReversalMm(availableProfiles, frameConfig, profileId) * scale,
      }),
    [
      fw,
      fh,
      ox,
      oy,
      frameD,
      mullionT,
      metrics,
      rootCell,
      frameConfig,
      sashConfig,
      availableProfiles,
      isDoorOpenBottom,
      isDoorHydraulic,
      scale,
    ]
  );

  // Thu thập toàn bộ đố cánh (kể cả phân chia đệ quy) và hợp nhất vào danh sách đố tương tác
  const sashMullions = React.useMemo(
    () => collectLeafSashMullions(leaves, metrics, sashConfig),
    [leaves, metrics, sashConfig]
  );
  const allMullions = React.useMemo(() => [...mullions, ...sashMullions], [mullions, sashMullions]);

  // Viền cong/vòm của cả cửa (tính theo mm, quy sang px) và cặp viền trong/ngoài khung bao
  const archRadiusMm = frameConfig?.archConfig?.radiusMm;
  const contour =
    frameShape && frameShape !== 'rect'
      ? createCadContour(frameShape, { x: ox, y: oy, w: fw, h: fh }, { w, h }, archRadiusMm)
      : null;
  const frameBottomD = isOpenBottom ? 0 : metrics.frame.bottom;
  const outerRegion = contour?.region(0, contour.box) ?? null;
  const innerRegion = contour?.region(frameD, insetRect(contour.box, frameD, frameD, frameD, frameBottomD)) ?? null;
  const curvedPaths =
    outerRegion && innerRegion
      ? { outerPath: regionPath(outerRegion), innerPath: regionPath(innerRegion), outerRegion, innerRegion }
      : null;
  // Cánh có đố trong / lưới nan cần dựng theo từng ô, không dùng bản vẽ cánh cong liền khối
  const hasLeafDetails = leaves.some(
    ({ node }) =>
      node.splitType === 'sash_mullion' || (node.sashMullions?.count ?? 0) > 1 || Boolean(node.grilleConfig?.enabled)
  );

  const isCurvedDouble = Boolean(
    curvedPaths &&
    !hasLeafDetails &&
    mullions.length === 0 &&
    (
      (leaves.length === 1 && leaves[0].node.sashType === 'swing_double') ||
      (leaves.length === 2 &&
        LEFT_SWING_SASH_TYPES.includes(leaves[0].node.sashType || '') &&
        RIGHT_SWING_SASH_TYPES.includes(leaves[1].node.sashType || ''))
    )
  );

  const isCurvedSingle = Boolean(
    curvedPaths &&
    !hasLeafDetails &&
    mullions.length === 0 &&
    leaves.length === 1 &&
    leaves[0].node.sashType !== 'swing_double'
  );

  const curvedReversalD = React.useMemo(() => {
    if (!isCurvedDouble && !isCurvedSingle) return 0;
    const nodes = isCurvedDouble
      ? leaves[0]?.node.sashType === 'swing_double'
        ? [leaves[0].node]
        : [leaves[0]?.node, leaves[1]?.node].filter((n): n is SceneCellNode => Boolean(n))
      : [leaves[0]?.node].filter((n): n is SceneCellNode => Boolean(n));
    return resolveCurvedDoorReversalPx({
      nodes,
      unitNode: rootCell,
      frameConfig,
      resolveReversalPx: (profileId) => resolveReversalMm(availableProfiles, frameConfig, profileId) * scale,
    });
  }, [isCurvedDouble, isCurvedSingle, leaves, rootCell, frameConfig, availableProfiles, scale]);

  // Ô bị cung cắt (cửa vòm có chia ô / cánh): vẽ theo viền, ô còn lại giữ đường dựng chữ nhật
  const contourLeaves = new Map<string, number>();
  let drawLeaves = leaves;
  if (contour && !isCurvedDouble && !isCurvedSingle) {
    drawLeaves = leaves.map((leaf) => {
      const cx = leaf.x + leaf.w / 2;
      const cy = leaf.y + leaf.h / 2;
      const cluster = reversals?.find((r) => cx > r.x && cx < r.x + r.w && cy > r.y && cy < r.y + r.h);
      const arcInset = frameD + (leaf.reversalConsumedByCluster ? (cluster?.thickness ?? 0) : 0);
      if (!contour.isCut(arcInset, leaf)) return leaf;
      contourLeaves.set(leaf.node.id, arcInset);
      const geometry = resolveLeafGeometry(leaf, leaves, metrics, sashConfig);
      return { ...leaf, handleMinY: resolveContourHandleMinY(leaf.node, geometry, contour, arcInset) };
    });
  }

  // Đố trong cánh cong cắt theo viền lòng cánh chứa nó
  const drawMullions = contourLeaves.size
    ? allMullions.flatMap((mullion) => {
        const owner =
          mullions.includes(mullion) || !contour
            ? undefined
            : drawLeaves.find(
                (leaf) =>
                  contourLeaves.has(leaf.node.id) &&
                  mullion.x >= leaf.x - 2 &&
                  mullion.x + mullion.w <= leaf.x + leaf.w + 2 &&
                  mullion.y >= leaf.y - 2 &&
                  mullion.y + mullion.h <= leaf.y + leaf.h + 2
              );
        if (!owner || !contour) return [mullion];
        const geometry = resolveLeafGeometry(owner, drawLeaves, metrics, sashConfig);
        const inset = (contourLeaves.get(owner.node.id) ?? frameD) + geometry.reversalD + geometry.thickness.top;
        const region = contour.region(inset, mullion);
        return region ? [{ ...mullion, shapePath: regionPath(region) }] : [];
      })
    : allMullions;

  // Các đường chia khung bao vòm (Cắt vòm tại đỉnh & Tách rời chân thẳng)
  const xMidFrame = Math.round(ox + fw / 2);
  const showApexCutLine = Boolean(
    curvedPaths &&
    (frameConfig?.archConfig?.isCutAtApex ||
      frameShape === 'arch_pointed' ||
      frameShape === 'arch_pointed_leg')
  );
  const yApexOuter = contour && showApexCutLine ? contour.topAt(0, xMidFrame) : oy;
  const yApexInner = contour && showApexCutLine ? contour.topAt(frameD, xMidFrame) : oy + frameD;

  const showSeparateLegSeams = Boolean(
    curvedPaths &&
    frameConfig?.archConfig?.legJoinMode === 'separate' &&
    contour &&
    contour.legPx > 4
  );
  const ySpringLine = contour ? Math.round(oy + fh - contour.legPx) : oy + fh;

  return (
    <svg
      id={id}
      viewBox={`0 0 ${vbW} ${vbH}`}
      className="w-full h-full max-w-full max-h-full select-none"
      shapeRendering="geometricPrecision"
      textRendering="geometricPrecision"
      onClick={() => onSelectCell(null)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <defs>
        <pattern id="screen-mesh" width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M 0 2 L 4 2 M 2 0 L 2 4" stroke="#94a3b8" strokeWidth="0.5" />
        </pattern>
        <pattern id="louver-pattern" width="10" height="8" patternUnits="userSpaceOnUse">
          <line x1="0" y1="4" x2="10" y2="4" stroke="#64748b" strokeWidth="1.2" />
        </pattern>
        {curvedPaths && (
          <clipPath id={clipId}>
            <path d={curvedPaths.innerPath} />
          </clipPath>
        )}
      </defs>

      {/* 1. Outer Frame: Uốn cong theo kiểu khung (Vòm, Bo góc) HOẶC Ghép mòi 45° chữ nhật */}
      {curvedPaths ? (
        <g key="curved-outer-frame">
          <path
            d={ringPath(curvedPaths.outerRegion, curvedPaths.innerRegion)}
            fill={aluminumColor}
            fillRule="evenodd"
            stroke="none"
          />
          <path
            d={curvedPaths.outerPath}
            fill="none"
            stroke="#27272a"
            strokeWidth="0.8"
          />
          <path
            d={curvedPaths.innerPath}
            fill="none"
            stroke="#27272a"
            strokeWidth="0.8"
          />
          {/* Đường cắt chia đôi đỉnh khung bao vòm khi tích "Cắt vòm tại đỉnh" hoặc Vòm nhọn 2 cung */}
          {showApexCutLine && (
            <line
              x1={xMidFrame}
              y1={yApexOuter}
              x2={xMidFrame}
              y2={yApexInner}
              stroke="#18181b"
              strokeWidth="0.95"
            />
          )}
          {/* Đường ghép nối chân thẳng khi chọn Phương án A (Tách rời chân thẳng) */}
          {showSeparateLegSeams && (
            <g stroke="#18181b" strokeWidth="0.85">
              <line x1={ox} y1={ySpringLine} x2={ox + frameD} y2={ySpringLine} />
              <line x1={ox + fw - frameD} y1={ySpringLine} x2={ox + fw} y2={ySpringLine} />
            </g>
          )}
          {/* Đường cắt mòi 45° tại góc đáy vuông của khung bao vòm (tròn, elip, bo góc đáy không có) */}
          {!isOpenBottom && contour && (
            <g stroke="#18181b" strokeWidth="0.75">
              {ringCornerLines(curvedPaths.outerRegion, curvedPaths.innerRegion, contour.box, '45', 'bottom').map(
                ([[x1, y1], [x2, y2]]) => (
                  <line key={x1} x1={x1} y1={y1} x2={x2} y2={y2} />
                )
              )}
            </g>
          )}
        </g>
      ) : (
        <>
          {frames.map((fb) => {
            const fbConfig = fb.cornerJoint && frameConfig
              ? { ...frameConfig, cornerJoint: fb.cornerJoint }
              : frameConfig;
            const fbPartialBottom =
              fb.isPartialBottomOpen && fb.bottomBarSegments
                ? {
                    isLeftBottomOpen: Boolean(fb.isLeftBottomOpen),
                    isRightBottomOpen: Boolean(fb.isRightBottomOpen),
                    bottomBarSegments: fb.bottomBarSegments,
                  }
                : isPartialBottomOpen && bottomBarSegments && frames.length === 1
                ? {
                    isLeftBottomOpen: Boolean(isLeftBottomOpen),
                    isRightBottomOpen: Boolean(isRightBottomOpen),
                    bottomBarSegments,
                  }
                : undefined;
            return (
              <CadMiteredFrame
                key={fb.id}
                fx={fb.x}
                fy={fb.y}
                fwBox={fb.w}
                fhBox={fb.h}
                aluminumColor={aluminumColor}
                frameEdges={fb.frameEdges ?? metrics.frame}
                frameShape={frameShape}
                framesCount={frames.length}
                frameConfig={fbConfig}
                isHydraulic={isDoorHydraulic}
                isOpenBottomOverride={
                  fb.isOpenBottom !== undefined
                    ? fb.isOpenBottom
                    : bottomOpenPlan.mode === 'global'
                    ? undefined
                    : isOpenBottom
                }
                partialBottom={fbPartialBottom}
              />
            );
          })}
          {/* Thanh đáy ô fix chạm sàn cho cửa thủy lực */}
          {bottomSills?.map((sill, idx) => (
            <rect
              key={`bottom-sill-${idx}`}
              x={sill.x}
              y={sill.y}
              width={sill.w}
              height={sill.h}
              fill={aluminumColor}
              stroke="#27272a"
              strokeWidth="0.8"
            />
          ))}
        </>
      )}

      {/* Vùng lòng cửa: Đố chia ô, Khung cánh, Kính, Nẹp, Tay nắm — Tự động cắt theo lòng vòm cong */}
      <g clipPath={curvedPaths ? `url(#${clipId})` : undefined}>
        {/* 2. Leaf Cells: Glass + Sash + Opening Symbols */}
        {isCurvedDouble ? (
          <CadCurvedDoubleDoor
            id={id}
            frameShape={frameShape}
            contour={contour!}
            ox={ox}
            oy={oy}
            fw={fw}
            fh={fh}
            h={h}
            frameD={frameD}
            frameBottomD={metrics.frame.bottom}
            sashD={metrics.sash.left}
            beadW={metrics.bead}
            mullionT={mullionT}
            aluminumColor={aluminumColor}
            hardwareColor={hardwareColor}
            isOpenBottom={isOpenBottom}
            selectedCellId={selectedCellId}
            onSelectCell={onSelectCell}
            onEditDimension={onEditDimension}
            leftNode={leaves[0].node}
            rightNode={leaves[1]?.node}
            sashConfig={sashConfig}
            isCutAtApex={Boolean(frameConfig?.archConfig?.isCutAtApex)}
            reversalD={curvedReversalD}
          />
        ) : isCurvedSingle ? (
          <CadCurvedSingleDoor
            id={id}
            frameShape={frameShape}
            contour={contour!}
            ox={ox}
            oy={oy}
            fw={fw}
            fh={fh}
            h={h}
            frameD={frameD}
            frameBottomD={metrics.frame.bottom}
            sashD={metrics.sash.left}
            beadW={metrics.bead}
            mullionT={mullionT}
            aluminumColor={aluminumColor}
            hardwareColor={hardwareColor}
            isOpenBottom={isOpenBottom}
            selectedCellId={selectedCellId}
            onSelectCell={onSelectCell}
            onEditDimension={onEditDimension}
            node={leaves[0].node}
            sashConfig={sashConfig}
            isCutAtApex={Boolean(frameConfig?.archConfig?.isCutAtApex)}
            reversalD={curvedReversalD}
          />
        ) : (
          <>
            {reversals?.map((rev) =>
              contour?.isCut(frameD, rev) ? (
                <CadContourRing
                  key={rev.id}
                  contour={contour}
                  d={frameD}
                  box={rev}
                  bars={{
                    left: rev.thickness,
                    top: rev.thickness,
                    right: rev.thickness,
                    bottom: rev.isOpenBottom ? 0 : rev.thickness,
                  }}
                  fill={aluminumColor}
                />
              ) : (
                <CadSashBox
                  key={rev.id}
                  sx={rev.x}
                  sy={rev.y}
                  sw={rev.w}
                  sh={rev.h}
                  aluminumColor={aluminumColor}
                  joint="45"
                  effectiveSashD={rev.thickness}
                  isOpenBottom={rev.isOpenBottom}
                />
              )
            )}
            {[...drawLeaves]
              .sort((a, b) => (a.node.sashZIndex ?? 0) - (b.node.sashZIndex ?? 0))
              .map((leaf) => {
                const arcInset = contourLeaves.get(leaf.node.id);
                if (contour && arcInset !== undefined && !isFootGapCell(leaf.node)) {
                  return (
                    <CadContourLeaf
                      key={leaf.node.id}
                      leaf={leaf}
                      allLeaves={drawLeaves}
                      geometry={resolveLeafGeometry(leaf, drawLeaves, metrics, sashConfig)}
                      metrics={metrics}
                      contour={contour}
                      arcInset={arcInset}
                      apexCutX={showApexCutLine ? xMidFrame : undefined}
                      selectedCellId={selectedCellId}
                      doorHeightMm={h}
                      originY={oy}
                      frameHeightPx={fh}
                      aluminumColor={aluminumColor}
                      hardwareColor={hardwareColor}
                      sashConfig={sashConfig}
                      onSelectCell={onSelectCell}
                    />
                  );
                }
                return (
                  <CadRectangularLeaf
                    key={leaf.node.id}
                    leaf={leaf}
                    allLeaves={drawLeaves}
                    isSelected={selectedCellId === leaf.node.id}
                    selectedCellId={selectedCellId}
                    metrics={metrics}
                    h={h}
                    oy={oy}
                    fh={fh}
                    aluminumColor={aluminumColor}
                    hardwareColor={hardwareColor}
                    isOpenBottom={isOpenBottom}
                    sashConfig={sashConfig}
                    onSelectCell={onSelectCell}
                  />
                );
              })}
          </>
        )}

        {/* 3. Split Resizer Layer: Đố T, Vách ghép Tách khung và Tay nắm khóa (Nằm trên cùng để nhận chuột 100%) */}
        <CadSplitResizer
          mullions={drawMullions}
          couplingSeams={couplingSeams}
          leaves={drawLeaves}
          metrics={metrics}
          h={h}
          oy={oy}
          fh={fh}
          sashConfig={sashConfig}
          selectedMullionId={selectedMullionId}
          aluminumColor={aluminumColor}
          onSelectCell={onSelectCell}
          onSelectMullion={onSelectMullion}
          onSelectCoupling={onSelectCoupling}
          onResizeSplit={onResizeSplit}
          onUpdateDimension={onUpdateDimension}
        />
      </g>

      {/* Đường nẹp chỉ thanh mảnh chạy theo viền trong của khung vòm */}
      {curvedPaths && (
        <path
          d={curvedPaths.innerPath}
          fill="none"
          stroke="#27272a"
          strokeWidth="0.6"
        />
      )}

      {/* Dimensions & Sub-dimensions */}
      {!hideDimensions && (
        <CadDimensionOverlay
          w={w}
          h={h}
          ox={ox}
          oy={oy}
          fw={fw}
          fh={fh}
          metrics={metrics}
          rootCell={rootCell}
          vertSlices={vertSlices}
          horizSlices={horizSlices}
          leaves={leaves}
          mullions={allMullions}
          sashConfig={sashConfig}
          selectedCellId={selectedCellId}
          onEditDimension={onEditDimension}
        />
      )}
    </svg>
  );
};
