import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHookWithProviders } from "@/test/test-utils";
import { useOhmSpotIn } from "../useOhmSpotIn";

const USDE = "0x4c9EDD5852cd905f086C759E8383e09bff1E68B3";
const read = vi.hoisted(() => ({
  data: undefined as bigint | undefined,
  error: null as Error | null,
}));

vi.mock("wagmi", () => ({
  useReadContract: () => ({ data: read.data, error: read.error, isLoading: false }),
}));

describe("useOhmSpotIn", () => {
  beforeEach(() => {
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
});
