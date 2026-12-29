import { formatEther } from "viem";
import { arbitrum, base, mainnet, optimism } from "@/lib/chains";
import type { BridgeChain } from "../utils/constants";

// Markets are fixed and always fund the OHM sender's chain, never the OHM recipient.
const markets = [
  { id: mainnet.id, slug: "ethereum", label: "ETH on Ethereum" },
  { id: arbitrum.id, slug: "arbitrum", label: "ETH on Arbitrum" },
  { id: base.id, slug: "base", label: "ETH on Base" },
  { id: optimism.id, slug: "optimism", label: "ETH on Optimism" },
] as const;

export function BridgeFeeFunding({
  chain,
  shortfall,
  checking,
  failed,
  onRefresh,
}: {
  chain: BridgeChain;
  shortfall: bigint;
  checking: boolean;
  failed: boolean;
  onRefresh: () => void;
}) {
  const target = markets.find((m) => m.id === chain.chainId);
  if (!target || chain.nativeCurrencySymbol !== "ETH") return null;
  const sources: { path: string; label: string }[] = markets
    .filter((m) => m.id !== target.id)
    .map((m) => ({ path: `${m.slug}/eth`, label: m.label }));
  sources.push({ path: "solana/usdc", label: "USDC on Solana" });

  return (
    <div className="space-y-2 text-xs text-secondary-t">
      <p aria-live="polite">
        {failed ? (
          "Could not refresh the ETH balance."
        ) : (
          <>
            Your connected wallet needs {formatEther(shortfall)} more ETH on {chain.name} for the
            estimated bridge fee, plus gas.
          </>
        )}{" "}
        <button type="button" className="underline" disabled={checking} onClick={onRefresh}>
          {checking ? "Checking balance…" : "Refresh balance"}
        </button>
      </p>
      {!failed && !checking && (
        <details>
          <summary className="cursor-pointer">Get ETH on {chain.name} from another network</summary>
          <p className="my-2">
            Bitpont opens in a new tab. On eligible deBridge routes, Bitpont charges 0.40% of the
            input. Fees and gas can exceed the shortfall. Use your connected wallet on {chain.name}
            as the recipient. Check the address and quote before signing.
          </p>
          <div className="flex flex-wrap gap-3">
            {sources.map(({ path, label }) => (
              <a
                key={path}
                className="underline"
                aria-label={`Send ${label} for ETH on ${chain.name} via Bitpont (new tab)`}
                target="_blank"
                rel="noopener noreferrer"
                href={`https://www.bitpont.com/bridge/${path}/${target.slug}/eth/`}
              >
                {label}
              </a>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
