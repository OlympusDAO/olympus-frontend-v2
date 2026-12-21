import type { BondChartModel } from "@/lib/bonds/chart-model";
import { fmt } from "@/lib/bonds/format";

const SAND = "var(--brand-sand-1000)";

/**
 * Cumulative OHM sold against a straight line from zero to full capacity at
 * close. Behind the line means the price keeps easing down. When the chart
 * stops short of close, the scale stops at the even pace for its last moment.
 */
export function BondPaceStrip({
  model,
  capacityOhm,
  paceEndOhm,
  x,
  padLeft,
  endX,
  nowX,
  width,
  compact,
  hoverX,
  gradientId,
}: {
  model: BondChartModel;
  capacityOhm: number;
  /** Even-pace OHM at the chart's right edge: full capacity when it reaches close. */
  paceEndOhm: number;
  x(t: number): number;
  padLeft: number;
  endX: number;
  nowX: number;
  width: number;
  compact: boolean;
  hoverX?: number;
  gradientId: string;
}) {
  const height = compact ? 100 : 116;
  const top = 26;
  const bottom = 22;
  const plotH = height - top - bottom;
  const cap = Math.max(capacityOhm, model.soldNow, 1);
  const windowed = paceEndOhm < capacityOhm;
  const scaleTop = windowed ? Math.min(cap, Math.max(paceEndOhm, model.soldNow * 1.1, 1e-9)) : cap;
  const y = (v: number) => top + (1 - v / scaleTop) * plotH;

  // With no known sales history the model gives only the total now, so there's no line to draw.
  const first = model.sold[0];
  let line = "";
  let area = "";
  if (first && model.sold.length > 1) {
    line = `M${x(first.t)} ${y(0)}`;
    for (const s of model.sold.slice(1)) line += `H${x(s.t)}V${y(s.cumOhm)}`;
    line += `H${nowX}`;
    area = `${line}V${y(0)}H${x(first.t)}Z`;
  }
  const pace = `M${padLeft} ${y(0)}L${endX} ${y(paceEndOhm)}`;

  const gap = model.evenPaceNow - model.soldNow;
  const soldY = y(model.soldNow);
  const paceY = y(model.evenPaceNow);
  const bx = nowX + 10;
  const bracket = `M${bx - 3} ${paceY}H${bx + 3}M${bx} ${paceY}V${soldY}M${bx - 3} ${soldY}H${bx + 3}`;
  const color = gap > 0 ? "var(--orange)" : "var(--green)";
  const label = compact
    ? `${fmt(model.soldNow, 0)} sold · ${fmt(Math.abs(gap), 0)} ${gap > 0 ? "behind" : "ahead"}`
    : `${fmt(model.soldNow, 0)} OHM sold · ${fmt(Math.abs(gap), 0)} ${gap > 0 ? "behind" : "ahead of"} an even pace`;
  const labelW = label.length * 6.2;
  const flip = bx + 8 + labelW > width - 4;

  return (
    <svg
      width={width}
      height={height}
      role="img"
      aria-label={`${fmt(model.soldNow, 0)} of ${fmt(cap, 0)} OHM sold; an even pace would be ${fmt(model.evenPaceNow, 0)} by now.`}
      className="block select-none"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={SAND} stopOpacity="0.38" />
          <stop offset="100%" stopColor={SAND} stopOpacity="0.03" />
        </linearGradient>
      </defs>
      <text
        x={padLeft}
        y="14"
        className="fill-[var(--text-secondary)] text-[10px] font-semibold uppercase tracking-[0.08em]"
      >
        OHM sold vs. an even pace
      </text>
      <text x={endX} y="14" textAnchor="end" className="fill-[var(--text-secondary)] text-[11px]">
        {windowed
          ? `${fmt(scaleTop, scaleTop < 10 ? 1 : 0)} of ${fmt(cap, 0)} OHM`
          : `${fmt(cap, 0)} capacity`}
      </text>
      <line
        x1={padLeft}
        x2={endX}
        y1={y(scaleTop)}
        y2={y(scaleTop)}
        stroke="var(--border-a10)"
        strokeDasharray="2 4"
      />
      <line x1={padLeft} x2={endX} y1={y(0)} y2={y(0)} stroke="var(--border-a10)" />
      <path
        d={pace}
        fill="none"
        stroke="var(--text-secondary)"
        strokeOpacity="0.7"
        strokeDasharray="4 5"
      />
      <path d={area} fill={`url(#${gradientId})`} />
      <path d={line} fill="none" stroke={SAND} strokeWidth="2" />
      <path d={bracket} fill="none" stroke={color} strokeWidth="2" />
      <circle
        cx={nowX}
        cy={soldY}
        r="4.5"
        fill={SAND}
        stroke="var(--surface-bg-l1)"
        strokeWidth="2"
      />
      <circle
        cx={nowX}
        cy={paceY}
        r="3.5"
        fill="none"
        stroke="var(--text-primary)"
        strokeOpacity="0.7"
        strokeWidth="1.5"
      />
      <text
        x={flip ? nowX - 10 : bx + 8}
        y={(soldY + paceY) / 2 + 4}
        textAnchor={flip ? "end" : "start"}
        className="text-[11px] font-semibold"
        fill={color}
        // A halo in the card's color, so the pace line doesn't run through the words
        stroke="var(--surface-bg-l1)"
        strokeWidth="4"
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        {label}
      </text>
      {hoverX !== undefined && (
        <line
          x1={hoverX}
          x2={hoverX}
          y1={20}
          y2={y(0)}
          stroke="var(--text-primary)"
          strokeOpacity="0.5"
        />
      )}
    </svg>
  );
}
