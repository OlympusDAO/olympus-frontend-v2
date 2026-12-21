import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BondChartInput } from "@/lib/bonds/chart-model";
import type { MyBond } from "@/lib/hooks/bonds/useMyBonds";
import type { ReserveBondMarket } from "@/lib/hooks/bonds/useReserveBondMarkets";
import { render, screen } from "@/test/test-utils";
import { BondsPage } from "../bonds-page";

const day = (d: number, h = 0, m = 0) => Date.UTC(2026, 11, d, h, m) / 1000;

const s = vi.hoisted(() => ({
  chainId: 1 as number,
  address: undefined as string | undefined,
  markets: [] as unknown[],
  bonds: [] as unknown[],
  last: undefined as unknown,
  chartInput: undefined as BondChartInput | undefined,
}));

vi.mock("@/lib/hooks/bonds/useBondChainId", () => ({ useBondChainId: () => s.chainId }));
vi.mock("wagmi", () => ({
  useAccount: () => ({ address: s.address, isConnected: !!s.address }),
}));
vi.mock("@/lib/hooks/bonds/useReserveBondMarkets", () => ({
  useReserveBondMarkets: () => ({ markets: s.markets, isLoading: false, refetch: vi.fn() }),
}));
vi.mock("@/lib/hooks/bonds/useOhmSpotIn", () => ({
  useOhmSpotIn: () => ({ spot: 22.31, isLoading: false }),
}));
vi.mock("@/lib/hooks/bonds/useBondPurchases", () => ({
  useBondPurchases: () => ({ purchases: [], isLoading: false }),
}));
vi.mock("@/lib/hooks/bonds/useReserveMarketRows", () => ({
  useReserveMarketRows: () => ({ rows: [], isLoading: false }),
}));
vi.mock("@/lib/hooks/bonds/useLastReserveMarket", () => ({
  useLastReserveMarket: () => ({ market: s.last, isLoading: false }),
}));
vi.mock("@/lib/hooks/bonds/useMyBonds", () => ({
  useMyBonds: () => {
    const bonds = s.bonds as MyBond[];
    return {
      bonds,
      claimableOhm: bonds.filter((b) => b.claimable).reduce((a, b) => a + b.amountOhm, 0),
      vestingOhm: bonds.filter((b) => !b.claimable).reduce((a, b) => a + b.amountOhm, 0),
      isLoading: false,
      addPending: vi.fn(),
      refetch: vi.fn(),
    };
  },
}));
vi.mock("@/lib/hooks/bonds/usePurchaseBond", () => ({
  useClaimBonds: () => ({ claim: vi.fn(), isPending: false }),
}));
vi.mock("@/modules/ohm/components/bonds/bond-purchase-card", () => ({
  BondPurchaseCard: () => <div data-testid="purchase-card" />,
}));
vi.mock("@/modules/ohm/components/bonds/bond-price-chart", () => ({
  BondPriceChart: ({ input }: { input: BondChartInput }) => {
    s.chartInput = input;
    return <div data-testid="price-chart" />;
  },
}));

const market = {
  id: 557n,
  owner: "0x245cc372C84B3645Bf0Ffe6538620B04a217988B",
  quoteToken: {
    address: "0x4c9EDD5852cd905f086C759E8383e09bff1E68B3",
    symbol: "USDe",
    decimals: 18,
  },
  vestingSec: 691_200,
  startSec: day(8, 9),
  concludesSec: day(9, 11),
  price: 21.59,
  priceUnclamped: 21.59,
  priceRaw: 0n,
  scale: 0n,
  floor: 21.28,
  capacityOhm: 860,
  soldOhm: 640,
  purchasedQuote: 14_100.64,
  maxPayoutOhm: 180,
  maxAmountInRaw: 0n,
  currentDebtOhm: 1000,
  decay: { lastDecaySec: 0, lengthSec: 1 },
  depositIntervalSec: 14_400,
  feeShare: 0,
} satisfies ReserveBondMarket;

const bond = (expirySec: number, amountOhm: number, claimable: boolean): MyBond => ({
  tokenId: BigInt(expirySec),
  expirySec,
  amountOhm,
  amountRaw: BigInt(Math.round(amountOhm * 1e9)),
  claimable,
});

