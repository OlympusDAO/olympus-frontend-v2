import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReserveBondMarket } from "@/lib/hooks/bonds/useReserveBondMarkets";
import { render, screen, userEvent } from "@/test/test-utils";
import { BondPurchaseCard } from "../bond-purchase-card";

const s = vi.hoisted(() => ({
  address: "0x00000000000000000000000000000000000000a1" as string | undefined,
  balance: 25_000n * 10n ** 18n,
  needsApproval: false,
  status: "idle" as string,
  error: undefined as string | undefined,
  hash: undefined as string | undefined,
  approve: vi.fn(),
  purchase: vi.fn(),
  reset: vi.fn(),
  openConnectModal: vi.fn(),
}));

vi.mock("@/lib/hooks/bonds/useBondChainId", () => ({ useBondChainId: () => 1 }));
vi.mock("wagmi", () => ({
  useAccount: () => ({ address: s.address, isConnected: !!s.address }),
}));
vi.mock("@rainbow-me/rainbowkit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@rainbow-me/rainbowkit")>()),
  useConnectModal: () => ({ openConnectModal: s.openConnectModal }),
}));
vi.mock("@/lib/hooks/useTokenBalance", () => ({
  useTokenBalance: () => ({ balance: s.address ? s.balance : undefined }),
}));
vi.mock("@/lib/hooks/bonds/useBondQuote", () => ({
  // 21.59 USDe per OHM
  useBondQuote: (_m: unknown, amountRaw?: bigint) => ({
    payoutRaw: amountRaw && amountRaw > 0n ? (amountRaw * 100n) / 2159n / 10n ** 9n : undefined,
    isLoading: false,
  }),
}));
vi.mock("@/lib/hooks/bonds/usePurchaseBond", () => ({
  usePurchaseBond: () => ({
    needsApproval: () => s.needsApproval,
    approve: s.approve,
    purchase: s.purchase,
    status: s.status,
    error: s.error,
    hash: s.hash,
    reset: s.reset,
  }),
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
  startSec: 0,
  concludesSec: 0,
  price: 21.59,
  priceUnclamped: 21.59,
  priceRaw: 0n,
  scale: 0n,
  floor: 21.28,
  capacityOhm: 860,
  soldOhm: 640,
  purchasedQuote: 0,
  maxPayoutOhm: 180,
  maxAmountInRaw: 3_886_200_000_000_000_000_000n,
  currentDebtOhm: 1000,
  decay: { lastDecaySec: 0, lengthSec: 1 },
  depositIntervalSec: 86_400,
  feeShare: 0,
} satisfies ReserveBondMarket;

async function typeAmount(value: string) {
  const input = screen.getByRole("textbox", { name: /you pay/i });
  await userEvent.clear(input);
  if (value) await userEvent.type(input, value);
}

const button = (name: RegExp) => screen.getByRole("button", { name });

describe("BondPurchaseCard", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.UTC(2026, 11, 8, 20, 40));
    Object.assign(s, {
      address: "0x00000000000000000000000000000000000000a1",
      balance: 25_000n * 10n ** 18n,
      needsApproval: false,
      status: "idle",
      error: undefined,
      hash: undefined,
    });
    s.approve.mockReset();
    s.purchase.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  it("lets people try amounts before connecting", async () => {
    s.address = undefined;
    render(<BondPurchaseCard market={market} spot={22.31} />);
    await typeAmount("1000");
    expect(screen.getByText("46.32")).toBeInTheDocument();
    expect(screen.getByText(/Dec 16, 00:00 UTC/)).toBeInTheDocument();
    expect(screen.getByText(/Your balance and bonds load once you connect/)).toBeInTheDocument();
    await userEvent.click(button(/connect wallet/i));
    expect(s.openConnectModal).toHaveBeenCalled();
  });

  it("asks for an exact approval first", async () => {
    s.needsApproval = true;
    render(<BondPurchaseCard market={market} spot={22.31} />);
    await typeAmount("1000");
    expect(screen.getByText(/1 · Approve USDe/)).toBeInTheDocument();
    await userEvent.click(button(/approve 1,000 usde/i));
    expect(s.approve).toHaveBeenCalledWith(10n ** 21n);
  });

  it("bonds with the quoted payout", async () => {
    render(<BondPurchaseCard market={market} spot={22.31} />);
    await typeAmount("1000");
    await userEvent.click(button(/^bond$/i));
    expect(s.purchase).toHaveBeenCalledWith({
      amountRaw: 10n ** 21n,
      quotePayoutRaw: 46_317_739_694n,
    });
  });

  it("waits on the wallet with the minimum payout shown", async () => {
    s.status = "confirming";
    render(<BondPurchaseCard market={market} spot={22.31} />);
    await typeAmount("1000");
    expect(button(/confirm in your wallet/i)).toBeDisabled();
    expect(screen.getByText("Minimum you'll get")).toBeInTheDocument();
    expect(screen.getByText("46.09 OHM")).toBeInTheDocument();
  });

  it("explains the per-purchase cap", async () => {
    render(<BondPurchaseCard market={market} spot={22.31} />);
    await typeAmount("5000");
    expect(
      screen.getByText(/One purchase can pay out at most 180 OHM \(3,886.20 USDe right now\)/),
    ).toBeInTheDocument();
    expect(screen.getByText(/sells its capacity 24h at a time/)).toBeInTheDocument();
    expect(screen.getByText("Capacity left")).toBeInTheDocument();
    expect(button(/^bond$/i)).toBeDisabled();
  });

  it("shows a small cap to the cent and says where it comes from", () => {
    // Sepolia market 1: 100 OHM over about 170h in 4h slices
    const small = {
      ...market,
      price: 28.5013,
      maxPayoutOhm: 2.353264173,
      maxAmountInRaw: 67_071_079_993_928_929_000n,
      depositIntervalSec: 14_400,
    };
    render(<BondPurchaseCard market={small} spot={30.0} />);
    expect(screen.getByText("2.35 OHM (67.07 USDe)")).toBeInTheDocument();
    expect(screen.getByText(/4h of capacity per purchase/)).toBeInTheDocument();
  });

  it("explains a price move and offers to retry", async () => {
    s.error = "price-moved";
    render(<BondPurchaseCard market={market} spot={22.31} />);
    await typeAmount("1000");
    expect(screen.getByText(/Someone bought just before you/)).toBeInTheDocument();
    await userEvent.click(button(/bond at the new price/i));
    expect(s.purchase).toHaveBeenCalled();
  });

  it("confirms a finished bond", async () => {
    render(<BondPurchaseCard market={market} spot={22.31} />);
    await typeAmount("1000");
    await userEvent.click(button(/^bond$/i));
    s.status = "success";
    s.hash = "0x5f02aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaae71b";
    await typeAmount("1000");
    expect(screen.getByText("Bonded 46.32 OHM")).toBeInTheDocument();
    expect(screen.getByText(/Claim it here from Dec 16, 00:00 UTC/)).toBeInTheDocument();
    await userEvent.click(button(/bond again/i));
    expect(s.reset).toHaveBeenCalled();
  });

  it("keeps the button off without an amount and says nothing", async () => {
    render(<BondPurchaseCard market={market} spot={22.31} />);
    expect(button(/^bond$/i)).toBeDisabled();
    await typeAmount("0");
    expect(button(/^bond$/i)).toBeDisabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("rejects more decimals than the token has", async () => {
    render(<BondPurchaseCard market={market} spot={22.31} />);
    await typeAmount("1.1234567890123456789");
    expect(screen.getByRole("alert")).toHaveTextContent("Too many decimals");
    expect(button(/^bond$/i)).toBeDisabled();
  });

  it("rejects more than the wallet holds", async () => {
    s.balance = 500n * 10n ** 18n;
    render(<BondPurchaseCard market={market} spot={22.31} />);
    await typeAmount("1000");
    expect(screen.getByRole("alert")).toHaveTextContent("More than your balance");
    expect(button(/^bond$/i)).toBeDisabled();
  });

  it("makes people confirm a bond priced above spot", async () => {
    render(<BondPurchaseCard market={market} spot={21.4} />);
    await typeAmount("1000");
    expect(screen.getByText(/costs 0.9% more than buying OHM at spot/)).toBeInTheDocument();
    expect(button(/bond anyway/i)).toBeDisabled();
    await userEvent.click(screen.getByRole("checkbox"));
    expect(button(/bond anyway/i)).toBeEnabled();
    await typeAmount("900");
    expect(button(/bond anyway/i)).toBeDisabled();
  });

  it("still makes people confirm when the price moved above spot", async () => {
    s.error = "price-moved";
    render(<BondPurchaseCard market={market} spot={21.4} />);
    await typeAmount("1000");
    expect(button(/bond at the new price/i)).toBeDisabled();
    await userEvent.click(screen.getByRole("checkbox"));
    expect(button(/bond at the new price/i)).toBeEnabled();
  });

  it("asks again when the reason to confirm changes", async () => {
    const { rerender } = render(<BondPurchaseCard market={market} spot={undefined} />);
    await typeAmount("1000");
    await userEvent.click(screen.getByRole("checkbox"));
    expect(button(/bond anyway/i)).toBeEnabled();
    rerender(<BondPurchaseCard market={market} spot={21.4} />);
    expect(button(/bond anyway/i)).toBeDisabled();
  });

  it("makes people confirm when spot is unknown", async () => {
    render(<BondPurchaseCard market={market} spot={undefined} />);
    await typeAmount("1000");
    expect(screen.getByText(/spot price isn't available/i)).toBeInTheDocument();
    expect(button(/bond anyway/i)).toBeDisabled();
    await userEvent.click(screen.getByRole("checkbox"));
    expect(button(/bond anyway/i)).toBeEnabled();
  });

  it("reports the payout for the chart preview", async () => {
    const onAmountChange = vi.fn();
    render(<BondPurchaseCard market={market} spot={22.31} onAmountChange={onAmountChange} />);
    await typeAmount("1000");
    expect(onAmountChange).toHaveBeenLastCalledWith(46.317739694);
  });

  it("drops the chart preview once the bond is bought", async () => {
    const onAmountChange = vi.fn();
    const { rerender } = render(
      <BondPurchaseCard market={market} spot={22.31} onAmountChange={onAmountChange} />,
    );
    await typeAmount("1000");
    s.status = "success";
    rerender(<BondPurchaseCard market={market} spot={22.31} onAmountChange={onAmountChange} />);
    expect(onAmountChange).toHaveBeenLastCalledWith(0);
  });
});
