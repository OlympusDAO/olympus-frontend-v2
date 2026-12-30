import type { Address } from "viem";
import { sepolia } from "viem/chains";

/**
 * Chain-specific pieces Composites batches need that the contracts don't expose: its swap
 * adapter, flash lender and DAI are internal immutables. Values from olympus-v3 PR #380
 * (src/scripts/env.json, checked against the deployed bytecode). Mainnet isn't deployed yet.
 */
export type CompositesConfig = {
  quoter: Address;
  flashLender: Address;
  dai: Address;
  /** Uniswap V3 fee tier every route on this chain uses. */
  poolFee: number;
};

const CONFIGS: Partial<Record<number, CompositesConfig>> = {
  [sepolia.id]: {
    quoter: "0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3",
    flashLender: "0xcb22361599C259dfe92eB858232F94E41A0685CF",
    dai: "0x0bfE78f082d6f54fb6e5c8d3797ED9b6313395Ac",
    poolFee: 3000,
  },
};

export function getCompositesConfig(chainId: number): CompositesConfig | undefined {
  return CONFIGS[chainId];
}