describe("BondsPage", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.UTC(2026, 11, 8, 20, 40));
    Object.assign(s, {
      chainId: 1,
      address: undefined,
      markets: [],
      bonds: [],
      last: undefined,
      chartInput: undefined,
    });
  });
  afterEach(() => vi.useRealTimers());

  it("stays quiet with no market, no wallet and no history", () => {
    render(<BondsPage />);
    expect(screen.getByText("No bond market is open right now")).toBeInTheDocument();
    expect(screen.queryByText(/Last market/)).not.toBeInTheDocument();
    expect(screen.queryByText("Your bonds")).not.toBeInTheDocument();
    expect(screen.getByText(/Connect a wallet to see bonds/)).toBeInTheDocument();
  });

  it("shows the last market and your bonds between markets", () => {
    s.address = "0x00000000000000000000000000000000000000a1";
    s.bonds = [bond(day(4), 52.8, true), bond(day(16), 64.72, false)];
    s.last = {
      id: 556n,
      closedSec: day(9, 3, 12),
      soldOhm: 1500,
      purchasedQuote: 32_180.4,
      avgDiscount: 0.021,
      durationSec: 18 * 3600,
      soldOut: true,
      quoteSymbol: "USDe",
    };
    render(<BondsPage />);
    expect(screen.getByText("No bond market is open right now")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Last market sold out Dec 9, 03:12 UTC: 1,500 OHM for 32,180.40 USDe at an average 2.1% discount, 18h after it opened.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Your bonds")).toBeInTheDocument();
    expect(screen.getAllByText("52.80 OHM").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Dec 16, 00:00 UTC").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Ready").length).toBeGreaterThan(0);
  });

  it("shows a live market", () => {
    s.markets = [market];
    render(<BondsPage />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Pay USDe, get OHM" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Closes in/)).toBeInTheDocument();
    expect(screen.getByTestId("purchase-card")).toBeInTheDocument();
    expect(screen.getByTestId("price-chart")).toBeInTheDocument();
    expect(screen.getByText("Purchases in this market")).toBeInTheDocument();
  });

  it("leaves out the purchases table on Sepolia, which has no indexer", () => {
    s.chainId = 11155111;
    s.markets = [market];
    render(<BondsPage />);
    expect(screen.getByTestId("purchase-card")).toBeInTheDocument();
    expect(screen.queryByText("Purchases in this market")).not.toBeInTheDocument();
  });

  describe("without the indexer", () => {
    // Opened 30.00 at 09:00 with a 3-day decay; read 11h40m later
    const DECAY = 259_200;
    const unindexed = (lastDecaySec: number, soldOhm: number) => {
      const share = (DECAY - (day(8, 20, 40) - lastDecaySec)) / DECAY;
      return {
        ...market,
        price: 28.5,
        priceUnclamped: 30 * share,
        floor: 28.5,
        soldOhm,
        decay: { lastDecaySec, lengthSec: DECAY },
      };
    };

    it("works out the opening price from the chain", () => {
      s.chainId = 11155111;
      s.markets = [unindexed(day(8, 9), 0)];
      render(<BondsPage />);
      expect(s.chartInput?.openPrice).toBeCloseTo(30, 6);
      expect(s.chartInput?.historyUnknown).toBeFalsy();
    });

    it("doesn't guess at the history once someone has bought", () => {
      // A purchase moves lastDecay forward by its size, so lastDecay isn't when it happened
      s.chainId = 11155111;
      s.markets = [unindexed(day(8, 13), 2.35)];
      render(<BondsPage />);
      expect(s.chartInput?.historyUnknown).toBe(true);
    });
  });

  it("flips to the closed state when the market ends while open", () => {
    s.markets = [market];
    const { rerender } = render(<BondsPage />);
    expect(screen.getByTestId("purchase-card")).toBeInTheDocument();
    s.markets = [];
    rerender(<BondsPage />);
    expect(screen.queryByTestId("purchase-card")).not.toBeInTheDocument();
    expect(screen.getByText("No bond market is open right now")).toBeInTheDocument();
  });

  it("offers Claim all when two bonds are ready", () => {
    s.address = "0x00000000000000000000000000000000000000a1";
    s.markets = [market];
    s.bonds = [bond(day(3), 10, true), bond(day(4), 52.8, true)];
    render(<BondsPage />);
    expect(screen.getByRole("button", { name: /claim all/i })).toBeInTheDocument();
  });
});
