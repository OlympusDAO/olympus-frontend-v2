import { arbitrum, mainnet, sepolia } from "viem/chains";
import { describe, expect, it } from "vitest";
import { bondChainFor, hasBondIndexer } from "@/lib/bonds/chain";

describe("bondChainFor", () => {
  it("uses Sepolia in testnet mode when the wallet is on Sepolia", () => {
    expect(bondChainFor(sepolia.id, true)).toBe(sepolia.id);
  });

  it("stays on mainnet outside testnet mode, even with the wallet on Sepolia", () => {
    expect(bondChainFor(sepolia.id, false)).toBe(mainnet.id);
  });

  it("uses mainnet for any other chain", () => {
    expect(bondChainFor(arbitrum.id, true)).toBe(mainnet.id);
    expect(bondChainFor(undefined, true)).toBe(mainnet.id);
  });
});

describe("hasBondIndexer", () => {
  it("is mainnet only", () => {
    expect(hasBondIndexer(mainnet.id)).toBe(true);
    expect(hasBondIndexer(sepolia.id)).toBe(false);
  });
});
