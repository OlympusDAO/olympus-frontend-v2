import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHookWithProviders } from "@/test/test-utils";
import { useReserveBondMarkets } from "../useReserveBondMarkets";

const SDA = "0x007F7A1cb838A872515c8ebd16bE4b14Ef43a222";
const OHM = "0x64aa3364F17a4D01c6f1751Fd97C2BD3D7e7f1D5";
const USDE = "0x4c9EDD5852cd905f086C759E8383e09bff1E68B3";
const DAO_MS = "0x245cc372C84B3645Bf0Ffe6538620B04a217988B";
const STRANGER = "0x000000000000000000000000000000000000dEaD";

type Market = { owner: string; auctioneer: string; payoutToken: string };

const SEPOLIA_SDA = "0x8f0D5B3bD97fd8411E8B646436B10d1d6ad82c6C";
const SEPOLIA_AGGREGATOR = "0xB801e93b6EDd128Cab823DAb75248f66b47C1Df4";
const SEPOLIA_OHM = "0x784cA0C006b8651BAB183829A99fA46BeCe50dBc";
const SEPOLIA_SAFE = "0x9766A436275D62138e65e715167cF850A5d1D8cf";

const chain = vi.hoisted(() => ({
  id: 1 as number,
  liveIds: [] as bigint[],
  markets: {} as Record<string, Market>,
  reads: [] as { address?: string; functionName: string; chainId?: number }[],
}));

vi.mock("@/lib/hooks/bonds/useBondChainId", () => ({ useBondChainId: () => chain.id }));

function call(fn: string, args: readonly unknown[] = []): unknown {
  const id = String(args[0]);
  const m = chain.markets[id];
  switch (fn) {
    case "liveMarketsFor":
      return chain.liveIds;
    case "getAuctioneer":
      return m.auctioneer;
    case "markets":
      // owner, payoutToken, quoteToken, callbackAddr, capacityInQuote, capacity,
      // totalDebt, minPrice, maxPayout, sold, purchased, scale
      return [
        m.owner,
        m.payoutToken,
        USDE,
        "0x0000000000000000000000000000000000000000",
        false,
        860_000_000_000n,
        1_000_000_000_000n,
        21_280_000_000_000_000_000_000_000_000_000_000_000n,
        200_000_000_000n,
        640_000_000_000n,
        14_100_640_000_000_000_000_000n,
        10n ** 27n,
      ];
    case "terms":
      // controlVariable, maxDebt, vesting, conclusion (deployed SDA v3 layout)
      return [1n, 0n, 691_200, 1_765_278_000];
    case "metadata":
      // lastTune, lastDecay, length, depositInterval, tuneInterval, tuneAdjustmentDelay,
      // debtDecayInterval, tuneIntervalCapacity, tuneBelowCapacity, lastTuneDebt
      return [0, 1_765_226_400, 93_600, 14_400, 86_400, 21_600, 259_200, 0n, 0n, 0n];
    case "currentDebt":
      return 1_000_000_000_000n;
    case "currentControlVariable":
      // marketPrice = cv × currentDebt / scale
      return 21_590_000_000_000_000_000_000_000_000_000_000_000n * 10n ** 15n;
    case "marketPrice":
      return 21_590_000_000_000_000_000_000_000_000_000_000_000n;
    case "maxAmountAccepted":
      return 3_886_200_000_000_000_000_000n;
    case "getFee":
      return 0;
    case "symbol":
      return "USDe";
    case "decimals":
      return 18;
    default:
      throw new Error(`unexpected call ${fn}`);
  }
}

vi.mock("wagmi", () => ({
  useReadContract: (cfg: {
    address?: string;
    functionName: string;
    args?: unknown[];
    chainId?: number;
    query?: { enabled?: boolean };
  }) => {
    if (cfg.query?.enabled === false) return { data: undefined, isLoading: false };
    chain.reads.push(cfg);
    return { data: call(cfg.functionName, cfg.args), isLoading: false };
  },
  useReadContracts: (cfg: {
    contracts: { address?: string; functionName: string; args?: unknown[]; chainId?: number }[];
    query?: { enabled?: boolean };
  }) => {
    if (cfg.query?.enabled === false || cfg.contracts.length === 0) {
      return { data: undefined, isLoading: false };
    }
    chain.reads.push(...cfg.contracts);
    return {
      data: cfg.contracts.map((c) => ({ status: "success", result: call(c.functionName, c.args) })),
      isLoading: false,
    };
  },
}));

describe("useReserveBondMarkets", () => {
  beforeEach(() => {
    chain.id = 1;
    chain.liveIds = [];
    chain.markets = {};
    chain.reads = [];
  });

  it("returns no markets when none are live", () => {
    const { result } = renderHookWithProviders(() => useReserveBondMarkets());
    expect(result.current.markets).toEqual([]);
  });

  it("keeps the DAO market and drops one opened by anyone else", () => {
    chain.liveIds = [557n, 558n];
    chain.markets = {
      "557": { owner: DAO_MS, auctioneer: SDA, payoutToken: OHM },
      "558": { owner: STRANGER, auctioneer: SDA, payoutToken: OHM },
    };
    const { result } = renderHookWithProviders(() => useReserveBondMarkets());
    expect(result.current.markets.map((m) => m.id)).toEqual([557n]);
    const m = result.current.markets[0];
    expect(m.price).toBe(21.59);
    expect(m.floor).toBe(21.28);
    expect(m.priceUnclamped).toBe(21.59);
    expect(m.currentDebtOhm).toBe(1000);
    expect(m.quoteToken).toEqual({ address: USDE, symbol: "USDe", decimals: 18 });
    expect(m.capacityOhm).toBe(860);
    expect(m.soldOhm).toBe(640);
    expect(m.maxPayoutOhm).toBe(200);
    expect(m.vestingSec).toBe(691_200);
    expect(m.concludesSec).toBe(1_765_278_000);
    expect(m.startSec).toBe(1_765_278_000 - 93_600);
    expect(m.decay).toEqual({ lastDecaySec: 1_765_226_400, lengthSec: 259_200 });
    expect(m.depositIntervalSec).toBe(14_400);
    expect(m.feeShare).toBe(0);
  });

  it("drops markets on other auctioneers", () => {
    chain.liveIds = [9n];
    chain.markets = { "9": { owner: DAO_MS, auctioneer: STRANGER, payoutToken: OHM } };
    const { result } = renderHookWithProviders(() => useReserveBondMarkets());
    expect(result.current.markets).toEqual([]);
  });

  it("reads the Sepolia deployment on Sepolia and keeps the Sepolia Safe's market", () => {
    chain.id = 11155111;
    chain.liveIds = [0n, 1n];
    chain.markets = {
      "0": { owner: SEPOLIA_SAFE, auctioneer: SEPOLIA_SDA, payoutToken: SEPOLIA_OHM },
      "1": { owner: DAO_MS, auctioneer: SEPOLIA_SDA, payoutToken: SEPOLIA_OHM },
    };
    const { result } = renderHookWithProviders(() => useReserveBondMarkets());
    expect(result.current.markets.map((m) => m.id)).toEqual([0n]);
    expect(chain.reads.find((r) => r.functionName === "liveMarketsFor")?.address).toBe(
      SEPOLIA_AGGREGATOR,
    );
    expect(chain.reads.every((r) => r.chainId === 11155111)).toBe(true);
  });
});
