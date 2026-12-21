import { useChainId } from "wagmi";
import { type BondChainId, bondChainFor } from "@/lib/bonds/chain";
import { isTestnetMode } from "@/lib/chains";

/** The chain the bonds page reads and writes. */
export function useBondChainId(): BondChainId {
  return bondChainFor(useChainId(), isTestnetMode);
}
