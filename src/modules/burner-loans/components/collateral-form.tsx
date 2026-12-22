import { useMemo, useState } from "react";
import { useLockPanelWhile } from "./panel-lock";
import { useAccount } from "wagmi";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TokenBigInput } from "@/components/ui/token-big-input";
import { useTokenAllowance } from "@/lib/hooks/useTokenAllowance";
import { useTokenBalance } from "@/lib/hooks/useTokenBalance";
import { useBurnerLoansContracts } from "@/lib/hooks/burner-loans/useBurnerLoansContracts";
import type { BurnerPosition } from "@/lib/hooks/burner-loans/useBurnerLoansPositions";
import { useWalletRoute } from "@/lib/hooks/burner-loans/useWalletRoute";
import { useTxSequence, type SequenceStep } from "@/lib/hooks/burner-loans/useTxSequence";
import { burnerCalls } from "@/lib/hooks/burner-loans/burner-calls";
import { healthFactor } from "@/lib/hooks/burner-loans/burner-math";
import { BurnerTxDialog } from "./burner-tx-dialog";
import { ProjectedPosition } from "./projected-position";
import { PriceRiskChart } from "./price-risk-chart";
import { tokenFor } from "./tokens";
import { formatAmount, formatHealth, parseAmount, toInputValue } from "../utils/format";

type Mode = "add" | "withdraw";

/** Add collateral (no price needed) or withdraw what health allows (Lens.maxWithdraw). */
export function CollateralForm({ position, now }: { position: BurnerPosition; now: number }) {
  const { market } = position;
  const { address: account } = useAccount();
  const { chainId, core, collateral: collateralAddr } = useBurnerLoansContracts();
  const { isSafe, route } = useWalletRoute(chainId);
  const { balance } = useTokenBalance(market.asset, account);
  const { allowance } = useTokenAllowance(market.asset, account, core);
  const [mode, setMode] = useState<Mode>("add");
  const [input, setInput] = useState("");
  const [open, setOpen] = useState(false);
  useLockPanelWhile(open);

  const amount = parseAmount(input, market.decimals);
  const maxWithdraw = position.debtOhm === 0n ? position.collateral : (position.maxWithdraw ?? 0n);
  const projected =
    mode === "add"
      ? position.collateral + amount
      : position.collateral - (amount > position.collateral ? position.collateral : amount);

  const validation = useMemo(() => {
    if (!account) return { label: "Connect wallet", ok: false };
    if (amount === 0n) return { label: "Enter an amount", ok: false };
    if (mode === "add" && balance !== undefined && amount > balance)
      return { label: `Not enough ${market.symbol}`, ok: false };
    if (mode === "withdraw" && amount > maxWithdraw)
      return { label: "More than you can withdraw", ok: false };
    return { label: mode === "add" ? "Add collateral" : "Withdraw", ok: true };
  }, [account, amount, mode, balance, maxWithdraw, market.symbol]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: rebuilt only on open/close
  const steps: SequenceStep[] = useMemo(() => {
    if (!account || !core || !collateralAddr) return [];
    if (mode === "withdraw") {
      return [
        {
          key: "withdraw",
          title: `Withdraw ${formatAmount(amount, market.decimals)} ${market.symbol}`,
          call: () => burnerCalls.withdraw(collateralAddr, market.asset, amount, account),
        },
      ];
    }
    return [
      {
        key: "approve",
        title: `Approve ${market.symbol}`,
        done: allowance !== undefined && allowance >= amount,
        call: () => burnerCalls.approve(market.asset, core, amount),
      },
      {
        key: "deposit",
        title: `Deposit ${formatAmount(amount, market.decimals)} ${market.symbol}`,
        call: () => burnerCalls.deposit(collateralAddr, market.asset, amount, account),
      },
    ];
  }, [open]);
  // Don't send until the wallet is classified: a Safe never returns a receipt.
  const sequence = useTxSequence(steps, { safe: isSafe, ready: !!route });

  const close = () => {
    if (sequence.isComplete) {
      setInput("");
      sequence.reset();
    }
    setOpen(false);
  };

  const health = market.prices
    ? healthFactor(projected, position.debtOhm, market.prices, market.risk)
    : undefined;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <div data-slot="burner-collateral-form" className="flex flex-col gap-4">
        <Tabs
          value={mode}
          onValueChange={(v) => {
            setMode(v as Mode);
            setInput("");
          }}
        >
          <TabsList size="sm">
            <TabsTrigger value="add">Add</TabsTrigger>
            <TabsTrigger value="withdraw">Withdraw</TabsTrigger>
          </TabsList>
        </Tabs>
        <TokenBigInput
          label={mode === "add" ? "Add collateral" : "Withdraw collateral"}
          balanceLabel={mode === "add" ? "Balance:" : "Available:"}
          token={tokenFor(market, mode === "add" ? balance : maxWithdraw)}
          value={input}
          onChange={setInput}
          onMax={() => {
            const max = mode === "add" ? balance : maxWithdraw;
            if (max !== undefined) setInput(toInputValue(max, market.decimals));
          }}
        />
        <p className="text-xs/5 text-secondary-t">
          {mode === "add"
            ? "Adding collateral raises your health and liquidation price. It doesn't change your due date."
            : `You can withdraw what's above your loan's requirement: ${formatAmount(maxWithdraw, market.decimals)} ${market.symbol} right now. Withdrawals return ${market.symbol}.`}
        </p>
        <Button
          size="lg"
          className="w-full"
          disabled={!validation.ok}
          onClick={() => setOpen(true)}
        >
          {validation.label}
        </Button>
      </div>

      <ProjectedPosition
        market={market}
        collateral={projected}
        debtOhm={position.debtOhm}
        maturity={position.maturity}
        now={now}
        fee={0n}
        emptyState={{
          title: "Nothing left deposited",
          body: `All of your ${market.symbol} goes back to your wallet.`,
        }}
      />

      <div className="lg:col-span-2">
        <PriceRiskChart
          market={market}
          collateral={projected}
          debtOhm={position.debtOhm}
          before={{ collateral: position.collateral, debtOhm: position.debtOhm }}
        />
      </div>

      <BurnerTxDialog
        open={open}
        onClose={close}
        title={mode === "add" ? "Add collateral" : "Withdraw collateral"}
        rows={[
          {
            label: mode === "add" ? "Add" : "Withdraw",
            value: `${formatAmount(amount, market.decimals)} ${market.symbol}`,
            emphasis: true,
          },
          {
            label: "Collateral after",
            value: `${formatAmount(projected, market.decimals)} ${market.symbol}`,
          },
          { label: "Health factor after", value: formatHealth(health) },
        ]}
        sequence={sequence}
        success={{
          title: mode === "add" ? "Collateral added" : "Collateral withdrawn",
          description: `You now have ${formatAmount(projected, market.decimals)} ${market.symbol} deposited.`,
        }}
      />
    </div>
  );
}
