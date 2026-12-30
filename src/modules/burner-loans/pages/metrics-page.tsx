import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBurnerLoansMarkets } from "@/lib/hooks/burner-loans/useBurnerLoansMarkets";
import { useBurnerLoansOpenLoans } from "@/lib/hooks/burner-loans/useBurnerLoansMaturities";
import { useChainNow } from "@/lib/hooks/burner-loans/useChainNow";
import { collateralValueUsd } from "@/lib/hooks/burner-loans/burner-math";
import { formatAmount, formatOhm, formatUsd, toNumber } from "../utils/format";

const DAY = 86_400;
const HORIZON_DAYS = 90;

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card className="flex flex-col gap-1 px-6 py-5">
      <p className="text-base font-normal text-secondary-t">{label}</p>
      <p className="text-xl/[24px] font-semibold tracking-[0.2px]">{value}</p>
      {sub && <p className="text-xs text-secondary-t">{sub}</p>}
    </Card>
  );
}

/** Burner Loans metrics from live chain state: book size, capacity and the maturity wall. */
export function BurnerMetricsPage() {
  const now = useChainNow();
  const { markets, isDeployed, totalActiveDebtOhm, globalDebtCapOhm, availableCapacityOhm } =
    useBurnerLoansMarkets();
  const { loans } = useBurnerLoansOpenLoans(markets);
  const [unit, setUnit] = useState<"ohm" | "loans">("ohm");

  const collateralUsd = markets.reduce((sum, m) => {
    const deposited = loans
      .filter((l) => l.asset === m.asset)
      .reduce((s, l) => s + l.collateral, 0n);
    return m.prices ? sum + collateralValueUsd(deposited, m.prices, m.risk) : sum;
  }, 0n);
  const borrowers = new Set(loans.map((l) => l.borrower.toLowerCase())).size;

  const maturityData = useMemo(() => {
    const start = Math.floor(now / DAY) * DAY;
    const buckets = Array.from({ length: HORIZON_DAYS + 1 }, (_, i) => {
      const day = start + i * DAY;
      const row: Record<string, number | string> = {
        label: new Date(day * 1000).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          timeZone: "UTC",
        }),
      };
      for (const m of markets) row[m.symbol] = 0;
      return row;
    });
    for (const loan of loans) {
      const idx = Math.max(0, Math.floor((loan.maturity - start) / DAY));
      if (idx > HORIZON_DAYS) continue;
      const m = markets.find((x) => x.asset === loan.asset);
      if (!m) continue;
      buckets[idx][m.symbol] =
        (buckets[idx][m.symbol] as number) + (unit === "ohm" ? toNumber(loan.debtOhm, 9) : 1);
    }
    return buckets;
  }, [loans, markets, now, unit]);

  if (!isDeployed) {
    return (
      <Card className="p-10 text-center">
        <p className="font-semibold text-secondary-t">
          Burner Loans isn't live on this network yet.
        </p>
      </Card>
    );
  }

  const utilization =
    totalActiveDebtOhm !== undefined && globalDebtCapOhm
      ? Number((totalActiveDebtOhm * 1000n) / globalDebtCapOhm) / 10
      : undefined;
  const dueSoon = loans
    .filter((l) => l.maturity - now <= 7 * DAY)
    .reduce((s, l) => s + l.debtOhm, 0n);
  const colors = ["var(--yellow)", "var(--blue)", "var(--green)", "var(--purple)"];

  return (
    <div data-slot="burner-metrics-page" className="flex flex-col gap-8">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Tile
          label="OHM on loan"
          value={totalActiveDebtOhm !== undefined ? `${formatOhm(totalActiveDebtOhm, 0)} OHM` : "—"}
          sub={
            utilization !== undefined && globalDebtCapOhm
              ? `${utilization.toFixed(1)}% of the ${formatOhm(globalDebtCapOhm, 0)} cap`
              : undefined
          }
        />
        <Tile
          label="Available to borrow"
          value={
            availableCapacityOhm !== undefined ? `${formatOhm(availableCapacityOhm, 0)} OHM` : "—"
          }
        />
        <Tile
          label="Collateral"
          value={formatUsd(collateralUsd)}
          sub="At today's collateral price"
        />
        <Tile
          label="Active loans"
          value={String(loans.length)}
          sub={`${borrowers} borrower${borrowers === 1 ? "" : "s"}`}
        />
      </div>

      <Card className="flex flex-col gap-4 p-6">
        <h2 className="text-lg font-semibold">OHM on loan by market</h2>
        <div className="flex flex-col gap-4">
          {markets.map((m) => {
            const pct =
              m.config.debtCap > 0n ? Number((m.principalOhm * 1000n) / m.config.debtCap) / 10 : 0;
            return (
              <div key={m.asset} className="flex flex-col gap-2">
                <div className="flex flex-wrap justify-between gap-2 text-sm">
                  <span className="font-medium">{m.symbol}</span>
                  <span className="text-secondary-t">
                    {formatOhm(m.principalOhm, 0)} of {formatOhm(m.config.debtCap, 0)} OHM ·{" "}
                    {pct.toFixed(1)}%
                  </span>
                </div>
                <div
                  className="h-2 overflow-hidden rounded-full bg-surface-a5"
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${m.symbol} cap used`}
                >
                  <div
                    className="h-full rounded-full bg-yellow"
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
                {m.prices && (
                  <p className="text-xs text-secondary-t">
                    OHM {formatUsd(m.prices.ohmUsdPrice)} · backing{" "}
                    {formatUsd(m.prices.backingPerOhmUsd)} · {m.symbol}{" "}
                    {formatUsd(m.prices.collateralUsdPrice)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="flex flex-col gap-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Upcoming maturities</h2>
            <p className="text-sm text-secondary-t">
              Next {HORIZON_DAYS} days. {formatOhm(dueSoon, 0)} OHM is due within 7 days or already
              past due.
            </p>
          </div>
          <Tabs value={unit} onValueChange={(v) => setUnit(v as "ohm" | "loans")}>
            <TabsList size="sm">
              <TabsTrigger value="ohm">OHM</TabsTrigger>
              <TabsTrigger value="loans">Loans</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        <div className="h-55">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={maturityData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--border-a10)" />
              <XAxis
                dataKey="label"
                tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                interval={14}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                width={48}
                allowDecimals={unit === "ohm"}
              />
              <Tooltip
                cursor={{ fill: "var(--surface-a5)" }}
                formatter={(v) =>
                  unit === "ohm"
                    ? `${Number(v).toLocaleString("en-US", { maximumFractionDigits: 2 })} OHM`
                    : `${v} loans`
                }
              />
              {markets.map((m, i) => (
                <Bar
                  key={m.asset}
                  dataKey={m.symbol}
                  stackId="due"
                  fill={colors[i % colors.length]}
                  radius={[2, 2, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
        {loans.length > 0 && (
          <p className="text-xs text-secondary-t">
            {loans.length} open loan{loans.length === 1 ? "" : "s"} backed by{" "}
            {markets
              .map(
                (m) =>
                  `${formatAmount(
                    loans.filter((l) => l.asset === m.asset).reduce((s, l) => s + l.collateral, 0n),
                    m.decimals,
                    0,
                  )} ${m.symbol}`,
              )
              .join(", ")}
            .
          </p>
        )}
      </Card>
    </div>
  );
}
