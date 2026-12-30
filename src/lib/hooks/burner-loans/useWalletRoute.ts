import { useQuery } from "@tanstack/react-query";
import { useAccount, useBytecode, useConfig } from "wagmi";
import { getCapabilities } from "wagmi/actions";
import { useSafeContext } from "@/lib/hooks/bridge/useSafeContext";
import { walletRoute, type WalletRoute } from "./wallet-steps";

type Capabilities = { atomic?: { status?: string }; atomicBatch?: { supported?: boolean } };

/** Same rule as the bridge: wallets report the current `atomic` or the older `atomicBatch`. */
function supportsBatching(c: Capabilities | undefined): boolean {
  const status = c?.atomic?.status;
  return status === "supported" || status === "ready" || !!c?.atomicBatch?.supported;
}

/**
 * How the connected wallet should authorize Composites, and whether it's a Safe (which never
 * returns receipts). `route` is undefined until the wallet is classified; don't send until then.
 */
export function useWalletRoute(chainId: number): { route?: WalletRoute; isSafe: boolean } {
  const config = useConfig();
  const { address } = useAccount();
  const { kind } = useSafeContext(chainId);
  const { data: code, isSuccess: codeKnown } = useBytecode({
    address,
    chainId,
    query: { enabled: !!address },
  });
  const { data: canBatch, isSuccess: capsKnown } = useQuery({
    queryKey: ["burner-loans", "capabilities", address, chainId],
    enabled: !!address,
    staleTime: Infinity,
    queryFn: async () =>
      supportsBatching(
        (await getCapabilities(config, { account: address, chainId }).catch(() => undefined)) as
          | Capabilities
          | undefined,
      ),
  });
  const isSafe = kind === "safe";
  if (!address || kind === "unknown" || !codeKnown || !capsKnown) return { isSafe };
  return {
    isSafe,
    route: walletRoute({ isSafe, hasCode: !!code && code !== "0x", canBatch: !!canBatch }),
  };
}
