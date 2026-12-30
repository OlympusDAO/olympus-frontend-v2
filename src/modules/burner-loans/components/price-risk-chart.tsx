import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { BurnerMarket } from "@/lib/hooks/burner-loans/useBurnerLoansMarkets";
import { collateralValueUsd } from "@/lib/hooks/burner-loans/burner-math";
import { cn } from "@/lib/utils";
import { toNumber } from "../utils/format";

const PAD = { top: 56, right: 20, bottom: 40, left: 56 };
const SAND = "var(--brand-sand-1000)";
const STEPS = 160;

const usd = (v: number) =>
  `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** A round tick step (1, 2, 2.5 or 5 × 10^n) giving about `count` ticks across `span`. */
function niceStep(span: number, count: number) {
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  return nice * mag;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(720);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(300, entry.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return { ref, width };
}

/**
 * Where a loan sits against OHM's price. Each OHM borrowed needs collateral worth the larger
 * of OHM's price ÷ max LTV and backing × multiplier (the glowing curve). The loan is a flat
 * line at its collateral per OHM; it's safe while that line is above the curve and liquidatable
 * once OHM's price pushes the curve past it. Updates live with the form's projected values.
 */
export function PriceRiskChart({
  market,
  collateral,
  debtOhm,
  before,
}: {
  market: BurnerMarket;
  collateral: bigint;
  debtOhm: bigint;
  /** The position before this action, drawn as a ghost line when it differs. */
  before?: { collateral: bigint; debtOhm: bigint };
}) {
  const uid = useId().replace(/:/g, "");
  const { ref, width } = useWidth<HTMLDivElement>();
  const [hoverX, setHoverX] = useState<number>();
  const prices = market.prices;

  const model = useMemo(() => {
    if (!prices) return undefined;
    const ltv = market.config.maxLtvBps / 10_000;
    const mult = market.config.backingMultiplierBps / 10_000;
    const price = toNumber(prices.ohmUsdPrice, 18);
    const floor = toNumber(prices.backingPerOhmUsd, 18) * mult;
    const crossover = floor * ltv;
    const perOhm = (c: bigint, d: bigint) =>
      d > 0n
        ? toNumber(collateralValueUsd(c, prices, market.risk), 18) / toNumber(d, 9)
        : undefined;
    const loan = perOhm(collateral, debtOhm);
    const ghost = before ? perOhm(before.collateral, before.debtOhm) : undefined;
    const liqPrice = loan !== undefined && loan >= floor ? loan * ltv : undefined;
    const required = (p: number) => Math.max(p / ltv, floor);
    const rawMin = Math.max(0, Math.min(crossover, price) * 0.5);
    const rawMax = Math.max(price * 1.5, (liqPrice ?? 0) * 1.25, crossover * 1.6);
    const xStep = niceStep(rawMax - rawMin, 5);
    const xMin = Math.floor(rawMin / xStep) * xStep;
    const xMax = Math.ceil(rawMax / xStep) * xStep;
    const yStep = niceStep(Math.max(required(xMax), loan ?? 0, ghost ?? 0) * 1.08, 4);
    const yMax =
      Math.ceil((Math.max(required(xMax), loan ?? 0, ghost ?? 0) * 1.08) / yStep) * yStep;
    return {
      ltv,
      price,
      floor,
      crossover,
      loan,
      ghost,
      liqPrice,
      required,
      xMin,
      xMax,
      yMax,
      xStep,
      yStep,
    };
  }, [prices, market, collateral, debtOhm, before]);

  if (!model) {
    return (
      <div className="rounded-2xl border border-a3-b bg-surface-a3 p-6 text-sm text-secondary-t">
        Prices are unavailable, so the price chart can't be drawn right now.
      </div>
    );
  }

  const narrow = width < 520;
  const height = width < 640 ? 260 : 320;
  const plotW = width - PAD.left - PAD.right;
  const plotH = height - PAD.top - PAD.bottom;
  const {
    price,
    floor,
    crossover,
    loan,
    ghost,
    liqPrice,
    required,
    xMin,
    xMax,
    yMax,
    xStep,
    yStep,
  } = model;
  const x = (p: number) => PAD.left + ((p - xMin) / (xMax - xMin)) * plotW;
  const y = (v: number) => PAD.top + plotH - (v / yMax) * plotH;
  const pAt = (px: number) => xMin + ((px - PAD.left) / plotW) * (xMax - xMin);

  const samples = Array.from({ length: STEPS + 1 }, (_, i) => xMin + ((xMax - xMin) * i) / STEPS);
  const curve = samples
    .map((p, i) => `${i ? "L" : "M"}${x(p).toFixed(1)},${y(required(p)).toFixed(1)}`)
    .join(" ");
  const marketLine = `M${x(xMin)},${y(xMin / model.ltv)} L${x(xMax)},${y(xMax / model.ltv)}`;

  // Safe margin (loan above curve) and liquidatable gap (curve above loan).
  let safeArea = "";
  let dangerArea = "";
  if (loan !== undefined) {
    const safe = samples.filter((p) => required(p) <= loan);
    const danger = samples.filter((p) => required(p) >= loan);
    if (safe.length > 1) {
      const end = liqPrice ?? safe[safe.length - 1];
      safeArea = `M${x(safe[0])},${y(loan)} ${safe.map((p) => `L${x(p)},${y(required(p))}`).join(" ")} L${x(end)},${y(loan)} Z`;
    }
    if (danger.length > 1) {
      const start = liqPrice ?? danger[0];
      dangerArea = `M${x(start)},${y(loan)} ${danger.map((p) => `L${x(p)},${y(required(p))}`).join(" ")} L${x(danger[danger.length - 1])},${y(loan)} Z`;
    }
  }

  // The liquidation pill sits above the loan line, flipped left when it would run off the plot.
  const liqPillW = liqPrice !== undefined ? `Liquidated at ${usd(liqPrice)}`.length * 6.4 + 16 : 0;
  const liqPillOffset =
    liqPrice !== undefined && x(liqPrice) + 12 + liqPillW > width - PAD.right
      ? `translate(${-12 - liqPillW} -40)`
      : "translate(12 -40)";
  const runway = liqPrice !== undefined ? (liqPrice / price - 1) * 100 : undefined;
  const tone =
    loan === undefined
      ? "neutral"
      : liqPrice === undefined || (runway !== undefined && runway <= 0)
        ? "danger"
        : runway !== undefined && runway < 10
          ? "warn"
          : "safe";
  const toneColor =
    tone === "danger" ? "var(--red)" : tone === "warn" ? "var(--yellow)" : "var(--green)";

  const hoverPrice = hoverX !== undefined ? Math.min(xMax, Math.max(xMin, pAt(hoverX))) : undefined;
  const hoverHealth =
    hoverPrice !== undefined && loan !== undefined ? loan / required(hoverPrice) : undefined;
  const xTicks = Array.from(
    { length: Math.round((xMax - xMin) / xStep) + 1 },
    (_, i) => xMin + i * xStep,
  );
  const yTicks = Array.from({ length: Math.round(yMax / yStep) }, (_, i) => (i + 1) * yStep);
  const anim = { transition: "d 450ms cubic-bezier(.2,.8,.2,1)" } as const;
  const move = { transition: "transform 450ms cubic-bezier(.2,.8,.2,1)" } as const;

  return (
    <section
      data-slot="burner-price-risk-chart"
      aria-labelledby={`${uid}-title`}
      className="relative overflow-hidden rounded-2xl border border-a3-b bg-surface-a3"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 px-4 pt-4 sm:px-5">
        <div className="flex flex-col gap-0.5">
          <h3 id={`${uid}-title`} className="text-sm font-semibold">
            How OHM's price affects this loan
          </h3>
          <p className="text-xs text-secondary-t">
            Your loan is in OHM, so it gets riskier as OHM's price goes up. Hover or drag across it
            to test a price.
          </p>
        </div>
        <dl className="flex gap-4 text-xs">
          <div>
            <dt className="text-secondary-t">OHM now</dt>
            <dd className="text-sm font-semibold">{usd(price)}</dd>
          </div>
          <div>
            <dt className="text-secondary-t">Liquidated at</dt>
            <dd
              className="text-sm font-semibold"
              style={{ color: loan !== undefined ? toneColor : undefined }}
            >
              {loan === undefined ? "—" : liqPrice === undefined ? "Any price" : usd(liqPrice)}
            </dd>
          </div>
          <div>
            <dt className="text-secondary-t">Runway</dt>
            <dd
              className="text-sm font-semibold"
              style={{ color: loan !== undefined ? toneColor : undefined }}
            >
              {runway === undefined ? "—" : `${runway >= 0 ? "+" : ""}${runway.toFixed(1)}%`}
            </dd>
          </div>
        </dl>
      </div>

      <div ref={ref} className="relative w-full">
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={
            loan === undefined
              ? `Collateral needed per OHM: ${usd(floor)} floor below ${usd(crossover)}, then OHM price divided by ${market.config.maxLtvBps / 100}%.`
              : liqPrice === undefined
                ? "This loan is below the backing floor and can be liquidated at any OHM price."
                : `This loan is safe until OHM reaches ${usd(liqPrice)}, ${runway?.toFixed(1)}% above today's ${usd(price)}.`
          }
          className="block touch-none select-none"
          onPointerDown={(e) => setHoverX(e.nativeEvent.offsetX)}
          onPointerMove={(e) => setHoverX(e.nativeEvent.offsetX)}
          onPointerLeave={() => setHoverX(undefined)}
        >
          <defs>
            <linearGradient id={`${uid}-safe`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--green)" stopOpacity="0.38" />
              <stop offset="100%" stopColor="var(--green)" stopOpacity="0.04" />
            </linearGradient>
            <linearGradient id={`${uid}-danger`} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="var(--red)" stopOpacity="0.45" />
              <stop offset="100%" stopColor="var(--red)" stopOpacity="0.06" />
            </linearGradient>
            <linearGradient id={`${uid}-curve`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={SAND} />
              <stop offset="70%" stopColor={SAND} />
              <stop offset="100%" stopColor="var(--red)" />
            </linearGradient>
            <linearGradient id={`${uid}-floorband`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={SAND} stopOpacity="0.07" />
              <stop offset="100%" stopColor={SAND} stopOpacity="0.02" />
            </linearGradient>
            <filter id={`${uid}-glow`} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <clipPath id={`${uid}-plot`}>
              <rect x={PAD.left} y={PAD.top} width={plotW} height={plotH} />
            </clipPath>
          </defs>

          {/* Regime bands */}
          {crossover > xMin && (
            <rect
              x={PAD.left}
              y={PAD.top}
              width={Math.max(0, x(crossover) - PAD.left)}
              height={plotH}
              fill={`url(#${uid}-floorband)`}
            />
          )}
          <g className="fill-[var(--text-secondary)] text-[10px] font-semibold uppercase tracking-[0.08em]">
            {crossover > xMin && x(crossover) - PAD.left > 110 && (
              <text x={PAD.left + 8} y={PAD.top - 8}>
                Backing floor sets the limit
              </text>
            )}
            <text x={width - PAD.right - 8} y={PAD.top - 8} textAnchor="end">
              Market price sets the limit
            </text>
          </g>

          {/* Grid */}
          {yTicks.map((t) => (
            <g key={`y${t}`}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(t)}
                y2={y(t)}
                stroke="var(--border-a10)"
                strokeDasharray="2 4"
              />
              <text
                x={PAD.left - 8}
                y={y(t) + 4}
                textAnchor="end"
                className="fill-[var(--text-secondary)] text-[11px]"
              >
                ${Number.isInteger(t) ? t : t.toFixed(1)}
              </text>
            </g>
          ))}
          {xTicks.map((t) => (
            <text
              key={`x${t}`}
              x={x(t)}
              y={height - PAD.bottom + 18}
              textAnchor="middle"
              className="fill-[var(--text-secondary)] text-[11px]"
            >
              ${Number.isInteger(t) ? t : t.toFixed(1)}
            </text>
          ))}
          {!narrow && (
            <text
              x={width - PAD.right}
              y={height - 6}
              textAnchor="end"
              className="fill-[var(--text-secondary)] text-[11px]"
            >
              OHM price →
            </text>
          )}
          <text
            transform={`translate(14 ${PAD.top + plotH / 2}) rotate(-90)`}
            textAnchor="middle"
            className="fill-[var(--text-secondary)] text-[11px]"
          >
            Collateral per OHM borrowed
          </text>

          <g clipPath={`url(#${uid}-plot)`}>
            {safeArea && <path d={safeArea} fill={`url(#${uid}-safe)`} style={anim} />}
            {dangerArea && <path d={dangerArea} fill={`url(#${uid}-danger)`} style={anim} />}

            {/* The two rules, faint */}
            <path
              d={marketLine}
              stroke="var(--text-secondary)"
              strokeOpacity="0.45"
              strokeDasharray="4 6"
              fill="none"
            />
            <line
              x1={PAD.left}
              x2={width - PAD.right}
              y1={y(floor)}
              y2={y(floor)}
              stroke="var(--text-secondary)"
              strokeOpacity="0.45"
              strokeDasharray="4 6"
            />

            {/* Requirement: max of the two */}
            <path
              d={curve}
              stroke={`url(#${uid}-curve)`}
              strokeWidth="6"
              strokeOpacity="0.35"
              fill="none"
              filter={`url(#${uid}-glow)`}
              style={anim}
            />
            <path
              d={curve}
              stroke={`url(#${uid}-curve)`}
              strokeWidth="2.5"
              fill="none"
              strokeLinejoin="round"
              style={anim}
            />

            {ghost !== undefined && ghost !== loan && (
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(ghost)}
                y2={y(ghost)}
                stroke="var(--text-primary)"
                strokeOpacity="0.35"
                strokeDasharray="6 6"
                style={move}
              />
            )}
            {loan !== undefined && (
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={0}
                y2={0}
                transform={`translate(0 ${y(loan)})`}
                stroke="var(--text-primary)"
                strokeWidth="2"
                style={move}
              />
            )}
          </g>

          {/* Rule labels */}
          <text
            x={width - PAD.right - 6}
            y={y(floor) - 6}
            textAnchor="end"
            className="fill-[var(--text-secondary)] text-[11px]"
          >
            Backing floor {usd(floor)}
          </text>
          {crossover > xMin && crossover < xMax && (
            <g transform={`translate(${x(crossover)} ${y(floor)})`} style={move}>
              <line
                y1={0}
                y2={PAD.top + plotH - y(floor)}
                stroke={SAND}
                strokeOpacity="0.35"
                strokeDasharray="2 3"
              />
              <circle r="4" fill={SAND} />
              <text y="18" textAnchor="middle" className="fill-[var(--text-secondary)] text-[11px]">
                Crossover {usd(crossover)}
              </text>
            </g>
          )}
          {loan !== undefined && (
            <text
              x={PAD.left + 8}
              y={y(loan) - 8}
              className="fill-[var(--text-primary)] text-[11px] font-semibold"
              style={move}
            >
              Your loan: {usd(loan)} per OHM
              {ghost !== undefined && ghost !== loan ? ` (was ${usd(ghost)})` : ""}
            </text>
          )}

          {/* Today */}
          <g transform={`translate(${x(price)} 0)`} style={move}>
            <line
              y1={PAD.top}
              y2={PAD.top + plotH}
              stroke={SAND}
              strokeOpacity="0.6"
              strokeDasharray="3 3"
            />
            <text
              y={PAD.top + plotH + 32}
              textAnchor="middle"
              className="fill-[var(--brand-sand-1000)] text-[11px] font-semibold"
            >
              Today {usd(price)}
            </text>
            <g transform={`translate(0 ${y(loan ?? required(price))})`}>
              <circle
                r="10"
                fill={SAND}
                opacity="0.35"
                className="animate-ping"
                style={{ transformBox: "fill-box", transformOrigin: "center" }}
              />
              <circle r="5" fill={SAND} stroke="var(--surface-bg-l2)" strokeWidth="2" />
            </g>
          </g>

          {/* Runway bracket and liquidation point */}
          {loan !== undefined && liqPrice !== undefined && liqPrice > xMin && liqPrice < xMax && (
            <>
              {!narrow && x(liqPrice) - x(price) > 56 && (
                <g>
                  <line
                    x1={x(price)}
                    x2={x(liqPrice)}
                    y1={PAD.top - 24}
                    y2={PAD.top - 24}
                    stroke={toneColor}
                    strokeWidth="2"
                    style={anim}
                  />
                  <line
                    x1={x(price)}
                    x2={x(price)}
                    y1={PAD.top - 30}
                    y2={PAD.top - 18}
                    stroke={toneColor}
                    strokeWidth="2"
                  />
                  <line
                    x1={x(liqPrice)}
                    x2={x(liqPrice)}
                    y1={PAD.top - 30}
                    y2={PAD.top - 18}
                    stroke={toneColor}
                    strokeWidth="2"
                  />
                  <text
                    x={(x(price) + x(liqPrice)) / 2}
                    y={PAD.top - 32}
                    textAnchor="middle"
                    className="text-[11px] font-semibold"
                    fill={toneColor}
                  >
                    {runway?.toFixed(1)}% runway
                  </text>
                </g>
              )}
              <g transform={`translate(${x(liqPrice)} ${y(loan)})`} style={move}>
                <line
                  y1={PAD.top - y(loan)}
                  y2={PAD.top + plotH - y(loan)}
                  stroke="var(--red)"
                  strokeOpacity="0.5"
                />
                <circle
                  r="14"
                  fill="var(--red)"
                  opacity="0.25"
                  className="animate-ping"
                  style={{ transformBox: "fill-box", transformOrigin: "center" }}
                />
                <circle r="6" fill="var(--red)" filter={`url(#${uid}-glow)`} />
                <g transform={liqPillOffset}>
                  <rect
                    width={liqPillW}
                    height="22"
                    rx="11"
                    fill="var(--red)"
                    fillOpacity="0.16"
                    stroke="var(--red)"
                    strokeOpacity="0.5"
                  />
                  <text x="8" y="15" className="fill-[var(--red)] text-[11px] font-semibold">
                    Liquidated at {usd(liqPrice)}
                  </text>
                </g>
              </g>
            </>
          )}

          {/* Hover scrubber */}
          {hoverPrice !== undefined && (
            <g transform={`translate(${x(hoverPrice)} 0)`} pointerEvents="none">
              <line
                y1={PAD.top}
                y2={PAD.top + plotH}
                stroke="var(--text-primary)"
                strokeOpacity="0.5"
              />
              <circle cy={y(required(hoverPrice))} r="4" fill={SAND} />
            </g>
          )}
        </svg>

        {hoverPrice !== undefined && (
          <div
            className="pointer-events-none absolute top-14 z-10 w-52 rounded-xl border border-a5-b bg-surface-bg-l2 p-3 text-xs shadow-surface-level-2 backdrop-blur-xl"
            style={{
              left: Math.min(width - 216, Math.max(8, x(hoverPrice) + 12)),
            }}
          >
            <p className="mb-1.5 text-sm font-semibold">If OHM is {usd(hoverPrice)}</p>
            <div className="flex justify-between gap-2">
              <span className="text-secondary-t">Needed per OHM</span>
              <span>{usd(required(hoverPrice))}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-secondary-t">Rule</span>
              <span>{hoverPrice / model.ltv >= floor ? "Market price" : "Backing floor"}</span>
            </div>
            {hoverHealth !== undefined && (
              <div className="flex justify-between gap-2">
                <span className="text-secondary-t">Health</span>
                <span
                  className={cn(
                    "font-semibold",
                    hoverHealth < 1 ? "text-red" : hoverHealth < 1.1 ? "text-yellow" : "text-green",
                  )}
                >
                  {hoverHealth.toFixed(2)} · {hoverHealth < 1 ? "Liquidatable" : "Safe"}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {loan === undefined && before && before.debtOhm > 0n ? (
        <p className="px-4 pb-4 text-xs text-secondary-t sm:px-5">
          This repays the loan in full, so there's nothing left to liquidate. The dashed line is
          where it sits today.
        </p>
      ) : loan === undefined ? (
        <p className="px-4 pb-4 text-xs text-secondary-t sm:px-5">
          Enter an amount to see where your loan sits. Below {usd(crossover)} the backing floor sets
          the limit; above it, OHM's market price does.
        </p>
      ) : liqPrice === undefined ? (
        <p className="px-4 pb-4 text-xs text-red sm:px-5">
          This loan has less collateral per OHM than the backing floor ({usd(floor)}), so it can be
          liquidated at any price. Add collateral or repay.
        </p>
      ) : (
        <p className="px-4 pb-4 text-xs text-secondary-t sm:px-5">
          Safe while OHM stays below {usd(liqPrice)}. Adding collateral raises your line; borrowing
          more lowers it. The due date still applies at any price.
        </p>
      )}
    </section>
  );
}
