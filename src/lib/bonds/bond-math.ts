import { type Address, encodePacked, formatUnits, hexToBigInt, keccak256 } from "viem";
import { BOND_SLIPPAGE_BPS, DAY_SECONDS } from "@/lib/bonds/constants";

/**
 * Convert a Bond Protocol market price (`marketPrice` / `minPrice`) into quote
 * tokens per payout token. Payout = amount * scale / price, so
 * quote-per-payout = price / scale * 10^(payoutDecimals - quoteDecimals).
 */
export function scaleMarketPrice(
  price: bigint,
  scale: bigint,
  payoutDecimals: number,
  quoteDecimals: number,
): number {
  if (scale === 0n) return 0;
  const shift = 36 + payoutDecimals - quoteDecimals;
  return Number(formatUnits((price * 10n ** BigInt(shift)) / scale, 36));
}

/** Fixed-term bonds mature at midnight UTC on or before now + vesting. */
export function claimDate(nowSec: number, vestingSec: number): number {
  return Math.floor((nowSec + vestingSec) / DAY_SECONDS) * DAY_SECONDS;
}

/**
 * Every claim date from `daysBack` days ago to `daysAhead` days out, oldest first. The Teller
 * rounds expiry down to a UTC midnight, so these are all the dates a bond in that range can have.
 */
export function recentClaimDates(nowSec: number, daysBack: number, daysAhead: number): number[] {
  const today = Math.floor(nowSec / DAY_SECONDS);
  return Array.from(
    { length: daysBack + daysAhead + 1 },
    (_, i) => (today - daysBack + i) * DAY_SECONDS,
  );
}

/** Share below spot (negative when the bond costs more than spot). */
export function discount(bondPrice: number, spot: number | undefined): number | undefined {
  if (spot === undefined || !(spot > 0)) return undefined;
  return 1 - bondPrice / spot;
}

export type ProjectionArgs = {
  nowSec: number;
  /** Price now before the floor clamp (control variable × current debt / scale). */
  priceNow: number;
  lastDecaySec: number;
  decayLengthSec: number;
  floor: number;
};

/** Debt left at time t, as a share of the market's stored total debt. */
function debtShare(args: ProjectionArgs, tSec: number): number {
  const { lastDecaySec, decayLengthSec } = args;
  if (decayLengthSec <= 0) return 0;
  return Math.max(0, (decayLengthSec - (tSec - lastDecaySec)) / decayLengthSec);
}

/**
 * Projected price at tSec if nobody buys. SDA debt decays linearly to zero
 * over the decay interval from lastDecay (BondBaseSDA.currentDebt), and price
 * is proportional to debt, floored at the market's minimum price.
 */
export function projectBondPrice(args: ProjectionArgs, tSec: number): number {
  const shareNow = debtShare(args, args.nowSec);
  if (shareNow <= 0) return args.floor;
  const p = (args.priceNow * debtShare(args, tSec)) / shareNow;
  return Math.max(args.floor, p);
}

/**
 * Price at lastDecay, before any decay. Before the first sale that's the
 * opening price. After one it isn't a real moment: each purchase moves
 * lastDecay forward by its size (BondBaseSDA._decayAndGetPrice), not to its
 * time. Undefined once the debt has fully decayed.
 */
export function priceAtLastDecay(args: ProjectionArgs): number | undefined {
  const shareNow = debtShare(args, args.nowSec);
  return shareNow > 0 ? args.priceNow / shareNow : undefined;
}

/** When the projection reaches the floor. Now if it's already there. */
export function floorHitTime(args: ProjectionArgs): number | undefined {
  const { nowSec, priceNow, floor, lastDecaySec, decayLengthSec } = args;
  if (priceNow <= floor) return nowSec;
  const shareNow = debtShare(args, nowSec);
  if (shareNow <= 0 || decayLengthSec <= 0) return undefined;
  // priceNow × (L − (t − ld)) / (L × shareNow) = floor
  return lastDecaySec + decayLengthSec - (floor * decayLengthSec * shareNow) / priceNow;
}

/** Price is proportional to debt, so a payout lifts it by payout / debt. */
export function priceAfterPurchase(priceNow: number, currentDebt: number, payout: number): number {
  if (!(currentDebt > 0)) return priceNow;
  return (priceNow * (currentDebt + payout)) / currentDebt;
}

export function minAmountOut(quote: bigint): bigint {
  return (quote * (10_000n - BOND_SLIPPAGE_BPS)) / 10_000n;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Dec 16, 00:00 UTC" */
export function formatUtc(sec: number): string {
  const d = new Date(sec * 1000);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${hh}:${mm} UTC`;
}

/** FixedTermTeller.getTokenId: keccak256(abi.encodePacked(underlying, uint48(expiry / 1 days))). */
export function bondTokenId(underlying: Address, expirySec: number): bigint {
  const dayIndex = Math.floor(expirySec / DAY_SECONDS);
  return hexToBigInt(keccak256(encodePacked(["address", "uint48"], [underlying, dayIndex])));
}
