// API endpoints
export const DEFILLAMA_YIELDS_URL = "https://yields.llama.fi";
export const KODIAK_API_URL = "https://backend.kodiak.finance";
export const ETHERSCAN_BASE_URL = "https://etherscan.io";

// DeFiLlama Pool IDs for yield-bearing reserves
export const DEFILLAMA_POOLS = {
  SUSDE: "66985a81-9c51-46ca-9977-42b4fe7bc6df",
  SUSDS: "d8c4eff5-c8a9-46fc-a888-057c4c668e72",
} as const;

// Map treasury asset LP names to DeFiLlama pool IDs (for fee APY lookup).
export const LP_POOL_MAP: Record<string, string> = {
  "UniswapV3 OHM-sUSDe": "6fd61a14-75c7-5b87-9eb6-598bf01d5591",
  "UniswapV3 OHM-sUSDS": "0cc155d9-0e7f-4bdd-b07e-0a09e34b9af0",
  // Current indexer label and historical label refer to the same 0.3% pool.
  "UniswapV3 0.3% WETH-OHM": "dea7e764-1c6a-4d51-bb35-5f428fc85b57",
  "UniswapV3 WETH-OHM": "dea7e764-1c6a-4d51-bb35-5f428fc85b57",
  "UniswapV3 1% WETH-OHM": "acd82191-477a-4aba-982a-21e31d0ae697",
  "UniswapV3 OHM-USDC Liquidity Pool": "56772e92-32e2-47a5-9611-1626eaf92826",
  "Camelot OHM-wETH Liquidity Pool": "d1a3947b-c4c8-4ca3-80d9-c91a5decbc9e",
};

// Map treasury tokenRecord LP names → Kodiak vault addresses (for fee APR lookup)
export const KODIAK_VAULT_MAP: Record<string, string> = {
  // Preserve the historical wrapper label alongside the current vault label.
  "Kodiak OHM-HONEY LP": "0x98bdeede9a45c28d229285d9d6e9139e9f505391",
  "Beradrome Kodiak OHM-HONEY LP": "0x98bdeede9a45c28d229285d9d6e9139e9f505391",
};

// Protocol Constants
export const COOLER_APR = 0.005; // 0.5% APR
export const EPOCH_DURATION_HOURS = 8;
export const EPOCHS_PER_WEEK = 21; // 3 per day * 7 days
