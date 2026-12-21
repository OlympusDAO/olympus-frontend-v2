import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHookWithProviders } from "@/test/test-utils";
import { useOhmSpotIn } from "../useOhmSpotIn";

const USDE = "0x4c9EDD5852cd905f086C759E8383e09bff1E68B3";
const read = vi.hoisted(() => ({
  chainId: 1 as number,
  data: undefined as bigint | undefined,
  error: null as Error | null,
  last: undefined as { address?: string; args?: unknown[]; chainId?: number } | undefined,
}));

vi.mock("@/lib/hooks/bonds/useBondChainId", () => ({ useBondChainId: () => read.chainId }));
vi.mock("wagmi", () => ({
  useReadContract: (cfg: { address?: string; args?: unknown[]; chainId?: number }) => {
    read.last = cfg;
    return { data: read.data, error: read.error, isLoading: false };
  },
}));

describe("useOhmSpotIn", () => {
  beforeEach(() => {
    read.chainId = 1;
    read.last = undefined;
    read.data = undefined;
    read.error = null;
  });

  it("reads OHM spot in the quote token", () => {
    read.data = 14_191_492_372_112_062_162n;
    const { result } = renderHookWithProviders(() => useOhmSpotIn(USDE));
    expect(result.current.spot).toBeCloseTo(14.1914923721, 9);
  });

  it("has no spot when PRICE reverts", () => {
    read.error = new Error("execution reverted");
    const { result } = renderHookWithProviders(() => useOhmSpotIn(USDE));
    expect(result.current.spot).toBeUndefined();
  });

  it("has no spot when PRICE returns zero", () => {
    read.data = 0n;
    const { result } = renderHookWithProviders(() => useOhmSpotIn(USDE));
    expect(result.current.spot).toBeUndefined();
  });

  it("asks Sepolia's PRICE for Sepolia OHM on Sepolia", () => {
    read.chainId = 11155111;
    read.data = 30_000_000_000_000_000_000n;
    const { result } = renderHookWithProviders(() => useOhmSpotIn(USDE));
    expect(result.current.spot).toBe(30);
    expect(read.last).toMatchObject({
      address: "0xF489F38BF8d98A5C10a030f8C16624f6764CD27A",
      args: ["0x784cA0C006b8651BAB183829A99fA46BeCe50dBc", USDE],
      chainId: 11155111,
    });
  });
});
