import { mainnet, sepolia } from "viem/chains";

export type BondChainId = typeof mainnet.id | typeof sepolia.id;

/**
 * Reserve bonds read Sepolia only in testnet mode with the wallet on Sepolia, and mainnet
 * otherwise.
 */
export function bondChainFor(
  connectedChainId: number | undefined,
  testnetMode: boolean,
): BondChainId {
  return testnetMode && connectedChainId === sepolia.id ? sepolia.id : mainnet.id;
}

/** The indexer only covers mainnet, so Sepolia has no purchase history or charts. */
export function hasBondIndexer(chainId: number): boolean {
  return chainId === mainnet.id;
}
