import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatUtc } from "@/lib/bonds/bond-math";
import { fmt, fmtDuration } from "@/lib/bonds/format";
import type { MyBond } from "@/lib/hooks/bonds/useMyBonds";
import { useClaimBonds } from "@/lib/hooks/bonds/usePurchaseBond";

/** One row per claim date; bonds bought on the same UTC day share a token and combine. */
export function MyBondsTable({
  bonds,
  claimableOhm,
  vestingOhm,
}: {
  bonds: MyBond[];
  claimableOhm: number;
  vestingOhm: number;
}) {
  const { claim, isPending } = useClaimBonds();
  const ready = bonds.filter((b) => b.claimable);
  const nowSec = Date.now() / 1000;

  return (
    <Card data-slot="my-bonds-table" className="flex flex-col gap-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h2 className="text-[16px]/[24px] font-semibold text-primary-t">Your bonds</h2>
          <span className="text-[12px]/[16px] text-secondary-t">
            Claimable {fmt(claimableOhm, 2)} OHM · Vesting {fmt(vestingOhm, 2)} OHM
          </span>
        </div>
        {ready.length >= 2 && (
          <Button size="sm" disabled={isPending} onClick={() => void claim(ready)}>
            Claim all
          </Button>
        )}
      </div>
      <table className="w-full text-[13px]/[18px]">
        <thead className="hidden sm:table-header-group">
          <tr className="border-b border-a5-b text-left text-[12px]/[16px] text-secondary-t">
            <th className="pb-2 font-normal">Amount</th>
            <th className="pb-2 font-normal">Claimable from</th>
            <th className="pb-2 font-normal">Status</th>
            <th className="pb-2 text-right font-normal">Action</th>
          </tr>
        </thead>
        <tbody>
          {bonds.map((b) => (
            <tr
              key={String(b.tokenId)}
              className="grid grid-cols-2 items-center gap-x-4 gap-y-1 border-b border-a5-b py-3 last:border-b-0 sm:table-row"
            >
              <td className="font-semibold text-primary-t tabular-nums sm:py-3">
                {fmt(b.amountOhm, 2)} OHM
              </td>
              <td className="text-right text-secondary-t sm:py-3 sm:text-left sm:text-primary-t">
                {formatUtc(b.expirySec)}
              </td>
              <td className={b.claimable ? "text-green sm:py-3" : "text-secondary-t sm:py-3"}>
                {b.claimable ? "Ready" : `In ${fmtDuration(b.expirySec - nowSec)}`}
              </td>
              <td className="text-right sm:py-3">
                <Button
                  size="sm"
                  variant={b.claimable ? "default" : "secondary"}
                  disabled={!b.claimable || isPending}
                  onClick={() => void claim([b])}
                  className="w-20"
                >
                  Claim
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
