import type { ExerciseVisual, ScratchBlockNode } from '../core/types';

function niceStep(span: number): number {
  if (span <= 8) return 1;
  if (span <= 16) return 2;
  if (span <= 40) return 5;
  if (span <= 80) return 10;
  return 20;
}

function ScratchBlockList({ blocks }: { blocks: ScratchBlockNode[] }) {
  return (
    <div className="space-y-1.5 text-left">
      {blocks.map((block, idx) => {
        if (block.kind === 'repeat') {
          return (
            <div
              key={idx}
              className="rounded-xl border-2 border-amber-500 bg-amber-400/90 p-2 text-slate-950 shadow-xs dark:border-amber-600 dark:bg-amber-600/90 dark:text-white"
            >
              <div className="px-1 pb-1.5 text-sm font-extrabold">{block.text}</div>
              <div className="ml-3 space-y-1.5 border-l-4 border-amber-600/70 pl-2.5 dark:border-amber-300/60">
                {block.children && <ScratchBlockList blocks={block.children} />}
              </div>
            </div>
          );
        }

        const style =
          block.kind === 'hat'
            ? 'rounded-t-2xl rounded-b-lg border-amber-500 bg-amber-400 text-slate-950'
            : block.kind === 'input'
              ? 'rounded-lg border-sky-600 bg-sky-500 text-white'
              : block.kind === 'say'
                ? 'rounded-lg border-violet-600 bg-violet-500 text-white'
                : 'rounded-lg border-indigo-600 bg-indigo-500 text-white';

        return (
          <div
            key={idx}
            className={`border px-3 py-2 text-sm font-bold shadow-xs ${style}`}
          >
            {block.text}
          </div>
        );
      })}
    </div>
  );
}

const BALL_STYLES: Record<
  'red' | 'blue' | 'green' | 'amber' | 'purple',
  { fill: string; stroke: string; swatch: string }
> = {
  red: { fill: '#f43f5e', stroke: '#9f1239', swatch: 'bg-rose-500' },
  blue: { fill: '#3b82f6', stroke: '#1e40af', swatch: 'bg-blue-500' },
  green: { fill: '#10b981', stroke: '#065f46', swatch: 'bg-emerald-500' },
  amber: { fill: '#f59e0b', stroke: '#92400e', swatch: 'bg-amber-500' },
  purple: { fill: '#8b5cf6', stroke: '#5b21b6', swatch: 'bg-violet-500' },
};

