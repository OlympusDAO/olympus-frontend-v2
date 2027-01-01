import { beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "@testing-library/react";
import type { Address } from "viem";
import { render, screen, userEvent } from "@/test/test-utils";
import { BridgePage } from "../bridge-page";

const WALLET_A = "0x00000000000000000000000000000000000000a1" as Address;
const WALLET_B = "0x00000000000000000000000000000000000000b1" as Address;

const state = vi.hoisted(() => ({
  address: "0x00000000000000000000000000000000000000a1" as string | undefined,
  route: { status: "available" } as Record<string, unknown>,
  feeCalls: [] as Array<{ recipientAddress?: string }>,
  nativeFee: 1000n as bigint | undefined,
  nativeBalance: 10n ** 18n,
  balanceFailed: false,
  checkingBalance: false,
  refetch: vi.fn(),
  feeError: null as Error | null,
  chainId: 1,
  walletKind: "eoa",
  isSafeApp: false,
  destinationCode: undefined as string | undefined,
}));

vi.mock("wagmi", () => ({
  useAccount: () => ({ address: state.address, isConnected: !!state.address }),
  useChainId: () => state.chainId,
  useSwitchChain: () => ({ switchChain: vi.fn() }),
  useBalance: () => ({
    data: { value: state.nativeBalance },
    isError: state.balanceFailed,
    isFetching: state.checkingBalance,
    refetch: state.refetch,
  }),
  useBytecode: ({ chainId }: { chainId: number }) => ({
    data: chainId === 1 ? undefined : state.destinationCode,
    isFetched: true,
  }),
}));
// vitest has no svgr transform, so `?react` icons can't render.
vi.mock("@/components/chain-icon.tsx", () => ({ ChainIcon: () => null }));
vi.mock("@/components/icon.tsx", () => ({ Icon: () => null }));
// number-flow's web component doesn't work in jsdom.
vi.mock("@/components/ui/number-flow.tsx", () => ({ NumberFlow: () => null }));
vi.mock("@/lib/hooks/bridge/useSafeContext", () => ({
  useSafeContext: () => ({ kind: state.walletKind, isSafeApp: state.isSafeApp }),
}));
vi.mock("../../components/bridge-safe-confirm-modal", () => ({
  BridgeSafeConfirmModal: () => <div data-testid="safe-modal" />,
}));
vi.mock("@/lib/hooks/bridge/useBridgeRoute", () => ({
  useBridgeRoute: () => state.route,
  useBridgeRoutes: () => ({}),
}));
vi.mock("@/lib/hooks/bridge/useBridgeLimits", () => ({
  useBridgeLimits: () => ({ status: "ok", isLoading: false }),
}));
vi.mock("@/lib/hooks/bridge/useEstimateBridgeFee", () => ({
  useEstimateBridgeFee: (args: { recipientAddress?: string }) => {
    state.feeCalls.push(args);
    return { nativeFee: state.nativeFee, isLoading: false, error: state.feeError };
  },
}));
vi.mock("@/lib/hooks/useTokenBalance", () => ({
  useTokenBalance: () => ({ balance: 5_000_000_000n }),
}));
vi.mock("@/lib/hooks/useTokenAllowance.tsx", () => ({
  useTokenAllowance: () => ({ allowance: 10n ** 18n }),
}));
vi.mock("@/lib/hooks/useTokenPrice.tsx", () => ({ useTokenPrice: () => ({ price: 20 }) }));
vi.mock("../../components/bridge-history", () => ({
  BridgeHistory: () => <div>history</div>,
}));
vi.mock("../../components/bridge-confirm-modal", () => ({
  BridgeConfirmModal: ({
    recipientAddress,
    sourceChainId,
    destinationChainId,
  }: {
    recipientAddress: string;
    sourceChainId: number;
    destinationChainId: number;
  }) => (
    <div data-testid="confirm-modal">
      {recipientAddress} {sourceChainId}-{destinationChainId}
    </div>
  ),
}));

function lastRecipient() {
  return state.feeCalls.at(-1)?.recipientAddress;
}

describe("BridgePage", () => {
  beforeEach(() => {
    state.address = WALLET_A;
    state.route = { status: "available" };
    state.feeCalls = [];
    state.nativeFee = 1000n;
    state.nativeBalance = 10n ** 18n;
    state.balanceFailed = false;
    state.checkingBalance = false;
    state.refetch.mockReset();
    state.feeError = null;
    state.chainId = 1;
    state.walletKind = "eoa";
    state.isSafeApp = false;
    state.destinationCode = undefined;
  });

  it.each([
    [1, "ethereum"],
    [42161, "arbitrum"],
    [8453, "base"],
    [10, "optimism"],
  ] as const)("funds only the source wallet on %s and lets it recheck the balance", async (id, slug) => {
    state.chainId = id;
    state.nativeBalance = 900n;
    const { rerender } = render(<BridgePage />);
    expect(screen.queryByText(/Get ETH on/)).not.toBeInTheDocument();
    await userEvent.type(screen.getByPlaceholderText("0.00"), "1");
    expect(screen.getByRole("button", { name: "Insufficient ETH for Fees" })).toBeDisabled();
    expect(screen.getByText(/0.0000000000000001 more ETH/)).toBeInTheDocument();
    await userEvent.click(screen.getByText(/Get ETH on/));
    const notice = screen.getByText(/Bitpont opens in a new tab/);
    expect(notice).toHaveTextContent(
      /On eligible deBridge routes, Bitpont charges 0\.40% of the input/,
    );
    expect(notice).toHaveTextContent(/Fees and gas can exceed the shortfall/);
    const links = screen.getAllByRole("link");
    const paths = ["ethereum/eth", "arbitrum/eth", "base/eth", "optimism/eth", "solana/usdc"];
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      paths
        .filter((p) => p !== `${slug}/eth`)
        .map((p) => `https://www.bitpont.com/bridge/${p}/${slug}/eth/`),
    );
    for (const link of links) expect(link).toHaveAttribute("rel", "noopener noreferrer");
    await userEvent.click(screen.getByRole("button", { name: "Refresh balance" }));
    expect(state.refetch).toHaveBeenCalledOnce();
    expect(screen.queryByTestId("confirm-modal")).not.toBeInTheDocument();
    state.nativeBalance = 1000n;
    rerender(<BridgePage />);
    expect(screen.queryByText(/Get ETH on/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bridge OHM" })).toBeEnabled();
  });

  it.each([
    { walletKind: "unknown" },
    { walletKind: "contract" },
    { walletKind: "safe" },
    { isSafeApp: true },
    { chainId: 80094 },
    { chainId: 4663 },
    { feeError: new Error("fee unavailable") },
    { balanceFailed: true },
    { checkingBalance: true },
    { route: { status: "loading" } },
    { nativeFee: undefined },
  ])("keeps funding hidden for unsupported or unverified state %o", async (overrides) => {
    Object.assign(state, overrides, { nativeBalance: 0n });
    render(<BridgePage />);
    await userEvent.type(screen.getByPlaceholderText("0.00"), "1");
    expect(screen.queryByText(/Bitpont/)).not.toBeInTheDocument();
  });

  it("sends to the new wallet after switching accounts", () => {
    const { rerender } = render(<BridgePage />);
    expect(lastRecipient()).toBe(WALLET_A);

    state.address = WALLET_B;
    rerender(<BridgePage />);
    expect(lastRecipient()).toBe(WALLET_B);
  });

  it("renders the form and history when the route is unavailable", () => {
    state.route = { status: "unavailable", reason: "unreachable" };
    render(<BridgePage />);

    expect(screen.getByRole("button", { name: "Bridge Unavailable" })).toBeDisabled();
    expect(screen.getByText("Couldn't check this route")).toBeInTheDocument();
    expect(screen.getByText("history")).toBeInTheDocument();
  });

  it("doesn't offer a confirm step that can't open when the fee can't be read", async () => {
    state.nativeFee = undefined;
    state.feeError = new Error("reverted");
    render(<BridgePage />);

    await userEvent.type(screen.getByPlaceholderText("0.00"), "1");

    expect(screen.getByRole("button", { name: "Bridge Unavailable" })).toBeDisabled();
  });

  it("closes the confirm modal when the connected account changes", async () => {
    const { rerender } = render(<BridgePage />);
    await userEvent.type(screen.getByPlaceholderText("0.00"), "1");
    await userEvent.click(screen.getByRole("button", { name: "Bridge OHM" }));
    expect(screen.getByTestId("confirm-modal")).toHaveTextContent(WALLET_A);

    state.address = WALLET_B;
    await act(async () => rerender(<BridgePage />));

    expect(screen.queryByTestId("confirm-modal")).not.toBeInTheDocument();
  });

  it.each([
    [".", "Enter Amount"],
    ["1.12345678912", "Bridge OHM"],
    ["999999", "Insufficient OHM Balance"],
  ])("doesn't throw on amount %j", async (input, label) => {
    render(<BridgePage />);
    await userEvent.type(screen.getByPlaceholderText("0.00"), input);
    expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
  });

  it("keeps the confirm modal on the route it opened for when the wallet changes network", async () => {
    const { rerender } = render(<BridgePage />);
    await userEvent.type(screen.getByPlaceholderText("0.00"), "1");
    await userEvent.click(screen.getByRole("button", { name: "Bridge OHM" }));
    expect(screen.getByTestId("confirm-modal")).toHaveTextContent("1-42161");

    state.chainId = 8453;
    await act(async () => rerender(<BridgePage />));

    expect(screen.getByTestId("confirm-modal")).toHaveTextContent("1-42161");
  });

  it("drops a custom recipient when the wallet changes", async () => {
    const { rerender } = render(<BridgePage />);
    await userEvent.click(screen.getByRole("button", { name: /Recipient/ }));
    const input = screen.getByLabelText("Recipient Address");
    await userEvent.clear(input);
    await userEvent.type(input, "0x00000000000000000000000000000000000000d1");
    await userEvent.click(screen.getByRole("button", { name: /save/i }));
    expect(lastRecipient()).toBe("0x00000000000000000000000000000000000000d1");

    state.address = WALLET_B;
    await act(async () => rerender(<BridgePage />));

    expect(lastRecipient()).toBe(WALLET_B);
  });

  it.each([
    ["1.1234567899", "1.123456789"],
    ["12x", "12"],
  ])("shows %j in the input as %j, the amount it will send", async (typed, shown) => {
    render(<BridgePage />);
    const input = screen.getByPlaceholderText("0.00");
    await userEvent.type(input, typed);
    expect(input).toHaveValue(shown);
  });

  it("opens the Safe flow for a Safe that exists on the destination", async () => {
    state.walletKind = "safe";
    state.destinationCode = "0x6080";
    render(<BridgePage />);
    await userEvent.type(screen.getByPlaceholderText("0.00"), "1");
    await userEvent.click(screen.getByRole("button", { name: "Propose in Safe" }));
    expect(screen.getByTestId("safe-modal")).toBeInTheDocument();
    expect(screen.queryByTestId("confirm-modal")).not.toBeInTheDocument();
  });

  it("makes a Safe enter a recipient when it isn't on the destination", async () => {
    state.walletKind = "safe";
    render(<BridgePage />);
    await userEvent.type(screen.getByPlaceholderText("0.00"), "1");
    expect(screen.getByRole("button", { name: "Enter a Recipient" })).toBeDisabled();
    expect(screen.getByText(/isn't deployed on Arbitrum/)).toBeInTheDocument();
  });

  it("locks the source chain inside the Safe App", async () => {
    state.walletKind = "safe";
    state.isSafeApp = true;
    state.destinationCode = "0x6080";
    render(<BridgePage />);
    await userEvent.click(screen.getByRole("button", { name: /^From/ }));
    expect(screen.queryByText("Select Source Chain")).not.toBeInTheDocument();
  });

  it("blocks while the wallet kind is unknown, rather than treating a Safe as an EOA", async () => {
    state.walletKind = "unknown";
    render(<BridgePage />);
    await userEvent.type(screen.getByPlaceholderText("0.00"), "1");
    expect(screen.getByRole("button", { name: "Checking Wallet…" })).toBeDisabled();
  });

  it("makes a generic contract wallet enter a recipient too, without code on the destination", async () => {
    state.walletKind = "contract";
    render(<BridgePage />);
    await userEvent.type(screen.getByPlaceholderText("0.00"), "1");
    expect(screen.getByRole("button", { name: "Enter a Recipient" })).toBeDisabled();
  });

  it("keeps the Safe modal open if the wallet kind flickers", async () => {
    state.walletKind = "safe";
    state.destinationCode = "0x6080";
    const { rerender } = render(<BridgePage />);
    await userEvent.type(screen.getByPlaceholderText("0.00"), "1");
    await userEvent.click(screen.getByRole("button", { name: "Propose in Safe" }));

    state.walletKind = "unknown";
    await act(async () => rerender(<BridgePage />));

    expect(screen.getByTestId("safe-modal")).toBeInTheDocument();
    expect(screen.queryByTestId("confirm-modal")).not.toBeInTheDocument();
  });
});
