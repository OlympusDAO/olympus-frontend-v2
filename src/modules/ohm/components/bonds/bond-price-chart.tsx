import { useId, useMemo, useState } from "react";
import { priceAfterPurchase } from "@/lib/bonds/bond-math";
import {
  type BondChartHover,
  type BondChartInput,
  type ChartPoint,
  buildBondChartModel,
} from "@/lib/bonds/chart-model";
import { fmt, fmtDuration, fmtPct } from "@/lib/bonds/format";
import { formatUtc } from "@/lib/bonds/bond-math";
import { chartViewEnd, timeTicks } from "@/lib/bonds/chart-axis";
import { useElementWidth } from "@/lib/hooks/useElementWidth";
import { cn } from "@/lib/utils";
import { BondPaceStrip } from "./bond-pace-strip";

const SAND = "var(--brand-sand-1000)";
const SPOT = "var(--blue)";

/** A round tick step (1, 2, 2.5 or 5 × 10^n) giving about `count` ticks across `span`. */
function niceStep(span: number, count: number) {
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  return nice * mag;
}

const hhmm = (sec: number) => {
  const d = new Date(sec * 1000);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
};

const discountColor = (d: number) => (d >= 0 ? "var(--green)" : "var(--orange)");

type TipRow = { k: string; v: string; color?: string; strong?: boolean };

/**
 * The bond market at a glance: the bond price so far (glowing, with a jump at
 * every purchase), OHM spot from PRICE, the discount or premium between them,
 * where the price heads if nobody buys, and sales against an even pace.
 */
