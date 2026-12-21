import { discount, floorHitTime, projectBondPrice } from "@/lib/bonds/bond-math";

export type ChartPurchase = {
  timeSec: number;
  pricePaid: number;
  /** Market price right after this purchase (indexer, may be missing). */
  priceAfter?: number;
  /** OHM spot in the quote token at the purchase block (indexer, may be missing). */
  spot?: number;
  payoutOhm: number;
  paidQuote: number;
  tx: string;
};

export type BondChartInput = {
  openSec: number;
  closeSec: number;
  nowSec: number;
  /** Price where the drawn history starts: at open, or at historyFromSec. */
  openPrice: number;
  /**
   * When purchases aren't indexed, the history starts at the last purchase
   * (lastDecay), the earliest point the chain can still price.
   */
  historyFromSec?: number;
  floor: number;
  /** Price a buyer pays now (marketPrice, floored). */
  bondNow: number;
  /** Price now before the floor clamp, used for the projection. */
  bondNowUnclamped: number;
  spotNow?: number;
  spotAtOpen?: number;
  purchases: ChartPurchase[];
  decay: { lastDecaySec: number; lengthSec: number };
  /** Total OHM the market started with (sold + remaining). */
  capacityOhm: number;
  /** OHM sold so far per the chain. Covers purchases the indexer hasn't caught up on. */
  soldOhm?: number;
  /** For the "your bond" preview; preview is hidden without it. */
  currentDebtOhm?: number;
};

export type ChartPoint = { t: number; p: number };

export type BondChartZone = { sign: 1 | -1; top: ChartPoint[]; bottom: ChartPoint[] };

export type BondChartHover =
  | { kind: "purchase"; purchase: ChartPurchase }
  | {
      kind: "past" | "projected";
      t: number;
      /** Undefined before the drawn history starts. */
      bond?: number;
      spot?: number;
      discount?: number;
      soldOhm: number;
    };

export type BondChartModel = {
  bondPath: ChartPoint[];
  projection: ChartPoint[];
  spotPath: ChartPoint[];
  zones: BondChartZone[];
  floorHitSec?: number;
  onFloorSinceSec?: number;
  sold: { t: number; cumOhm: number }[];
  evenPaceNow: number;
  soldNow: number;
  yDomain: [number, number];
  hoverAt(tSec: number): BondChartHover;
};

const ZONE_SAMPLES = 300;
const SNAP_SHARE = 0.015;

/** Linear interpolation along a time-ordered path; at a jump, the later point wins. */
function valueAt(path: ChartPoint[], t: number): number | undefined {
  if (path.length === 0) return undefined;
  if (t <= path[0].t) return path[0].p;
  for (let i = path.length - 1; i >= 0; i--) {
    if (path[i].t <= t) {
      const next = path[i + 1];
      if (!next) return path[i].p;
      const span = next.t - path[i].t;
      return span > 0 ? path[i].p + (next.p - path[i].p) * ((t - path[i].t) / span) : path[i].p;
    }
  }
  return path[0].p;
}

