import { useConnectModal } from "@rainbow-me/rainbowkit";
import { useEffect, useId, useState } from "react";
import { formatUnits } from "viem";
import { useAccount } from "wagmi";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { claimDate, discount, formatUtc, minAmountOut } from "@/lib/bonds/bond-math";
import { fmt, fmtDuration, fmtPct } from "@/lib/bonds/format";
import { useBondChainId } from "@/lib/hooks/bonds/useBondChainId";
import { useBondQuote } from "@/lib/hooks/bonds/useBondQuote";
import { usePurchaseBond } from "@/lib/hooks/bonds/usePurchaseBond";
import type { ReserveBondMarket } from "@/lib/hooks/bonds/useReserveBondMarkets";
import { useTokenBalance } from "@/lib/hooks/useTokenBalance";
import { getBlockExplorerTxUrl, handleInputNumberChange } from "@/lib/helpers";
import { parseTokenAmount } from "@/lib/utils/token-amount";
import { cn } from "@/lib/utils";

const OHM_DECIMALS = 9;

type Parsed = { kind: "empty" } | { kind: "decimals" } | { kind: "ok"; raw: bigint };

function parseAmount(value: string, decimals: number): Parsed {
  if (!value || value === ".") return { kind: "empty" };
  const fraction = value.split(".")[1] ?? "";
  if (fraction.length > decimals) return { kind: "decimals" };
  const raw = parseTokenAmount(value, decimals);
  return raw > 0n ? { kind: "ok", raw } : { kind: "empty" };
}

function Row({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: React.ReactNode;
  /** A line under the row saying what the value means. */
  hint?: string;
  className?: string;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 py-1.5 text-[13px]/[18px]">
      <dt className="text-secondary-t">{label}</dt>
      <dd className={cn("text-right font-medium text-primary-t tabular-nums", className)}>
        {value}
      </dd>
      {hint && <dd className="mt-0.5 basis-full text-xs text-tertiary-t">{hint}</dd>}
    </div>
  );
}

/** Whole OHM for big amounts, to the cent for small ones. */
const fmtOhm = (n: number) => fmt(n, n < 100 ? 2 : 0);

/** "4h", "24h", or "1h 30m" for an odd interval. */
const fmtInterval = (sec: number) => (sec % 3600 === 0 ? `${sec / 3600}h` : fmtDuration(sec));

function StepPill({
  done,
  active,
  children,
}: {
  done?: boolean;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "rounded-full border px-2.5 py-1 text-[12px]/[16px] font-medium",
        done && "border-transparent bg-green/15 text-green",
        active && "border-a20-b text-primary-t",
        !done && !active && "border-a5-b text-tertiary-t",
      )}
    >
      {children}
    </span>
  );
}

type LastPurchase = { amountRaw: bigint; payoutRaw: bigint; price: number; discount?: number };

