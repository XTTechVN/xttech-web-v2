import React from 'react';
import { GlassGrilleConfig } from '../../studio-types';
import { GrilleMotifSvg, resolveMotifDef } from '../../panels/grille-motif-svgs';
import { resolveGrilleGeometry } from '../grille-geometry';

/** Render lưới nan / viền / nan góc / hoa văn đúc trên mặt kính */
export const renderCadGrille = (
  gx: number,
  gy: number,
  gw: number,
  gh: number,
  grilleConfig?: GlassGrilleConfig | null
) => {
  const geo = resolveGrilleGeometry(gx, gy, gw, gh, grilleConfig);
  if (!geo) return null;
  const { hasGrid, hasBorder, hasCorner, barColor, bw, bOffset, cDist, vBars, hBars, motifs } = geo;

  const maskId = `grille-leaf-mask-${Math.round(gx)}-${Math.round(gy)}`;

  return (
    <g id="glass-grille">
      {motifs.length > 0 && (
        <defs>
          <mask id={maskId}>
            <rect x={gx - 10} y={gy - 10} width={gw + 20} height={gh + 20} fill="white" />
            {motifs.map((m) => {
              const { cx: mx, cy: my, w: mw, h: mh } = m;
              const kind = resolveMotifDef(m.motifType).def.id;

              let maskShape: React.ReactNode;
              if (kind === 'rhombus') {
                const pTop = `${mx},${my - mh / 2 + 1}`;
                const pRight = `${mx + mw / 2 - 1},${my}`;
                const pBottom = `${mx},${my + mh / 2 - 1}`;
                const pLeft = `${mx - mw / 2 + 1},${my}`;
                maskShape = (
                  <polygon
                    key={`leaf-mask-rhombus-${m.id}`}
                    points={`${pTop} ${pRight} ${pBottom} ${pLeft}`}
                    fill="black"
                  />
                );
              } else if (kind === 'lotus') {
                const pTop = `${mx},${my - mh / 2 + 2}`;
                const pRight = `${mx + mw / 2 - 2},${my}`;
                const pBottom = `${mx},${my + mh / 2 - 2}`;
                const pLeft = `${mx - mw / 2 + 2},${my}`;
                maskShape = (
                  <polygon
                    key={`leaf-mask-lotus-${m.id}`}
                    points={`${pTop} ${pRight} ${pBottom} ${pLeft}`}
                    fill="black"
                  />
                );
              } else {
                maskShape = (
                  <rect
                    key={`leaf-mask-rect-${m.id}`}
                    x={mx - mw / 2 + 1.5}
                    y={my - mh / 2 + 1.5}
                    width={mw - 3}
                    height={mh - 3}
                    rx="3"
                    fill="black"
                  />
                );
              }

              return (
                <g key={`leaf-mask-g-${m.id}`} transform={`rotate(${m.rotation}, ${mx}, ${my})`}>
                  {maskShape}
                </g>
              );
            })}
          </mask>
        </defs>
      )}

      {/* 1. Nan chia lưới */}
      {hasGrid && (
        <g mask={motifs.length > 0 ? `url(#${maskId})` : undefined}>
          {vBars.map((x, i) => (
            <line key={`v-${i}`} x1={x} y1={gy} x2={x} y2={gy + gh} stroke={barColor} strokeWidth={bw} />
          ))}
          {hBars.map((y, i) => (
            <line key={`h-${i}`} x1={gx} y1={y} x2={gx + gw} y2={y} stroke={barColor} strokeWidth={bw} />
          ))}
        </g>
      )}
      {/* 2. Nan viền chu vi */}
      {hasBorder && (
        <rect
          x={gx + bOffset}
          y={gy + bOffset}
          width={Math.max(0, gw - bOffset * 2)}
          height={Math.max(0, gh - bOffset * 2)}
          fill="none"
          stroke={barColor}
          strokeWidth={bw}
        />
      )}
      {/* 3. Nan góc */}
      {hasCorner && (
        <g stroke={barColor} strokeWidth={bw} fill="none">
          <path d={`M ${gx + bOffset} ${gy + cDist} L ${gx + cDist} ${gy + cDist} L ${gx + cDist} ${gy + bOffset}`} />
          <path d={`M ${gx + gw - bOffset} ${gy + cDist} L ${gx + gw - cDist} ${gy + cDist} L ${gx + gw - cDist} ${gy + bOffset}`} />
          <path d={`M ${gx + bOffset} ${gy + gh - cDist} L ${gx + cDist} ${gy + gh - cDist} L ${gx + cDist} ${gy + gh - bOffset}`} />
          <path d={`M ${gx + gw - bOffset} ${gy + gh - cDist} L ${gx + gw - cDist} ${gy + gh - cDist} L ${gx + gw - cDist} ${gy + gh - bOffset}`} />
        </g>
      )}
      {/* 4. Hoa văn đúc tại giao điểm nan */}
      {motifs.map((m) => (
        <g key={m.id} transform={`translate(${m.cx - m.w / 2}, ${m.cy - m.h / 2}) rotate(${m.rotation}, ${m.w / 2}, ${m.h / 2})`}>
          <GrilleMotifSvg
            motifType={m.motifType}
            color={barColor}
            width={m.w}
            height={m.h}
          />
        </g>
      ))}
    </g>
  );
};