export function ExerciseVisualView({ visual }: { visual: ExerciseVisual }) {
  if (visual.kind === 'number-line') {
    const { min, max, subdivisions, markerValue, markerLabel } = visual;
    const width = 620;
    const height = 104;
    const padX = 36;
    const lineY = 58;
    const span = Math.max(1, max - min);
    const totalTicks = span * subdivisions;

    const toX = (val: number) => padX + ((val - min) / span) * (width - padX * 2);
    const markerX = toX(markerValue);

    return (
      <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="mx-auto w-full max-w-2xl select-none"
          role="img"
          aria-label={`Droite graduée de ${min} à ${max} avec le point ${markerLabel}`}
        >
          <line
            x1={padX - 14}
            y1={lineY}
            x2={width - padX + 18}
            y2={lineY}
            stroke="currentColor"
            strokeWidth="2.5"
            className="text-slate-600 dark:text-slate-300"
          />
          <polygon
            points={`${width - padX + 24},${lineY} ${width - padX + 13},${lineY - 5} ${width - padX + 13},${lineY + 5}`}
            className="fill-slate-600 dark:fill-slate-300"
          />

          {Array.from({ length: totalTicks + 1 }).map((_, idx) => {
            const val = min + idx / subdivisions;
            const isMajor = idx % subdivisions === 0;
            const isZero = Math.abs(val) < 1e-6;
            const x = toX(val);
            const tickHalf = isMajor ? 10 : 5;

            return (
              <g key={idx}>
                <line
                  x1={x}
                  y1={lineY - tickHalf}
                  x2={x}
                  y2={lineY + tickHalf}
                  stroke="currentColor"
                  strokeWidth={isZero ? 3 : isMajor ? 2.2 : 1.3}
                  className={
                    isZero
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : isMajor
                        ? 'text-slate-700 dark:text-slate-200'
                        : 'text-slate-400 dark:text-slate-500'
                  }
                />
                {isMajor && (
                  <text
                    x={x}
                    y={lineY + 28}
                    textAnchor="middle"
                    className={`text-[14px] font-bold ${
                      isZero
                        ? 'fill-indigo-600 dark:fill-indigo-400'
                        : 'fill-slate-700 dark:fill-slate-200'
                    }`}
                  >
                    {Math.round(val)}
                  </text>
                )}
              </g>
            );
          })}

          <g>
            <circle
              cx={markerX}
              cy={lineY}
              r="7.5"
              className="fill-orange-500 stroke-white dark:stroke-slate-900"
              strokeWidth="2.5"
            />
            <rect
              x={markerX - 13}
              y={lineY - 38}
              width="26"
              height="22"
              rx="7"
              className="fill-orange-500"
            />
            <text
              x={markerX}
              y={lineY - 22}
              textAnchor="middle"
              className="fill-white text-[13px] font-extrabold"
            >
              {markerLabel}
            </text>
          </g>
        </svg>
      </div>
    );
  }

  if (visual.kind === 'dot-pattern') {
    return (
      <div className="mt-3 grid grid-cols-3 gap-2.5">
        {visual.steps.map((step, sIdx) => {
          const maxX = Math.max(1, ...step.cells.map((c) => c.x));
          const maxY = Math.max(1, ...step.cells.map((c) => c.y));
          const cellSize = 18;
          const gap = 4;
          const pad = 10;
          const w = pad * 2 + (maxX + 1) * cellSize + maxX * gap;
          const h = pad * 2 + (maxY + 1) * cellSize + maxY * gap;

          return (
            <div
              key={sIdx}
              className="flex flex-col items-center justify-between rounded-2xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="mb-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                {step.label}
              </div>
              <svg
                viewBox={`0 0 ${Math.max(70, w)} ${Math.max(54, h)}`}
                className="h-20 w-full"
                role="img"
                aria-label={`${step.label} : ${step.cells.length} carrés`}
              >
                {step.cells.map((cell, cIdx) => {
                  const cx = pad + cell.x * (cellSize + gap);
                  const cy = pad + cell.y * (cellSize + gap);
                  return (
                    <rect
                      key={cIdx}
                      x={cx}
                      y={cy}
                      width={cellSize}
                      height={cellSize}
                      rx="4"
                      className={
                        cell.accent
                          ? 'fill-orange-500 stroke-orange-700 dark:stroke-orange-300'
                          : 'fill-indigo-500 stroke-indigo-700 dark:stroke-indigo-300'
                      }
                      strokeWidth="1.2"
                    />
                  );
                })}
              </svg>
            </div>
          );
        })}
      </div>
    );
  }

  if (visual.kind === 'data-table') {
    return (
      <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <table className="mx-auto w-full max-w-lg border-collapse text-center text-sm sm:text-base">
          {visual.headers && (
            <thead>
              <tr>
                {visual.headers.map((h, i) => (
                  <th
                    key={i}
                    className="border border-slate-200 bg-slate-100 px-3 py-2 font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {visual.rows.map((row, rIdx) => (
              <tr key={rIdx}>
                <th className="border border-slate-200 bg-slate-50 px-3 py-2.5 text-left font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
                  {row.label}
                </th>
                {row.values.map((val, cIdx) => {
                  const highlighted = row.highlightCol === cIdx;
                  return (
                    <td
                      key={cIdx}
                      className={`border border-slate-200 px-3 py-2.5 font-semibold dark:border-slate-700 ${
                        highlighted
                          ? 'bg-orange-100 font-extrabold text-orange-800 dark:bg-orange-950/70 dark:text-orange-300'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {val}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (visual.kind === 'cartesian-plot') {
    const { xMin, xMax, yMin, yMax, xLabel, yLabel, points, connectLines } = visual;
    const width = 460;
    const height = 280;
    const padL = 46;
    const padR = 28;
    const padT = 26;
    const padB = 38;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const xSpan = Math.max(1, xMax - xMin);
    const ySpan = Math.max(1, yMax - yMin);

    const toX = (x: number) => padL + ((x - xMin) / xSpan) * plotW;
    const toY = (y: number) => padT + ((yMax - y) / ySpan) * plotH;

    const xStep = niceStep(xSpan);
    const yStep = niceStep(ySpan);

    const xTicks: number[] = [];
    for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax; x += xStep) {
      xTicks.push(x);
    }
    const yTicks: number[] = [];
    for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax; y += yStep) {
      yTicks.push(y);
    }

    const xAxisY = yMin <= 0 && yMax >= 0 ? toY(0) : toY(yMin);
    const yAxisX = xMin <= 0 && xMax >= 0 ? toX(0) : toX(xMin);

    const sortedPts = [...points].sort((a, b) => a.x - b.x);

    return (
      <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="mx-auto w-full max-w-lg select-none"
          role="img"
          aria-label="Graphique cartésien"
        >
          {/* Grille */}
          {xTicks.map((x) => (
            <line
              key={`gx-${x}`}
              x1={toX(x)}
              y1={padT}
              x2={toX(x)}
              y2={padT + plotH}
              stroke="currentColor"
              strokeWidth="1"
              className="text-slate-200 dark:text-slate-800"
            />
          ))}
          {yTicks.map((y) => (
            <line
              key={`gy-${y}`}
              x1={padL}
              y1={toY(y)}
              x2={padL + plotW}
              y2={toY(y)}
              stroke="currentColor"
              strokeWidth="1"
              className="text-slate-200 dark:text-slate-800"
            />
          ))}

          {/* Axes */}
          <line
            x1={padL}
            y1={xAxisY}
            x2={padL + plotW + 10}
            y2={xAxisY}
            stroke="currentColor"
            strokeWidth="2"
            className="text-slate-600 dark:text-slate-300"
          />
          <line
            x1={yAxisX}
            y1={padT + plotH}
            x2={yAxisX}
            y2={padT - 10}
            stroke="currentColor"
            strokeWidth="2"
            className="text-slate-600 dark:text-slate-300"
          />

          {/* Graduations */}
          {xTicks.map((x) => (
            <text
              key={`lx-${x}`}
              x={toX(x)}
              y={xAxisY + 16}
              textAnchor="middle"
              className="fill-slate-600 text-[11px] font-bold dark:fill-slate-300"
            >
              {x}
            </text>
          ))}
          {yTicks
            .filter((y) => y !== 0 || xMin > 0)
            .map((y) => (
              <text
                key={`ly-${y}`}
                x={yAxisX - 8}
                y={toY(y) + 4}
                textAnchor="end"
                className="fill-slate-600 text-[11px] font-bold dark:fill-slate-300"
              >
                {y}
              </text>
            ))}

          {xLabel && (
            <text
              x={padL + plotW}
              y={height - 6}
              textAnchor="end"
              className="fill-slate-500 text-[11px] font-semibold dark:fill-slate-400"
            >
              {xLabel}
            </text>
          )}
          {yLabel && (
            <text
              x={yAxisX + 8}
              y={padT - 8}
              textAnchor="start"
              className="fill-slate-500 text-[11px] font-semibold dark:fill-slate-400"
            >
              {yLabel}
            </text>
          )}

          {connectLines && sortedPts.length >= 2 && (
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="text-indigo-500"
              points={sortedPts.map((p) => `${toX(p.x)},${toY(p.y)}`).join(' ')}
            />
          )}

          {points.map((pt, idx) => (
            <g key={idx}>
              <circle
                cx={toX(pt.x)}
                cy={toY(pt.y)}
                r="5.5"
                className="fill-orange-500 stroke-white dark:stroke-slate-900"
                strokeWidth="2"
              />
              {pt.label && (
                <text
                  x={toX(pt.x) + 8}
                  y={toY(pt.y) - 8}
                  className="fill-orange-700 text-[12px] font-extrabold dark:fill-orange-300"
                >
                  {pt.label}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
    );
  }

  if (visual.kind === 'bar-chart') {
    const { title, bars } = visual;
    const width = 460;
    const height = 240;
    const padL = 42;
    const padR = 20;
    const padT = 32;
    const padB = 40;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const maxVal = Math.max(4, ...bars.map((b) => b.value));
    const slotW = plotW / Math.max(1, bars.length);
    const barW = Math.min(48, slotW * 0.56);

    return (
      <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        {title && (
          <div className="mb-1 text-center text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </div>
        )}
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="mx-auto w-full max-w-lg select-none"
          role="img"
          aria-label={title ?? 'Diagramme en barres'}
        >
          {[0, 0.5, 1].map((frac, idx) => {
            const y = padT + (1 - frac) * plotH;
            const val = Math.round(maxVal * frac);
            return (
              <g key={idx}>
                <line
                  x1={padL}
                  y1={y}
                  x2={padL + plotW}
                  y2={y}
                  stroke="currentColor"
                  strokeWidth={frac === 0 ? 2 : 1}
                  className={
                    frac === 0
                      ? 'text-slate-600 dark:text-slate-300'
                      : 'text-slate-200 dark:text-slate-800'
                  }
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[11px] font-bold dark:fill-slate-400"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {bars.map((bar, idx) => {
            const barH = (bar.value / maxVal) * plotH;
            const cx = padL + idx * slotW + slotW / 2;
            const x = cx - barW / 2;
            const y = padT + plotH - barH;
            return (
              <g key={idx}>
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={Math.max(2, barH)}
                  rx="6"
                  className="fill-indigo-500 dark:fill-indigo-400"
                />
                <text
                  x={cx}
                  y={y - 6}
                  textAnchor="middle"
                  className="fill-slate-800 text-[12px] font-extrabold dark:fill-slate-100"
                >
                  {bar.value}
                </text>
                <text
                  x={cx}
                  y={padT + plotH + 20}
                  textAnchor="middle"
                  className="fill-slate-700 text-[12px] font-bold dark:fill-slate-300"
                >
                  {bar.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  if (visual.kind === 'urn') {
    const counts = new Map<string, { color: keyof typeof BALL_STYLES; label: string; count: number }>();
    for (const ball of visual.balls) {
      const existing = counts.get(ball.label) ?? { color: ball.color, label: ball.label, count: 0 };
      existing.count += 1;
      counts.set(ball.label, existing);
    }

    const cols = 4;
    return (
      <div className="mt-3 flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 sm:flex-row sm:justify-center sm:gap-6 dark:border-slate-800 dark:bg-slate-900">
        <svg viewBox="0 0 180 140" className="h-32 w-40 shrink-0" role="img" aria-label="Urne de billes">
          <path
            d="M35 16 L145 16 L138 124 Q137 132 128 132 L52 132 Q43 132 42 124 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            className="text-slate-400 dark:text-slate-500"
          />
          {visual.balls.slice(0, 16).map((b, idx) => {
            const row = Math.floor(idx / cols);
            const col = idx % cols;
            const cx = 56 + col * 22 + (row % 2 === 1 ? 6 : 0);
            const cy = 114 - row * 22;
            const st = BALL_STYLES[b.color];
            return (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r="9.5"
                fill={st.fill}
                stroke={st.stroke}
                strokeWidth="1.6"
              />
            );
          })}
        </svg>

        <div className="space-y-1.5 text-left text-sm">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Contenu de l’urne ({visual.balls.length} billes)
          </div>
          {Array.from(counts.values()).map((item) => (
            <div key={item.label} className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
              <span className={`h-3.5 w-3.5 rounded-full ${BALL_STYLES[item.color].swatch}`} />
              <span>
                {item.count} {item.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // kind === 'scratch-blocks'
  if (visual.kind === 'scratch-blocks') {
    return (
      <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/70">
        <div className="mx-auto max-w-md">
          <ScratchBlockList blocks={visual.blocks} />
        </div>
      </div>
    );
  }

  // kind === 'geometry-svg'
  const strokeClass = (c?: string) => {
    switch (c) {
      case 'indigo':
        return 'stroke-indigo-600 dark:stroke-indigo-400';
      case 'emerald':
        return 'stroke-emerald-600 dark:stroke-emerald-400';
      case 'amber':
        return 'stroke-amber-500 dark:stroke-amber-400';
      case 'rose':
        return 'stroke-rose-600 dark:stroke-rose-400';
      default:
        return 'stroke-slate-700 dark:stroke-slate-200';
    }
  };
  const fillClass = (f?: string) => {
    switch (f) {
      case 'indigo-soft':
        return 'fill-indigo-500/15 dark:fill-indigo-400/20';
      case 'emerald-soft':
        return 'fill-emerald-500/15 dark:fill-emerald-400/20';
      case 'amber-soft':
        return 'fill-amber-500/20 dark:fill-amber-400/25';
      case 'rose-soft':
        return 'fill-rose-500/15 dark:fill-rose-400/20';
      case 'slate-soft':
        return 'fill-slate-400/20 dark:fill-slate-500/25';
      default:
        return 'fill-none';
    }
  };
  const textFillClass = (c?: string) => {
    switch (c) {
      case 'indigo':
        return 'fill-indigo-700 dark:fill-indigo-300';
      case 'emerald':
        return 'fill-emerald-700 dark:fill-emerald-300';
      case 'amber':
        return 'fill-amber-700 dark:fill-amber-300';
      case 'rose':
        return 'fill-rose-700 dark:fill-rose-300';
      default:
        return 'fill-slate-800 dark:fill-slate-100';
    }
  };

  return (
    <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/70">
      <svg
        viewBox={`0 0 ${visual.width} ${visual.height}`}
        className="mx-auto w-full max-w-md select-none"
        role="img"
        aria-label={visual.ariaLabel}
      >
        {visual.primitives.map((p, idx) => {
          if (p.kind === 'line') {
            return (
              <line
                key={idx}
                x1={p.x1}
                y1={p.y1}
                x2={p.x2}
                y2={p.y2}
                strokeWidth={p.strokeWidth ?? 2}
                strokeDasharray={p.dashed ? '5 4' : undefined}
                strokeLinecap="round"
                className={strokeClass(p.stroke)}
              />
            );
          }
          if (p.kind === 'polygon') {
            return (
              <polygon
                key={idx}
                points={p.points}
                strokeWidth={p.strokeWidth ?? 2}
                strokeDasharray={p.dashed ? '5 4' : undefined}
                strokeLinejoin="round"
                className={`${strokeClass(p.stroke)} ${fillClass(p.fill)}`}
              />
            );
          }
          if (p.kind === 'circle') {
            return (
              <circle
                key={idx}
                cx={p.cx}
                cy={p.cy}
                r={p.r}
                strokeWidth={p.strokeWidth ?? 2}
                strokeDasharray={p.dashed ? '5 4' : undefined}
                className={`${strokeClass(p.stroke)} ${fillClass(p.fill)}`}
              />
            );
          }
          if (p.kind === 'ellipse') {
            return (
              <ellipse
                key={idx}
                cx={p.cx}
                cy={p.cy}
                rx={p.rx}
                ry={p.ry}
                strokeWidth={p.strokeWidth ?? 2}
                strokeDasharray={p.dashed ? '5 4' : undefined}
                className={`${strokeClass(p.stroke)} ${fillClass(p.fill)}`}
              />
            );
          }
          if (p.kind === 'rect') {
            return (
              <rect
                key={idx}
                x={p.x}
                y={p.y}
                width={p.width}
                height={p.height}
                rx={p.rx}
                strokeWidth={p.strokeWidth ?? 2}
                strokeDasharray={p.dashed ? '5 4' : undefined}
                className={`${strokeClass(p.stroke)} ${fillClass(p.fill)}`}
              />
            );
          }
          if (p.kind === 'arc') {
            return (
              <path
                key={idx}
                d={p.d}
                strokeWidth={p.strokeWidth ?? 2}
                strokeLinecap="round"
                className={`${strokeClass(p.stroke)} ${fillClass(p.fill)}`}
              />
            );
          }
          if (p.kind === 'dot') {
            return (
              <circle
                key={idx}
                cx={p.cx}
                cy={p.cy}
                r={p.r ?? 3.5}
                className={textFillClass(p.color)}
              />
            );
          }
          return (
            <text
              key={idx}
              x={p.x}
              y={p.y}
              textAnchor={p.anchor ?? 'middle'}
              fontSize={p.size ?? 12}
              fontWeight={p.bold ? 700 : 500}
              className={textFillClass(p.color)}
            >
              {p.text}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
