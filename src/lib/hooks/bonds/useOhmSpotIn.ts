import { type Address, formatUnits } from "viem";
import { mainnet } from "viem/chains";
import { useReadContract } from "wagmi";
import PriceV2ABI from "@/abis/PriceV2";
import { ContractName, getContractAddress } from "@/lib/contracts";
import { TokenName, getTokenAddress } from "@/lib/tokens";

/** PRICE v1.2 returns prices with 18 decimals. */
const PRICE_DECIMALS = 18;

/**
 * OHM spot in `quoteToken`, from the on-chain PRICE module. Undefined when
 * PRICE can't quote the pair (revert) or returns 0.
 */
export function useOhmSpotIn(quoteToken?: Address): { spot?: number; isLoading: boolean } {
  const price = getContractAddress(ContractName.PRICE_V2, mainnet.id);
  const ohm = getTokenAddress(TokenName.OHM, mainnet.id);
  const { data, error, isLoading } = useReadContract({
    address: price,
    abi: PriceV2ABI,
    functionName: "getPriceIn",
    args: ohm && quoteToken ? [ohm, quoteToken] : undefined,
    chainId: mainnet.id,
    query: { enabled: !!price && !!ohm && !!quoteToken, refetchInterval: 30_000, retry: 1 },
  });
  const spot =
    !error && typeof data === "bigint" && data > 0n
      ? Number(formatUnits(data, PRICE_DECIMALS))
      : undefined;
  return { spot, isLoading };
}