export function BondPriceChart({
  input,
  quoteSymbol,
  previewPayoutOhm,
}: {
  input: BondChartInput;
  quoteSymbol: string;
  /** OHM the person is about to buy; draws how far it would lift the price. */
  previewPayoutOhm?: number;
}) {
  const uid = useId().replace(/:/g, "");
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const [hoverX, setHoverX] = useState<number>();
  const model = useMemo(() => buildBondChartModel(input), [input]);

  const compact = width < 560;
  const PL = compact ? 40 : 52;
  const PR = compact ? 12 : 20;
  const PT = compact ? 44 : 56;
  const PB = 30;
  const plotH = compact ? 190 : 270;
  const plotW = width - PL - PR;
  const height = PT + plotH + PB;
  const { openSec, closeSec, nowSec, floor, bondNow, spotNow } = input;
  // Long markets show open to a little past now; short ones open to close.
  const viewEnd = chartViewEnd({ openSec, closeSec, nowSec, floorHitSec: model.floorHitSec });
  const showsClose = viewEnd >= closeSec;
  const span = Math.max(1, viewEnd - openSec);
  const [yMin, yMax] = model.yDomain;

  const x = (t: number) => PL + ((t - openSec) / span) * plotW;
  const y = (p: number) => PT + ((yMax - p) / (yMax - yMin)) * plotH;
  const tAt = (px: number) => openSec + ((px - PL) / plotW) * span;
  const path = (pts: ChartPoint[]) =>
    pts.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)} ${y(p.p).toFixed(1)}`).join("");

  const nowX = x(nowSec);
  const endX = PL + plotW;
  const baseY = PT + plotH;
  const disc = spotNow !== undefined && spotNow > 0 ? 1 - bondNow / spotNow : undefined;

  // ── Axes ─────────────────────────────────────────────
  const yStep = niceStep(yMax - yMin, 4);
  const yTicks: number[] = [];
  for (let v = Math.ceil(yMin / yStep) * yStep; v <= yMax; v += yStep) yTicks.push(v);
  // Label widths at 11px: about 6.2px a character.
  const nowLabel = `Now ${hhmm(nowSec)}`;
  const nowHalf = (nowLabel.length * 6.2) / 2;
  const nowAnchor = nowX - nowHalf < 2 ? "start" : nowX + nowHalf > width - 2 ? "end" : "middle";
  const nowLeft =
    nowAnchor === "start" ? nowX : nowAnchor === "end" ? nowX - 2 * nowHalf : nowX - nowHalf;
  const nowRight = nowLeft + 2 * nowHalf;
  const closeLabel = compact ? "Close" : `Close ${hhmm(closeSec)}`;
  const closeLeft = endX - closeLabel.length * 6.2;
  const showCloseLabel = showsClose && closeLeft - 8 > nowRight;
  const allTicks = timeTicks(openSec, viewEnd, plotW, compact ? 48 : 56);
  const xTicks = allTicks.filter((tk) => {
    const half = (tk.label.length * 6.2) / 2;
    const l = x(tk.t) - half;
    const r = x(tk.t) + half;
    if (l < 2 || r > width - 2) return false;
    if (r > nowLeft - 6 && l < nowRight + 6) return false;
    return !(showCloseLabel && r > closeLeft - 8);
  });
  const dayLines = allTicks.filter((tk) => tk.day && tk.t > openSec && tk.t < viewEnd);

  // ── Zones ────────────────────────────────────────────
  const zones = model.zones.map((z) => ({
    sign: z.sign,
    d: `${path(z.top)}${z.bottom
      .slice()
      .reverse()
      .map((p) => `L${x(p.t).toFixed(1)} ${y(p.p).toFixed(1)}`)
      .join("")}Z`,
  }));

  // ── Top bracket: time to the floor, or time on it ───
  let top: { a: number; b: number; label: string; color: string } | undefined;
  if (model.floorHitSec !== undefined) {
    const dur = fmtDuration(model.floorHitSec - nowSec);
    top = {
      a: nowX,
      b: x(model.floorHitSec),
      label: compact ? `Floor in ~${dur}` : `Floor in ~${dur} if nobody buys`,
      color: SAND,
    };
  } else if (model.onFloorSinceSec !== undefined) {
    top = {
      a: x(model.onFloorSinceSec),
      b: nowX,
      label: `On the floor for ${fmtDuration(nowSec - model.onFloorSinceSec)}`,
      color: "var(--red)",
    };
  }
  const by = PT - 16;
  const topFits = top && top.b - top.a > top.label.length * 6.2;

  // ── "Your bond" preview ──────────────────────────────
  const ghostTo =
    previewPayoutOhm && previewPayoutOhm > 0 && input.currentDebtOhm
      ? priceAfterPurchase(bondNow, input.currentDebtOhm, previewPayoutOhm)
      : undefined;
  const ghostX = nowX + 9;
  const ghostLabel = ghostTo !== undefined ? `Your bond → ${fmt(ghostTo, 2)}` : "";
  // Left of now by default; right of the ghost when that would cross the plot's left edge.
  const ghostLeft = nowX - 8 - ghostLabel.length * 6.4 >= PL;

  // ── Discount bracket at now ──────────────────────────
  const discX = nowX + (ghostTo !== undefined ? 22 : 16);
  const discLabel =
    disc === undefined
      ? ""
      : disc >= 0
        ? `${fmtPct(disc)} off spot`
        : `${fmtPct(-disc)} above spot`;
  const discFlip = discX + 8 + discLabel.length * 7 > width - 4;

  // ── Floor pill ───────────────────────────────────────
  const pillLabel = compact
    ? `Floor ${fmt(floor, 2)}`
    : `Floor ${fmt(floor, 2)} · the lowest it can go`;
  const pillW = Math.round(pillLabel.length * 6.1 + 20);
  // Right edge by default; left of now when that would land on the now marker or its bracket.
  const pillRightX = endX - pillW - 6;
  const pillClear = pillRightX > discX + 4 || pillRightX + pillW < nowX - 6;
  const pillX = pillClear ? Math.max(PL + 4, pillRightX) : Math.max(PL + 4, nowX - 14 - pillW);

  // ── Hover ────────────────────────────────────────────
  const hover: BondChartHover | undefined =
    hoverX !== undefined ? model.hoverAt(tAt(Math.min(endX, Math.max(PL, hoverX)))) : undefined;
  let hov: { x: number; y?: number; title: string; rows: TipRow[] } | undefined;
  if (hover?.kind === "purchase") {
    const p = hover.purchase;
    const d = p.spot !== undefined && p.spot > 0 ? 1 - p.pricePaid / p.spot : undefined;
    hov = {
      x: x(p.timeSec),
      y: y(p.pricePaid),
      title: `Purchase · ${formatUtc(p.timeSec)}`,
      rows: [
        { k: "Paid", v: `${fmt(p.paidQuote, 2)} ${quoteSymbol}` },
        { k: "Got", v: `${fmt(p.payoutOhm, 2)} OHM` },
        {
          k: "Price",
          v:
            p.priceAfter !== undefined
              ? `${fmt(p.pricePaid, 2)} → ${fmt(p.priceAfter, 2)} after`
              : fmt(p.pricePaid, 2),
          color: SAND,
        },
        ...(p.spot !== undefined ? [{ k: "Spot then", v: fmt(p.spot, 2) }] : []),
        ...(d !== undefined
          ? [{ k: "Discount then", v: fmtPct(d), color: discountColor(d), strong: true }]
          : []),
      ],
    };
  } else if (hover?.kind === "past" && hover.bond === undefined) {
    hov = {
      x: x(hover.t),
      title: formatUtc(hover.t),
      rows: [{ k: "Bond price", v: "Not indexed" }],
    };
  } else if (hover) {
    const d = hover.discount;
    const bond = hover.bond ?? bondNow;
    hov = {
      x: x(hover.t),
      y: y(bond),
      title: `${formatUtc(hover.t)}${hover.kind === "projected" ? " · projected" : ""}`,
      rows:
        hover.kind === "past"
          ? [
              { k: "Bond price", v: `${fmt(bond, 2)} ${quoteSymbol}`, color: SAND },
              ...(hover.spot !== undefined
                ? [{ k: "Spot", v: `${fmt(hover.spot, 2)} ${quoteSymbol}` }]
                : []),
              ...(d !== undefined
                ? [{ k: "Discount", v: fmtPct(d), color: discountColor(d), strong: true }]
                : []),
              ...(hover.soldOhm !== undefined
                ? [{ k: "Sold so far", v: `${fmt(hover.soldOhm, 1)} OHM` }]
                : []),
            ]
          : [
              { k: "Bond price", v: `${fmt(bond, 2)} ${quoteSymbol}`, color: SAND },
              ...(d !== undefined
                ? [
                    {
                      k: "Discount at today's spot",
                      v: fmtPct(d),
                      color: discountColor(d),
                      strong: true,
                    },
                  ]
                : []),
              { k: "Assumes", v: "nobody buys" },
            ],
    };
  }
  const tipW = 232;
  const tipLeft = hov
    ? Math.max(8, hov.x + 14 + tipW > width - 8 ? hov.x - 14 - tipW : hov.x + 14)
    : 0;

  // ── Words ────────────────────────────────────────────
  const n = input.purchases.length;
  const aria = `Bond price from ${fmt(input.openPrice, 2)} at open, ${fmt(bondNow, 2)} now${
    spotNow !== undefined ? ` against spot ${fmt(spotNow, 2)} (${discLabel})` : ""
  }. ${n === 1 ? "One purchase" : `${n} purchases`} so far. Floor ${fmt(floor, 2)}.`;

  const remaining = input.decay.lengthSec - (nowSec - input.decay.lastDecaySec);
  const slopePerHour = remaining > 0 ? (input.bondNowUnclamped / remaining) * 3600 : 0;
  const gap = model.evenPaceNow - model.soldNow;
  const lastPurchase = input.purchases[input.purchases.length - 1];
  const onFloorNow = bondNow <= floor;
  let caption: string;
  if (input.historyUnknown) {
    caption = `Purchases on this network aren't indexed, so the chart starts now. ${fmt(model.soldNow, 2)} OHM has sold so far.${
      onFloorNow && disc !== undefined && disc >= 0
        ? ` The price is on the floor, the deepest discount this market offers: ${fmtPct(disc)} under spot.`
        : ""
    }`;
  } else if (model.onFloorSinceSec !== undefined) {
    const idle = nowSec - (lastPurchase?.timeSec ?? openSec);
    caption = `Nobody has bought for ${fmtDuration(idle)}, so the price has sat on the floor since ${hhmm(model.onFloorSinceSec)} UTC.${
      disc !== undefined && disc >= 0
        ? ` That's the deepest discount this market offers: ${fmtPct(disc)} under spot right now.`
        : ""
    }`;
  } else if (disc !== undefined && disc < 0) {
    caption =
      "OHM's spot price fell under the bond price, so right now the bond costs more than buying at spot (red). It usually flips back as the bond keeps sliding toward the floor.";
  } else {
    caption = `Each purchase lifts the price${
      slopePerHour > 0
        ? `; between purchases it slides about ${fmt(slopePerHour, 2)} ${quoteSymbol} an hour`
        : ""
    }. ${
      gap > 0
        ? `Sales are ${fmt(gap, 0)} OHM behind an even pace, so the price keeps easing down.`
        : `Sales are ${fmt(-gap, 0)} OHM ahead of an even pace, so buyers are pushing the price up.`
    } The dashed line assumes nobody buys.`;
  }
  if (ghostTo !== undefined && previewPayoutOhm) {
    caption = `Your ${fmt(previewPayoutOhm, 2)} OHM would lift the price to ${fmt(ghostTo, 2)} for the next buyer. ${caption}`;
  }
  if (spotNow === undefined) {
    caption += " OHM's spot price isn't available right now, so discounts aren't shown.";
  }

  const onMove = (e: React.MouseEvent<SVGSVGElement> | React.PointerEvent<SVGSVGElement>) =>
    setHoverX(e.clientX - e.currentTarget.getBoundingClientRect().left);

  const sectionLabel = "text-[10px] font-semibold uppercase tracking-[0.08em]";

  return (
    <section
      data-slot="bond-price-chart"
      aria-labelledby={`${uid}-title`}
      className="relative overflow-hidden rounded-2xl border border-a3-b bg-surface-a3"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 px-4 pt-4 sm:px-5">
        <div className="flex flex-col gap-0.5">
          <h3 id={`${uid}-title`} className="text-sm font-semibold">
            How this market is pricing
          </h3>
          <p className="text-xs text-secondary-t">
            The price slides toward the floor until someone buys. Hover to inspect any moment.
          </p>
        </div>
        <dl className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
          <div>
            <dt className="text-secondary-t">Bond now</dt>
            <dd className="text-[15px] font-semibold" style={{ color: SAND }}>
              {fmt(bondNow, 2)}
            </dd>
          </div>
          <div>
            <dt className="text-secondary-t">Spot</dt>
            <dd className="text-[15px] font-semibold" style={{ color: SPOT }}>
              {spotNow !== undefined ? fmt(spotNow, 2) : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-secondary-t">Discount</dt>
            <dd
              className="text-[15px] font-semibold"
              style={{ color: disc !== undefined ? discountColor(disc) : undefined }}
            >
              {disc !== undefined ? fmtPct(disc) : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-secondary-t">Floor</dt>
            <dd className="text-[15px] font-semibold">{fmt(floor, 2)}</dd>
          </div>
        </dl>
      </div>

      <div ref={ref} className="relative w-full">
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={aria}
          className="block touch-none select-none"
          onMouseMove={onMove}
          onPointerDown={onMove}
          onPointerMove={onMove}
          onMouseLeave={() => setHoverX(undefined)}
          onPointerLeave={() => setHoverX(undefined)}
        >
          <defs>
            <linearGradient id={`${uid}-disc`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--green)" stopOpacity="0.45" />
              <stop offset="100%" stopColor="var(--green)" stopOpacity="0.06" />
            </linearGradient>
            <linearGradient id={`${uid}-prem`} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="var(--red)" stopOpacity="0.5" />
              <stop offset="100%" stopColor="var(--red)" stopOpacity="0.08" />
            </linearGradient>
            <linearGradient id={`${uid}-floor`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--red)" stopOpacity="0.2" />
              <stop offset="100%" stopColor="var(--red)" stopOpacity="0" />
            </linearGradient>
            <linearGradient
              id={`${uid}-line`}
              gradientUnits="userSpaceOnUse"
              x1={PL}
              y1="0"
              x2={Math.max(PL + 1, nowX)}
              y2="0"
            >
              <stop offset="0%" stopColor={SAND} stopOpacity="0.7" />
              <stop offset="100%" stopColor={SAND} />
            </linearGradient>
            <linearGradient
              id={`${uid}-proj`}
              gradientUnits="userSpaceOnUse"
              x1={nowX}
              y1="0"
              x2={Math.max(nowX + 1, endX)}
              y2="0"
            >
              <stop offset="0%" stopColor={SAND} stopOpacity="0.95" />
              <stop offset="100%" stopColor={SAND} stopOpacity="0.25" />
            </linearGradient>
            <filter id={`${uid}-glow`} x="-10%" y="-40%" width="120%" height="180%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <clipPath id={`${uid}-plot`}>
              <rect x={PL} y={PT} width={plotW} height={plotH} />
            </clipPath>
          </defs>

          {/* Future and floor bands */}
          <rect
            x={nowX}
            y={PT}
            width={Math.max(0, endX - nowX)}
            height={plotH}
            fill="var(--text-primary)"
            fillOpacity="0.025"
          />
          <rect
            x={PL}
            y={y(floor)}
            width={plotW}
            height={Math.max(0, baseY - y(floor))}
            fill={`url(#${uid}-floor)`}
          />

          {/* Grid */}
          {yTicks.map((t) => (
            <g key={`y${t}`}>
              <line
                x1={PL}
                x2={endX}
                y1={y(t)}
                y2={y(t)}
                stroke="var(--border-a10)"
                strokeDasharray="2 4"
              />
              <text
                x={PL - 8}
                y={y(t) + 4}
                textAnchor="end"
                className="fill-[var(--text-secondary)] text-[11px]"
              >
                {fmt(t, yStep < 0.1 ? 2 : 1)}
              </text>
            </g>
          ))}
          {dayLines.map((tk) => (
            <line
              key={`d${tk.t}`}
              x1={x(tk.t)}
              x2={x(tk.t)}
              y1={PT}
              y2={baseY}
              stroke="var(--border-a10)"
            />
          ))}
          {xTicks.map((tk) => (
            <text
              key={`x${tk.t}`}
              data-xtick
              x={x(tk.t)}
              y={baseY + 18}
              textAnchor="middle"
              className={cn(
                "text-[11px]",
                tk.day
                  ? "fill-[var(--text-primary)] font-semibold"
                  : "fill-[var(--text-secondary)]",
              )}
            >
              {tk.label}
            </text>
          ))}
          {showCloseLabel && (
            <text
              x={endX}
              y={baseY + 18}
              textAnchor="end"
              className="fill-[var(--text-secondary)] text-[11px]"
            >
              {closeLabel}
            </text>
          )}

          {/* Regime labels */}
          {!compact && (
            <g className={cn("fill-[var(--text-secondary)]", sectionLabel)}>
              {nowX - PL > 70 && (
                <text x={PL + 8} y={PT + 16}>
                  So far
                </text>
              )}
              {endX - nowX > 130 && (
                <text x={endX - 8} y={PT + 16} textAnchor="end">
                  If nobody buys
                </text>
              )}
            </g>
          )}

          <g clipPath={`url(#${uid}-plot)`}>
            {zones.map((z, i) => (
              <path
                // biome-ignore lint/suspicious/noArrayIndexKey: zones have no identity beyond order
                key={i}
                data-zone={z.sign > 0 ? "discount" : "premium"}
                d={z.d}
                fill={`url(#${uid}-${z.sign > 0 ? "disc" : "prem"})`}
              />
            ))}
            <line
              x1={PL}
              x2={endX}
              y1={y(floor)}
              y2={y(floor)}
              stroke="var(--red)"
              strokeOpacity="0.7"
              strokeDasharray="6 5"
            />
            {model.spotPath.length > 1 && (
              <path
                d={path(model.spotPath)}
                fill="none"
                stroke={SPOT}
                strokeWidth="2"
                strokeLinejoin="round"
              />
            )}
            <path
              d={path(model.projection)}
              fill="none"
              stroke={`url(#${uid}-proj)`}
              strokeWidth="2.5"
              strokeDasharray="6 5"
              strokeLinejoin="round"
            />
            <path
              d={path(model.bondPath)}
              fill="none"
              stroke={SAND}
              strokeWidth="7"
              strokeOpacity="0.3"
              filter={`url(#${uid}-glow)`}
              strokeLinejoin="round"
            />
            <path
              d={path(model.bondPath)}
              fill="none"
              stroke={`url(#${uid}-line)`}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </g>

          {/* Purchases: a bubble sized by OHM, with a stem up to the price after */}
          {input.purchases.map((p) => {
            const cx = x(p.timeSec);
            const cy = y(p.pricePaid);
            const r = Math.min(14, (compact ? 3 : 3.5) + p.payoutOhm / (compact ? 60 : 40));
            return (
              <g key={`${p.tx}-${p.timeSec}`} data-purchase>
                {p.priceAfter !== undefined && (
                  <line
                    x1={cx}
                    x2={cx}
                    y1={cy}
                    y2={y(p.priceAfter)}
                    stroke="var(--text-primary)"
                    strokeWidth="2"
                    strokeOpacity="0.7"
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="var(--surface-bg-l1)"
                  stroke="var(--text-primary)"
                  strokeWidth="2"
                />
              </g>
            );
          })}

          {/* Floor pill */}
          <g data-floor-pill transform={`translate(${pillX} ${y(floor) - 30})`}>
            <rect
              width={pillW}
              height="22"
              rx="11"
              fill="var(--red)"
              fillOpacity="0.16"
              stroke="var(--red)"
              strokeOpacity="0.55"
            />
            <text x="10" y="15" className="fill-[var(--red)] text-[11px] font-semibold">
              {pillLabel}
            </text>
          </g>

          {/* Time to (or on) the floor */}
          {top && (
            <g>
              <path
                d={`M${top.a} ${by - 6}V${by + 6}M${top.a} ${by}H${top.b}M${top.b} ${by - 6}V${by + 6}`}
                fill="none"
                stroke={top.color}
                strokeWidth="2"
              />
              <text
                x={topFits ? (top.a + top.b) / 2 : top.a}
                y={by - 10}
                textAnchor={topFits ? "middle" : "start"}
                className="text-[11px] font-semibold"
                fill={top.color}
              >
                {top.label}
              </text>
            </g>
          )}

          {/* Now */}
          <line
            x1={nowX}
            x2={nowX}
            y1={PT}
            y2={baseY}
            stroke={SAND}
            strokeOpacity="0.6"
            strokeDasharray="3 3"
          />
          <text
            x={nowX}
            y={baseY + 18}
            textAnchor={nowAnchor}
            className="fill-[var(--brand-sand-1000)] text-[11px] font-semibold"
          >
            {nowLabel}
          </text>

          {ghostTo !== undefined && (
            <g>
              <path
                d={`M${ghostX} ${y(bondNow)}V${y(ghostTo)}`}
                fill="none"
                stroke="var(--text-primary)"
                strokeWidth="2"
                strokeDasharray="3 3"
              />
              <circle cx={ghostX} cy={y(ghostTo)} r="4" fill="var(--text-primary)" />
              <text
                x={ghostLeft ? nowX - 8 : ghostX + 10}
                y={y(bondNow) + 24}
                textAnchor={ghostLeft ? "end" : "start"}
                className="fill-[var(--text-primary)] text-[11px] font-semibold"
              >
                {ghostLabel}
              </text>
            </g>
          )}

          {disc !== undefined && spotNow !== undefined && (
            <g>
              <path
                d={`M${discX - 4} ${y(spotNow)}H${discX + 4}M${discX} ${y(spotNow)}V${y(bondNow)}M${discX - 4} ${y(bondNow)}H${discX + 4}`}
                fill="none"
                stroke={discountColor(disc)}
                strokeWidth="2"
              />
              <text
                x={discFlip ? nowX - 10 : discX + 8}
                y={(y(spotNow) + y(bondNow)) / 2 + 4}
                textAnchor={discFlip ? "end" : "start"}
                className="text-[12px] font-bold"
                fill={discountColor(disc)}
              >
                {discLabel}
              </text>
            </g>
          )}

          <g transform={`translate(${nowX} ${y(bondNow)})`}>
            <circle
              r="10"
              fill={SAND}
              opacity="0.35"
              className="animate-ping"
              style={{ transformBox: "fill-box", transformOrigin: "center" }}
            />
            <circle r="5.5" fill={SAND} stroke="var(--surface-bg-l1)" strokeWidth="2" />
          </g>
          {spotNow !== undefined && (
            <circle
              cx={nowX}
              cy={y(spotNow)}
              r="4"
              fill={SPOT}
              stroke="var(--surface-bg-l1)"
              strokeWidth="2"
            />
          )}

          {hov && (
            <g pointerEvents="none">
              <line
                x1={hov.x}
                x2={hov.x}
                y1={PT}
                y2={baseY}
                stroke="var(--text-primary)"
                strokeOpacity="0.5"
              />
              {hov.y !== undefined && (
                <>
                  <circle
                    cx={hov.x}
                    cy={hov.y}
                    r="9"
                    fill="none"
                    stroke="var(--text-primary)"
                    strokeOpacity="0.5"
                  />
                  <circle cx={hov.x} cy={hov.y} r="4" fill="var(--text-primary)" />
                </>
              )}
            </g>
          )}
        </svg>

        {hov && (
          <div
            className="pointer-events-none absolute z-10 rounded-xl border border-a5-b bg-surface-bg-l2 p-3 text-xs shadow-surface-level-2 backdrop-blur-xl"
            style={{ top: PT + 8, left: tipLeft, width: tipW }}
          >
            <p className="mb-1.5 text-[13px] font-semibold">{hov.title}</p>
            {hov.rows.map((r) => (
              <div key={r.k} className="flex justify-between gap-2.5 leading-5">
                <span className="text-secondary-t">{r.k}</span>
                <span className={cn(r.strong && "font-semibold")} style={{ color: r.color }}>
                  {r.v}
                </span>
              </div>
            ))}
          </div>
        )}

        <BondPaceStrip
          model={model}
          capacityOhm={input.capacityOhm}
          paceEndOhm={
            showsClose
              ? input.capacityOhm
              : (input.capacityOhm * (viewEnd - openSec)) / Math.max(1, closeSec - openSec)
          }
          x={x}
          padLeft={PL}
          endX={endX}
          nowX={nowX}
          width={width}
          compact={compact}
          hoverX={hov?.x}
          gradientId={`${uid}-sold`}
        />
      </div>

      <p className="px-4 pt-1 pb-4 text-xs leading-relaxed text-secondary-t sm:px-5">{caption}</p>
    </section>
  );
}
