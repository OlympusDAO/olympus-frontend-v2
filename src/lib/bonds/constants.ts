import type { Address } from "viem";

/**
 * Owners whose OHM-payout Bond Protocol markets count as Olympus reserve bonds.
 * Anyone can open a market paying out OHM, so never show a market whose owner
 * isn't listed here.
 */
export const RESERVE_BOND_OWNERS: readonly Address[] = [
  // DAO multisig, opens reserve bond markets via Safe batches
  "0x245cc372C84B3645Bf0Ffe6538620B04a217988B",
];

/** Max price move accepted between quote and execution, in basis points. */
export const BOND_SLIPPAGE_BPS = 50n;

export const DAY_SECONDS = 86_400;

export function isReserveBondOwner(owner: string | undefined): boolean {
  if (!owner) return false;
  const lower = owner.toLowerCase();
  return RESERVE_BOND_OWNERS.some((o) => o.toLowerCase() === lower);
}