export function buildBondChartModel(input: BondChartInput): BondChartModel {
  const { openSec, closeSec, nowSec, floor } = input;
  const purchases = [...input.purchases]
    .filter((p) => p.timeSec >= openSec && p.timeSec <= nowSec)
    .sort((a, b) => a.timeSec - b.timeSec);
  const onFloor = input.bondNow <= floor;

  // ── Bond price so far ────────────────────────────────
  const historyFrom = Math.max(openSec, input.historyFromSec ?? openSec);
  const bondPath: ChartPoint[] = [{ t: historyFrom, p: input.openPrice }];
  for (const p of purchases) {
    bondPath.push({ t: p.timeSec, p: p.pricePaid });
    if (p.priceAfter !== undefined) bondPath.push({ t: p.timeSec, p: p.priceAfter });
  }
  let onFloorSinceSec: number | undefined;
  if (onFloor) {
    // Where the line from the last point down to the unclamped price now crosses the floor.
    const last = bondPath[bondPath.length - 1];
    const drop = last.p - input.bondNowUnclamped;
    if (last.p > floor && drop > 0) {
      onFloorSinceSec = last.t + ((last.p - floor) / drop) * (nowSec - last.t);
      bondPath.push({ t: onFloorSinceSec, p: floor });
    } else {
      onFloorSinceSec = last.t;
    }
  }
  bondPath.push({ t: nowSec, p: input.bondNow });

  // ── Projection if nobody buys ────────────────────────
  const projArgs = {
    nowSec,
    priceNow: input.bondNowUnclamped,
    lastDecaySec: input.decay.lastDecaySec,
    decayLengthSec: input.decay.lengthSec,
    floor,
  };
  const hit = onFloor ? undefined : floorHitTime(projArgs);
  const floorHitSec = hit !== undefined && hit > nowSec && hit <= closeSec ? hit : undefined;
  const projection: ChartPoint[] = [{ t: nowSec, p: input.bondNow }];
  if (floorHitSec !== undefined) projection.push({ t: floorHitSec, p: floor });
  if (closeSec > nowSec) projection.push({ t: closeSec, p: projectBondPrice(projArgs, closeSec) });

  // ── Spot, only where we know it ──────────────────────
  const spotPath: ChartPoint[] = [];
  if (input.spotAtOpen !== undefined) spotPath.push({ t: openSec, p: input.spotAtOpen });
  for (const p of purchases) if (p.spot !== undefined) spotPath.push({ t: p.timeSec, p: p.spot });
  if (input.spotNow !== undefined) spotPath.push({ t: nowSec, p: input.spotNow });

  // ── Discount / premium zones between spot and bond ───
  const zones: BondChartZone[] = [];
  if (input.spotNow !== undefined && spotPath.length > 1) {
    const from = spotPath[0].t;
    const step = (nowSec - from) / ZONE_SAMPLES;
    let run: number[] = [];
    let sign: 0 | 1 | -1 = 0;
    const flush = () => {
      if (run.length > 1 && sign !== 0) {
        zones.push({
          sign,
          top: run.map((t) => ({ t, p: valueAt(spotPath, t) ?? 0 })),
          bottom: run.map((t) => ({ t, p: valueAt(bondPath, t) ?? 0 })),
        });
      }
    };
    for (let i = 0; i <= ZONE_SAMPLES && step > 0; i++) {
      const t = Math.min(from + i * step, nowSec);
      const diff = (valueAt(spotPath, t) ?? 0) - (valueAt(bondPath, t) ?? 0);
      const s = Math.abs(diff) < 1e-9 ? 0 : diff > 0 ? 1 : -1;
      if (s !== sign) {
        if (s !== 0 && sign !== 0) run.push(t); // close the old zone at the crossing sample
        flush();
        run = s === 0 ? [] : [t];
        sign = s;
      } else if (s !== 0) {
        run.push(t);
      }
    }
    flush();
  }

  // ── OHM sold vs an even pace ─────────────────────────
  const sold: { t: number; cumOhm: number }[] = [{ t: openSec, cumOhm: 0 }];
  let cum = 0;
  for (const p of purchases) {
    cum += p.payoutOhm;
    sold.push({ t: p.timeSec, cumOhm: cum });
  }
  if (input.soldOhm !== undefined && input.soldOhm > cum + 1e-9) {
    cum = input.soldOhm;
    // Unindexed sales all happened by the last purchase; otherwise the indexer is just behind.
    sold.push({ t: input.historyFromSec !== undefined ? historyFrom : nowSec, cumOhm: cum });
  }
  const duration = closeSec - openSec;
  const evenPaceNow =
    duration > 0 ? (input.capacityOhm * Math.min(nowSec - openSec, duration)) / duration : 0;
  const soldAt = (t: number) => {
    let s = 0;
    for (const p of purchases) if (p.timeSec <= t) s += p.payoutOhm;
    return s;
  };

  // ── Y domain ─────────────────────────────────────────
  const prices = [
    input.openPrice,
    floor,
    input.bondNow,
    ...purchases.flatMap((p) => [p.pricePaid, p.priceAfter ?? p.pricePaid]),
    ...spotPath.map((s) => s.p),
    ...projection.map((s) => s.p),
  ];
  const lo = Math.min(...prices);
  const hi = Math.max(...prices);
  const range = hi - lo || hi * 0.02 || 1;
  const yDomain: [number, number] = [lo - range * 0.03, hi + range * 0.08];

  const hoverAt = (tSec: number): BondChartHover => {
    const t = Math.min(Math.max(tSec, openSec), closeSec);
    const snapWithin = duration * SNAP_SHARE;
    let nearest: ChartPurchase | undefined;
    for (const p of purchases) {
      const d = Math.abs(p.timeSec - t);
      if (d <= snapWithin && (!nearest || d < Math.abs(nearest.timeSec - t))) nearest = p;
    }
    if (nearest) return { kind: "purchase", purchase: nearest };
    if (t <= nowSec) {
      const soldOhm = t >= historyFrom && input.historyFromSec !== undefined ? cum : soldAt(t);
      if (t < historyFrom) return { kind: "past", t, bond: undefined, soldOhm };
      const bond = valueAt(bondPath, t) ?? input.bondNow;
      const inSpotRange = spotPath.length > 0 && t >= spotPath[0].t;
      const spot = inSpotRange ? valueAt(spotPath, t) : undefined;
      return { kind: "past", t, bond, spot, discount: discount(bond, spot), soldOhm };
    }
    const bond = valueAt(projection, t) ?? input.bondNow;
    return {
      kind: "projected",
      t,
      bond,
      spot: input.spotNow,
      discount: discount(bond, input.spotNow),
      soldOhm: cum,
    };
  };

  return {
    bondPath,
    projection,
    spotPath,
    zones,
    floorHitSec,
    onFloorSinceSec,
    sold,
    evenPaceNow,
    soldNow: cum,
    yDomain,
    hoverAt,
  };
}