export function BondPurchaseCard({
  market,
  spot,
  onAmountChange,
}: {
  market: ReserveBondMarket;
  spot?: number;
  onAmountChange?(payoutOhm: number): void;
}) {
  const inputId = useId();
  const ackId = useId();
  const { address, isConnected } = useAccount();
  const { openConnectModal } = useConnectModal();
  const { symbol, decimals, address: quoteAddress } = market.quoteToken;
  const chainId = useBondChainId();
  const { balance } = useTokenBalance(quoteAddress, address, chainId);
  const bond = usePurchaseBond(market);

  const [value, setValue] = useState("");
  const [ack, setAck] = useState(false);
  const [approvedHere, setApprovedHere] = useState(false);
  const [last, setLast] = useState<LastPurchase>();

  const parsed = parseAmount(value, decimals);
  const amountRaw = parsed.kind === "ok" ? parsed.raw : undefined;
  const { payoutRaw } = useBondQuote(market, amountRaw);
  const payoutOhm = payoutRaw !== undefined ? Number(formatUnits(payoutRaw, OHM_DECIMALS)) : 0;

  useEffect(() => {
    // Once bought, the card shows the result, so there's nothing left to preview.
    onAmountChange?.(bond.status === "success" ? 0 : payoutOhm);
  }, [payoutOhm, bond.status, onAmountChange]);

  const nowSec = Date.now() / 1000;
  const claimSec = claimDate(nowSec, market.vestingSec);
  const disc = discount(market.price, spot);
  const needsAck = disc === undefined || disc < 0;
  // A tick given for one reason (spot unknown) doesn't carry over to another (a premium).
  const ackReason = disc === undefined ? "no-spot" : disc < 0 ? "premium" : "none";
  useEffect(() => {
    setAck(false);
  }, [ackReason]);
  const overMax = amountRaw !== undefined && amountRaw > market.maxAmountInRaw;
  const overBalance =
    isConnected && amountRaw !== undefined && balance !== undefined && amountRaw > balance;
  const maxIn = Number(formatUnits(market.maxAmountInRaw, decimals));
  const amountLabel =
    amountRaw !== undefined ? fmt(Number(formatUnits(amountRaw, decimals)), 0) : "";

  const validationError =
    parsed.kind === "decimals"
      ? "Too many decimals"
      : overBalance && !overMax
        ? "More than your balance"
        : undefined;
  const canSubmit =
    amountRaw !== undefined &&
    payoutRaw !== undefined &&
    !overMax &&
    !overBalance &&
    !validationError;
  const needsApproval =
    isConnected && canSubmit && amountRaw !== undefined && bond.needsApproval(amountRaw);

  const onChange = (next: string) => {
    setValue(handleInputNumberChange(next));
    setAck(false);
  };

  const onMax = () => {
    if (balance === undefined) return;
    const cap = balance < market.maxAmountInRaw ? balance : market.maxAmountInRaw;
    onChange(formatUnits(cap, decimals));
  };

  const submit = () => {
    if (!canSubmit || amountRaw === undefined || payoutRaw === undefined) return;
    if (needsApproval) {
      setApprovedHere(true);
      bond.approve(amountRaw);
      return;
    }
    setLast({ amountRaw, payoutRaw, price: market.price, discount: disc });
    void bond.purchase({ amountRaw, quotePayoutRaw: payoutRaw });
  };

  const bondAgain = () => {
    bond.reset();
    setLast(undefined);
    setValue("");
    setAck(false);
  };

  // ── Bonded ─────────────────────────────────────────
  if (bond.status === "success") {
    const done = last ?? {
      amountRaw: amountRaw ?? 0n,
      payoutRaw: payoutRaw ?? 0n,
      price: market.price,
      discount: disc,
    };
    const doneOhm = Number(formatUnits(done.payoutRaw, OHM_DECIMALS));
    return (
      <Card data-slot="bond-purchase-card" className="flex flex-col gap-4 p-5">
        <div className="rounded-xl border border-green/30 bg-green/10 p-4">
          <p className="text-[18px]/[24px] font-semibold text-primary-t">
            Bonded {fmt(doneOhm, 2)} OHM
          </p>
          <p className="mt-1 text-[13px]/[18px] text-secondary-t">
            Claim it here from {formatUtc(claimSec)}. It's listed under Your bonds.
          </p>
        </div>
        <dl>
          <Row
            label="Paid"
            value={`${fmt(Number(formatUnits(done.amountRaw, decimals)), 2)} ${symbol}`}
          />
          <Row
            label="Price"
            value={`${fmt(done.price, 2)} ${symbol}${
              done.discount !== undefined
                ? ` · ${fmtPct(Math.abs(done.discount))} ${done.discount >= 0 ? "under" : "over"} spot`
                : ""
            }`}
          />
          {bond.hash && (
            <Row
              label="Transaction"
              value={
                <a
                  className="underline underline-offset-2"
                  href={getBlockExplorerTxUrl(chainId, bond.hash)}
                  target="_blank"
                  rel="noreferrer"
                >
                  {`${bond.hash.slice(0, 6)}…${bond.hash.slice(-4)}`}
                </a>
              }
            />
          )}
        </dl>
        <Button variant="secondary" size="lg" onClick={bondAgain}>
          Bond again
        </Button>
      </Card>
    );
  }

  // ── Button label and state ─────────────────────────
  let label = "Bond";
  let disabled = !canSubmit;
  if (!isConnected) {
    label = "Connect wallet";
    disabled = false;
  } else if (bond.status === "approving") {
    label = "Approving…";
    disabled = true;
  } else if (bond.status === "confirming") {
    label = "Confirm in your wallet";
    disabled = true;
  } else if (needsApproval) {
    label = `Approve ${amountLabel} ${symbol}`;
  } else if (bond.error === "price-moved") {
    label = "Bond at the new price";
  } else if (needsAck && canSubmit) {
    label = "Bond anyway";
  }
  // Applies to every send path, including the retry after a price move.
  if (isConnected && !needsApproval && needsAck && canSubmit && !ack) disabled = true;

  const showSteps = isConnected && canSubmit && (needsApproval || approvedHere);
  const confirming = bond.status === "confirming";

  // ── Note under the rows ────────────────────────────
  let note: React.ReactNode = null;
  if (!isConnected) {
    note = "You can try amounts before connecting. Your balance and bonds load once you connect.";
  } else if (overMax) {
    note = `One purchase can pay out at most ${fmtOhm(market.maxPayoutOhm)} OHM (${fmt(maxIn, 2)} ${symbol} right now). The market sells its capacity ${fmtInterval(market.depositIntervalSec)} at a time, so bond less or split it across purchases.`;
  } else if (confirming) {
    note =
      "Confirm the purchase in your wallet. If the price moves more than 0.5% first, it won't go through and nothing is spent.";
  } else if (needsApproval) {
    note = `Lets the Bond Protocol Teller take exactly ${amountLabel} ${symbol}. You approve once per amount.`;
  } else if (bond.error === "price-moved") {
    note =
      "Someone bought just before you and the price rose more than 0.5%. Your purchase didn't go through and nothing was spent. The amounts above are updated.";
  } else if (bond.error === "market-closed") {
    note = "This market just closed or sold out. Nothing was spent.";
  } else if (bond.error === "unknown") {
    note = "The purchase didn't go through. Nothing was spent. Please try again.";
  }

  return (
    <Card data-slot="bond-purchase-card" className="flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[16px]/[24px] font-semibold text-primary-t">Bond</h2>
        {showSteps && (
          <div className="flex gap-1.5">
            {approvedHere && !needsApproval ? (
              <StepPill done>✓ Approved</StepPill>
            ) : (
              <StepPill active>1 · Approve {symbol}</StepPill>
            )}
            <StepPill active={!needsApproval}>2 · Bond</StepPill>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1.5 rounded-2xl border border-a3-b bg-surface-a3 p-4 focus-within:border-a20-b focus-within:bg-transparent">
        <div className="flex items-center justify-between text-[12px]/[16px]">
          <label htmlFor={inputId} className="font-semibold text-primary-t">
            You pay
          </label>
          {isConnected && balance !== undefined && (
            <span className="flex items-center gap-2 text-secondary-t">
              Balance {fmt(Number(formatUnits(balance, decimals)), 2)} {symbol}
              <button
                type="button"
                onClick={onMax}
                className="rounded-md px-1.5 py-0.5 font-semibold text-primary-t hover:bg-surface-a5"
              >
                Max
              </button>
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <input
            id={inputId}
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-invalid={!!validationError}
            className="min-w-0 flex-1 bg-transparent text-[28px]/[36px] font-semibold text-primary-t outline-none placeholder:text-disabled-t tabular-nums"
          />
          <span className="text-[16px]/[24px] font-semibold text-primary-t">{symbol}</span>
        </div>
        {validationError && (
          <p role="alert" className="text-[12px]/[16px] text-red">
            {validationError}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1 rounded-2xl border border-a3-b p-4">
        <span className="text-[12px]/[16px] font-semibold text-primary-t">You get</span>
        <div className="flex items-center gap-3">
          <span className="flex-1 text-[28px]/[36px] font-semibold text-primary-t tabular-nums">
            {payoutRaw !== undefined ? fmt(payoutOhm, 2) : "0"}
          </span>
          <span className="text-[16px]/[24px] font-semibold text-primary-t">OHM</span>
        </div>
        {spot !== undefined && payoutOhm > 0 && (
          <span className="text-[12px]/[16px] text-secondary-t">
            Worth {fmt(payoutOhm * spot, 2)} {symbol} at spot today
          </span>
        )}
      </div>

      <dl className="flex flex-col">
        <Row
          label="Claimable from"
          value={`${formatUtc(claimSec)} (in ${fmtDuration(claimSec - nowSec)})`}
        />
        {confirming && (last?.payoutRaw ?? payoutRaw) !== undefined ? (
          <Row
            label="Minimum you'll get"
            value={`${fmt(Number(formatUnits(minAmountOut(last?.payoutRaw ?? payoutRaw ?? 0n), OHM_DECIMALS)), 2)} OHM`}
          />
        ) : bond.error === "price-moved" && last ? (
          <Row
            label="Bond price now"
            value={`${fmt(market.price, 2)} ${symbol} (was ${fmt(last.price, 2)})`}
          />
        ) : null}
        <Row
          label="Discount now"
          value={
            disc === undefined ? "—" : disc < 0 ? `${fmtPct(disc)} (above spot)` : fmtPct(disc)
          }
          className={disc !== undefined && disc < 0 ? "text-yellow" : undefined}
        />
        {needsAck && spot !== undefined && payoutOhm > 0 && (
          <Row label="Same OHM at spot" value={`${fmt(payoutOhm * spot, 2)} ${symbol}`} />
        )}
        <Row
          label="Max per purchase"
          value={`${fmtOhm(market.maxPayoutOhm)} OHM (${fmt(maxIn, 2)} ${symbol})`}
          hint={`The market sells about ${fmtInterval(market.depositIntervalSec)} of capacity per purchase. You can buy again right after.`}
        />
        {overMax && <Row label="Capacity left" value={`${fmt(market.capacityOhm, 0)} OHM`} />}
        <Row label="Fee" value={fmtPct(market.feeShare, market.feeShare === 0 ? 0 : 2)} />
        <Row label="Price can move before it lands" value="0.5% max" />
      </dl>

      {needsAck && canSubmit && isConnected && !needsApproval && !confirming && (
        <div className="flex flex-col gap-3 rounded-xl border border-yellow/30 bg-yellow/10 p-3 text-[13px]/[18px]">
          <p className="text-primary-t">
            {disc === undefined
              ? `OHM's spot price isn't available right now, so this price can't be checked against it. You wait until ${formatUtc(claimSec)} to claim.`
              : `This bond costs ${fmtPct(-disc)} more than buying OHM at spot, and you wait until ${formatUtc(claimSec)} to claim it.`}
          </p>
          <div className="flex items-center gap-2 text-primary-t">
            <Checkbox id={ackId} checked={ack} onCheckedChange={(v) => setAck(!!v)} />
            <label htmlFor={ackId}>
              {disc === undefined
                ? "I understand I can't compare this price with spot right now."
                : "I understand I'm paying above the current OHM price."}
            </label>
          </div>
        </div>
      )}

      {note && <p className="text-[13px]/[18px] text-secondary-t">{note}</p>}

      <Button
        size="lg"
        disabled={disabled}
        onClick={isConnected ? submit : () => openConnectModal?.()}
      >
        {label}
      </Button>
      <p className="text-[12px]/[16px] text-tertiary-t">
        Your OHM is held by the Bond Protocol Teller until the claim date, then you claim it here.
      </p>
    </Card>
  );
}
