import type { Address } from "viem";
import { mainnet, sepolia } from "viem/chains";
import type { BondChainId } from "@/lib/bonds/chain";

/**
 * Owners whose OHM-payout Bond Protocol markets count as Olympus reserve bonds, per chain.
 * Anyone can open a market paying out OHM, so never show a market whose owner
 * isn't listed here.
 */
export const RESERVE_BOND_OWNERS: Record<BondChainId, readonly Address[]> = {
  // DAO multisig, opens reserve bond markets via Safe batches
  [mainnet.id]: ["0x245cc372C84B3645Bf0Ffe6538620B04a217988B"],
  // Sepolia DAO Safe, the owner of Sepolia market 0
  [sepolia.id]: ["0x9766A436275D62138e65e715167cF850A5d1D8cf"],
};

/** Max price move accepted between quote and execution, in basis points. */
export const BOND_SLIPPAGE_BPS = 50n;

export const DAY_SECONDS = 86_400;

export function isReserveBondOwner(owner: string | undefined, chainId: BondChainId): boolean {
  if (!owner) return false;
  const lower = owner.toLowerCase();
  return RESERVE_BOND_OWNERS[chainId].some((o) => o.toLowerCase() === lower);
}
