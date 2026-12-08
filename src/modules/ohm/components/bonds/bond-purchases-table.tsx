import { mainnet } from "viem/chains";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { discount, formatUtc } from "@/lib/bonds/bond-math";
import type { ChartPurchase } from "@/lib/bonds/chart-model";
import { fmt, fmtPct } from "@/lib/bonds/format";
import { getBlockExplorerTxUrl } from "@/lib/helpers";

export function BondPurchasesTable({
  purchases,
  quoteSymbol,
}: {
  purchases: ChartPurchase[];
  quoteSymbol: string;
}) {
  const rows = [...purchases].sort((a, b) => b.timeSec - a.timeSec);
  const paid = purchases.reduce((s, p) => s + p.paidQuote, 0);
  const priced = purchases.filter((p) => p.spot !== undefined);
  const weight = priced.reduce((s, p) => s + p.payoutOhm, 0);
  const avg =
    weight > 0
      ? priced.reduce((s, p) => s + p.payoutOhm * (discount(p.pricePaid, p.spot) ?? 0), 0) / weight
      : undefined;

  return (
    <Card data-slot="bond-purchases-table" className="flex flex-col gap-3 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[16px]/[24px] font-semibold text-primary-t">
          Purchases in this market
        </h2>
        <span className="text-[12px]/[16px] text-secondary-t">
          {purchases.length === 1 ? "1 purchase" : `${purchases.length} purchases`} · {fmt(paid, 2)}{" "}
          {quoteSymbol} in
          {avg !== undefined ? ` · avg discount ${fmtPct(avg)}` : ""}
        </span>
      </div>
      {rows.length === 0 ? (
        <p className="text-[13px]/[18px] text-secondary-t">No purchases yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time (UTC)</TableHead>
                <TableHead className="text-right">Paid</TableHead>
                <TableHead className="text-right">Got</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Discount then</TableHead>
                <TableHead className="text-right">Tx</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((p) => {
                const d = discount(p.pricePaid, p.spot);
                return (
                  <TableRow key={`${p.tx}-${p.timeSec}`}>
                    <TableCell>{formatUtc(p.timeSec).replace(" UTC", "")}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmt(p.paidQuote, 2)} {quoteSymbol}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmt(p.payoutOhm, 2)} OHM
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{fmt(p.pricePaid, 2)}</TableCell>
                    <TableCell
                      className={
                        d === undefined
                          ? "text-right text-tertiary-t"
                          : d >= 0
                            ? "text-right text-green"
                            : "text-right text-orange"
                      }
                    >
                      {d === undefined ? "—" : fmtPct(d)}
                    </TableCell>
                    <TableCell className="text-right">
                      <a
                        className="underline underline-offset-2"
                        href={getBlockExplorerTxUrl(mainnet.id, p.tx)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {p.tx.slice(0, 6)}…
                      </a>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
      <p className="text-[12px]/[16px] text-tertiary-t">
        Discount then compares each price with OHM spot from PRICE at that block, not today's price.
      </p>
    </Card>
  );
}
