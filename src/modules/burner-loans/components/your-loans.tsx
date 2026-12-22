import { Icon } from "@/components/icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { BurnerPosition } from "@/lib/hooks/burner-loans/useBurnerLoansPositions";
import { loanStatus, type LoanStatus } from "@/lib/hooks/burner-loans/burner-math";
import { cn } from "@/lib/utils";
import { healthTone } from "./projected-position";
import {
  formatAmount,
  formatDuration,
  formatHealth,
  formatOhm,
  formatShortDate,
} from "../utils/format";

export type LoanTab = "borrow" | "repay" | "extend" | "collateral";

const STATUS: Record<LoanStatus, { label: string; color: "green" | "orange" | "red" }> = {
  healthy: { label: "Healthy", color: "green" },
  "at-risk": { label: "Close to limit", color: "orange" },
  "due-soon": { label: "Due soon", color: "orange" },
  liquidatable: { label: "Can be liquidated", color: "red" },
};

function StatusBadge({ status }: { status?: LoanStatus }) {
  if (!status) return <Badge color="gray">Collateral only</Badge>;
  return <Badge color={STATUS[status].color}>{STATUS[status].label}</Badge>;
}

function DueCell({ p, now }: { p: BurnerPosition; now: number }) {
  if (p.debtOhm === 0n) return <span className="text-secondary-t">—</span>;
  const past = now >= p.maturity;
  return (
    <span className={cn(past && "text-red")}>
      {formatShortDate(p.maturity)}
      <span className="text-secondary-t">
        {" "}
        · {past ? `${formatDuration(now - p.maturity)} ago` : formatDuration(p.maturity - now)}
      </span>
    </span>
  );
}

/**
 * Bird's-eye view of the wallet's loans, one per collateral asset. Selecting a row (or one of
 * its actions) opens it in the manage panel above.
 */
export function YourLoans({
  positions,
  now,
  selectedAsset,
  onSelect,
}: {
  positions: BurnerPosition[];
  now: number;
  selectedAsset?: string;
  onSelect: (asset: BurnerPosition["market"]["asset"], tab: LoanTab) => void;
}) {
  const loans = positions.filter((p) => p.hasLoan);

  return (
    <section
      data-slot="burner-your-loans"
      className="mt-8 flex flex-col gap-4"
      aria-labelledby="your-loans"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="your-loans" className="text-lg font-semibold">
          Your loans
        </h2>
        {loans.length > 0 && (
          <span className="text-xs text-secondary-t">Select a loan to manage it above</span>
        )}
      </div>

      {loans.length === 0 ? (
        <Card className="flex flex-col items-center gap-1 px-6 py-10 text-center">
          <p className="text-sm font-semibold text-secondary-t">No loans yet</p>
          <p className="text-xs text-secondary-t">
            Loans you open show here with their due dates, one per collateral asset.
          </p>
        </Card>
      ) : (
        <>
          <Card className="hidden overflow-hidden p-2 md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Collateral</TableHead>
                  <TableHead>Debt</TableHead>
                  <TableHead>Health</TableHead>
                  <TableHead>Due</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loans.map((p) => {
                  const status = loanStatus({
                    debtOhm: p.debtOhm,
                    maturity: p.maturity,
                    health: p.health,
                    now,
                  });
                  const selected = p.market.asset === selectedAsset;
                  return (
                    <TableRow
                      key={p.market.asset}
                      onClick={() => onSelect(p.market.asset, "borrow")}
                      className={cn("cursor-pointer", selected && "bg-surface-a5")}
                      aria-selected={selected}
                    >
                      <TableCell>
                        <span className="flex items-center gap-2 font-medium">
                          {p.market.icon && <Icon name={p.market.icon} className="size-5" />}
                          {formatAmount(p.collateral, p.market.decimals)} {p.market.symbol}
                        </span>
                      </TableCell>
                      <TableCell className="font-medium">{formatOhm(p.debtOhm)} OHM</TableCell>
                      <TableCell className={cn("font-medium", healthTone(p.health))}>
                        {formatHealth(p.health)}
                      </TableCell>
                      <TableCell>
                        <DueCell p={p} now={now} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <LoanActions p={p} now={now} onSelect={onSelect} />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>

          <div className="flex flex-col gap-3 md:hidden">
            {loans.map((p) => {
              const status = loanStatus({
                debtOhm: p.debtOhm,
                maturity: p.maturity,
                health: p.health,
                now,
              });
              return (
                <Card
                  key={p.market.asset}
                  className={cn(
                    "flex flex-col gap-4 p-4",
                    p.market.asset === selectedAsset && "ring-1 ring-a10-b",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-semibold">
                      {p.market.icon && <Icon name={p.market.icon} className="size-5" />}
                      {p.market.symbol} loan
                    </span>
                    <StatusBadge status={status} />
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-xs text-secondary-t">Collateral</dt>
                      <dd className="font-medium">
                        {formatAmount(p.collateral, p.market.decimals)} {p.market.symbol}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-secondary-t">Debt</dt>
                      <dd className="font-medium">{formatOhm(p.debtOhm)} OHM</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-secondary-t">Health</dt>
                      <dd className={cn("font-medium", healthTone(p.health))}>
                        {formatHealth(p.health)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-secondary-t">Due</dt>
                      <dd className="font-medium">
                        <DueCell p={p} now={now} />
                      </dd>
                    </div>
                  </dl>
                  <div className="flex gap-2 [&>button]:flex-1">
                    <LoanActions p={p} now={now} onSelect={onSelect} />
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
      <p className="text-xs text-secondary-t">
        One loan per collateral asset. Manage opens Borrow more, Collateral, Repay and Extend.
      </p>
    </section>
  );
}

function LoanActions({
  p,
  now,
  onSelect,
}: {
  p: BurnerPosition;
  now: number;
  onSelect: (asset: BurnerPosition["market"]["asset"], tab: LoanTab) => void;
}) {
  const stop = (tab: LoanTab) => (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect(p.market.asset, tab);
  };
  if (p.debtOhm === 0n) {
    return (
      <Button size="sm" variant="secondary" onClick={stop("collateral")}>
        Withdraw
      </Button>
    );
  }
  return (
    <>
      <Button size="sm" variant="secondary" onClick={stop("repay")}>
        Repay
      </Button>
      {now < p.maturity && (
        <Button size="sm" variant="secondary" onClick={stop("extend")}>
          Extend
        </Button>
      )}
    </>
  );
}
