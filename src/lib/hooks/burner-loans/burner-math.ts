/**
 * Client-side mirror of BurnerLoansRisk's health formula (olympus-v3 feat/burner-loans,
 * documentation/burner_loans.md "Health, pricing and fees"). Used to project a position
 * before it exists on-chain; existing positions are confirmed with the Debt/Collateral
 * previews, which remain the source of truth.
 *
 *   marketRequirementUsd  = ceil(debtValueUsd * 10_000 / maxLtvBps)
 *   backingRequirementUsd = ceil(debtBackingValueUsd * backingMultiplierBps / 10_000)
 *   requiredCollateralUsd = max(marketRequirementUsd, backingRequirementUsd)
 *   healthFactor          = floor(collateralValueUsd * 1e18 / requiredCollateralUsd)
 *
 * Prices use the PRICE module scale (18 decimals on mainnet). OHM has 9 decimals.
 */

export const WAD = 10n ** 18n;
export const PRICE_SCALE = 10n ** 18n;
export const OHM_UNIT = 10n ** 9n;
export const BPS = 10_000n;

export type PriceSnapshot = {
  ohmUsdPrice: bigint;
  collateralUsdPrice: bigint;
  backingPerOhmUsd: bigint;
};

export type RiskParams = {
  maxLtvBps: number;
  backingMultiplierBps: number;
  collateralDecimals: number;
};

export type BindingRule = "market" | "backing";

function ceilDiv(a: bigint, b: bigint): bigint {
  if (b === 0n) return 0n;
  return a === 0n ? 0n : (a - 1n) / b + 1n;
}

export function collateralValueUsd(collateral: bigint, prices: PriceSnapshot, risk: RiskParams) {
  return (collateral * prices.collateralUsdPrice) / 10n ** BigInt(risk.collateralDecimals);
}

/** USD of collateral required for each 1 OHM borrowed, in PRICE scale, and which rule sets it. */
export function requiredUsdPerOhm(prices: PriceSnapshot, risk: RiskParams) {
  const market = ceilDiv(prices.ohmUsdPrice * BPS, BigInt(risk.maxLtvBps));
  const backing = ceilDiv(prices.backingPerOhmUsd * BigInt(risk.backingMultiplierBps), BPS);
  return market >= backing
    ? { required: market, binding: "market" as BindingRule, market, backing }
    : { required: backing, binding: "backing" as BindingRule, market, backing };
}

export function requiredCollateralUsd(debtOhm: bigint, prices: PriceSnapshot, risk: RiskParams) {
  const debtValue = ceilDiv(debtOhm * prices.ohmUsdPrice, OHM_UNIT);
  const backingValue = ceilDiv(debtOhm * prices.backingPerOhmUsd, OHM_UNIT);
  const market = ceilDiv(debtValue * BPS, BigInt(risk.maxLtvBps));
  const backing = ceilDiv(backingValue * BigInt(risk.backingMultiplierBps), BPS);
  return market >= backing
    ? { required: market, binding: "market" as BindingRule }
    : { required: backing, binding: "backing" as BindingRule };
}

/** Health factor in WAD. Debt-free positions return undefined (contract: type(uint256).max). */
export function healthFactor(
  collateral: bigint,
  debtOhm: bigint,
  prices: PriceSnapshot,
  risk: RiskParams,
): bigint | undefined {
  if (debtOhm === 0n) return undefined;
  const { required } = requiredCollateralUsd(debtOhm, prices, risk);
  if (required === 0n) return undefined;
  return (collateralValueUsd(collateral, prices, risk) * WAD) / required;
}

/** Largest total OHM principal the collateral supports while staying at health >= 1. */
export function maxPrincipalForCollateral(
  collateral: bigint,
  prices: PriceSnapshot,
  risk: RiskParams,
): bigint {
  const { required } = requiredUsdPerOhm(prices, risk);
  if (required === 0n) return 0n;
  let principal = (collateralValueUsd(collateral, prices, risk) * OHM_UNIT) / required;
  // Per-OHM rounding can overshoot the exact requirement by a few wei; walk back until the
  // contract's own formula accepts it.
  while (principal > 0n) {
    const hf = healthFactor(collateral, principal, prices, risk);
    if (hf === undefined || hf >= WAD) break;
    principal -= 1n;
  }
  return principal;
}

/**
 * OHM price (PRICE scale) at which the market-LTV rule makes the position liquidatable.
 * Returns undefined for debt-free positions. When the backing floor already exceeds the
 * collateral, the position is unhealthy at any OHM price and `belowBackingFloor` is true.
 */
export function liquidationOhmPrice(
  collateral: bigint,
  debtOhm: bigint,
  prices: PriceSnapshot,
  risk: RiskParams,
): { price: bigint; belowBackingFloor: boolean } | undefined {
  if (debtOhm === 0n) return undefined;
  const value = collateralValueUsd(collateral, prices, risk);
  const backingRequirement = ceilDiv(
    ceilDiv(debtOhm * prices.backingPerOhmUsd, OHM_UNIT) * BigInt(risk.backingMultiplierBps),
    BPS,
  );
  const price = (value * BigInt(risk.maxLtvBps) * OHM_UNIT) / (BPS * debtOhm);
  return { price, belowBackingFloor: value < backingRequirement };
}

/** OHM price where the two rules meet: maxLtv × backingMultiplier × backing. */
export function crossoverOhmPrice(prices: PriceSnapshot, risk: RiskParams): bigint {
  return (
    (prices.backingPerOhmUsd * BigInt(risk.maxLtvBps) * BigInt(risk.backingMultiplierBps)) /
    (BPS * BPS)
  );
}

