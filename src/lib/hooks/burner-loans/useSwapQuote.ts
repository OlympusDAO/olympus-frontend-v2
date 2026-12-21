import { useQuery } from "@tanstack/react-query";
import type { Hex } from "viem";
import { useChainId, useConfig } from "wagmi";
import { simulateContract } from "@wagmi/core";
import UniswapV3QuoterV2Abi from "@/abis/UniswapV3QuoterV2";
import { getCompositesConfig } from "./composites-config";

/**
 * Live Uniswap V3 quote for a packed path. `exact: "in"` returns the output for `amount` in;
 * `exact: "out"` returns the input needed for `amount` out (its path is reversed, tokenOut
 * first). QuoterV2 isn't a view, so it's simulated.
 */
export function useSwapQuote({
  path,
  amount,
  exact,
  enabled = true,
}: {
  path?: Hex;
  amount: bigint;
  exact: "in" | "out";
  enabled?: boolean;
}) {
  const config = useConfig();
  const chainId = useChainId();
  const quoter = getCompositesConfig(chainId)?.quoter;
  const query = useQuery({
    queryKey: ["burner-loans", "swap-quote", chainId, path, amount.toString(), exact],
    enabled: enabled && !!quoter && !!path && amount > 0n,
    refetchInterval: 15_000,
    queryFn: async () => {
      const { result } = await simulateContract(config, {
        address: quoter!,
        abi: UniswapV3QuoterV2Abi,
        functionName: exact === "in" ? "quoteExactInput" : "quoteExactOutput",
        args: [path!, amount],
      });
      return result[0];
    },
  });
  return {
    quote: query.data,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}