/** Whole extension terms that fit before `now + horizon`, capped at `maxTerms`. */
export function extensionOptions({
  maturity,
  now,
  termLength,
  maxMaturityHorizon,
  maxTerms = 3,
}: {
  maturity: number;
  now: number;
  termLength: number;
  maxMaturityHorizon: number;
  maxTerms?: number;
}): { terms: number; maturity: number; allowed: boolean }[] {
  const limit = now + maxMaturityHorizon;
  return Array.from({ length: maxTerms }, (_, i) => {
    const terms = i + 1;
    const next = maturity + terms * termLength;
    return { terms, maturity: next, allowed: next > now && next <= limit };
  });
}

export type LoanStatus = "healthy" | "due-soon" | "at-risk" | "liquidatable";

export const DUE_SOON_SECONDS = 7 * 24 * 60 * 60;

export function loanStatus({
  debtOhm,
  maturity,
  health,
  now,
}: {
  debtOhm: bigint;
  maturity: number;
  health: bigint | undefined;
  now: number;
}): LoanStatus | undefined {
  if (debtOhm === 0n) return undefined;
  if (now >= maturity) return "liquidatable";
  if (health !== undefined && health < WAD) return "liquidatable";
  if (maturity - now <= DUE_SOON_SECONDS) return "due-soon";
  if (health !== undefined && health < (WAD * 110n) / 100n) return "at-risk";
  return "healthy";
}

/** Adds a small buffer so a fee quote survives a utilization change before mining. */
export function withFeeBuffer(fee: bigint): bigint {
  if (fee === 0n) return 0n;
  return fee + ceilDiv(fee, 100n);
}

/** Lower bound for a swap's output after `slippageBps` (floored). */
export function minOut(amount: bigint, slippageBps: number): bigint {
  return (amount * (BPS - BigInt(slippageBps))) / BPS;
}

/** Upper bound for a swap's input after `slippageBps` (ceiled). */
export function maxIn(amount: bigint, slippageBps: number): bigint {
  return ceilDiv(amount * (BPS + BigInt(slippageBps)), BPS);
}

/**
 * OHM (9 dp) to borrow so collateral reaches `exposureBps / 10_000` × `equity` once the OHM is
 * sold for collateral at `ohmPriceInCollateral` (collateral units per OHM, 18 dp).
 */
export function borrowForExposure(
  equity: bigint,
  exposureBps: number,
  ohmPriceInCollateral: bigint,
): bigint {
  if (exposureBps <= 10_000 || ohmPriceInCollateral === 0n) return 0n;
  return (equity * BigInt(exposureBps - 10_000) * OHM_UNIT) / (BPS * ohmPriceInCollateral);
}

/** Collateral after selling `borrow` OHM at `ohmToCollateral` (collateral units per OHM) less slippage. */
export function leverageCollateral(
  collateral: bigint,
  borrow: bigint,
  ohmToCollateral: bigint,
  slippageBps: number,
): bigint {
  return collateral + minOut((borrow * ohmToCollateral) / OHM_UNIT, slippageBps);
}

/**
 * Largest extra OHM to borrow when the borrowed OHM is sold back into collateral, keeping
 * health at or above 1. Binary search: health falls monotonically as the borrow grows.
 */
export function maxLeverageBorrow({
  collateral,
  debtOhm,
  ohmToCollateral,
  slippageBps,
  prices,
  risk,
}: {
  collateral: bigint;
  debtOhm: bigint;
  ohmToCollateral: bigint;
  slippageBps: number;
  prices: PriceSnapshot;
  risk: RiskParams;
}): bigint {
  const healthy = (b: bigint) => {
    const h = healthFactor(
      leverageCollateral(collateral, b, ohmToCollateral, slippageBps),
      debtOhm + b,
      prices,
      risk,
    );
    return h === undefined || h >= WAD;
  };
  let lo = 0n;
  let hi = 10n ** 18n; // 1e9 OHM: far above any market cap
  if (!healthy(lo)) return 0n;
  while (hi - lo > 1n) {
    const mid = (lo + hi) / 2n;
    if (healthy(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

/**
 * Upper bound on a borrow fee, in collateral units, for when Previews can't quote it (the
 * collateral isn't on-chain yet). Every slope at its maximum. Unused budget is refunded.
 */
export function feeBudgetUpperBound(
  borrow: bigint,
  prices: PriceSnapshot,
  risk: RiskParams,
  fee: { baseFeeBps: number; preKinkSlopeBps: number; postKinkSlopeBps: number },
): bigint {
  const bps = BigInt(fee.baseFeeBps + fee.preKinkSlopeBps + fee.postKinkSlopeBps);
  if (bps === 0n || prices.collateralUsdPrice === 0n) return 0n;
  const valueUsd = (borrow * prices.ohmUsdPrice) / OHM_UNIT;
  const inCollateral =
    (valueUsd * 10n ** BigInt(risk.collateralDecimals)) / prices.collateralUsdPrice;
  return ceilDiv(inCollateral * bps, BPS);
}

/**
 * Fee funding and `maxFee` for a Composites borrow: the previewed fee with the same buffer the
 * plain borrow uses, the upper bound before a preview exists, nothing on a fee-free market.
 */
export function compositeFeeBudget({
  feeFree,
  previewFee,
  upperBound,
}: {
  feeFree: boolean;
  previewFee?: bigint;
  upperBound?: bigint;
}): bigint {
  if (feeFree) return 0n;
  if (previewFee !== undefined) return withFeeBuffer(previewFee);
  return upperBound ?? 0n;
}
