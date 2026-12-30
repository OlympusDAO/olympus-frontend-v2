import { useId, type ReactNode } from "react";
import { CheckIcon, ExternalLink, Loader2 } from "lucide-react";
import { useAccount, useChainId } from "wagmi";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { TransactionSuccessDialog } from "@/components/transaction-steps";
import type { useTxSequence } from "@/lib/hooks/burner-loans/useTxSequence";
import { getSafeQueueUrl } from "@/lib/hooks/bridge/safeService";
import { cn } from "@/lib/utils";

export type SummaryRow = { label: string; value: ReactNode; emphasis?: boolean };

/**
 * Review-and-sign dialog for a Burner Loans action: what changes, the wallet transactions
 * in order, an optional acknowledgement, and one button that sends the current step.
 */
export function BurnerTxDialog({
  open,
  onClose,
  title,
  headline,
  rows,
  notice,
  acknowledgement,
  sequence,
  success,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  headline?: { label: string; value: string; sub?: string };
  rows: SummaryRow[];
  notice?: ReactNode;
  acknowledgement?: { label: string; checked: boolean; onChange: (checked: boolean) => void };
  sequence: ReturnType<typeof useTxSequence>;
  success: { title: string; description: string };
}) {
  const ackId = useId();
  const { address } = useAccount();
  const chainId = useChainId();
  if (sequence.isProposed && address) {
    return (
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent
          data-slot="burner-tx-proposed"
          className="w-full sm:max-w-md mx-auto p-6 gap-4 !rounded-3xl"
        >
          <DialogHeader>
            <DialogTitle className="text-[20px]/[24px] font-semibold text-primary-t">
              Proposed to your Safe
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm/5 text-secondary-t">
            Your Safe's signers need to approve and execute it. Nothing changes on your loan until
            then. A new loan's due date starts when it executes.
          </p>
          <a
            href={getSafeQueueUrl(chainId, address)}
            target="_blank"
            rel="noreferrer"
            className={cn(buttonVariants({ size: "lg" }), "w-full")}
          >
            Open in Safe <ExternalLink className="size-4" />
          </a>
          <Button variant="secondary" size="lg" className="w-full" onClick={onClose}>
            Done
          </Button>
        </DialogContent>
      </Dialog>
    );
  }
  if (sequence.isComplete) {
    return (
      <TransactionSuccessDialog
        isOpen={open}
        onClose={onClose}
        title={success.title}
        description={success.description}
        steps={sequence.steps}
      />
    );
  }

  const blocked = acknowledgement ? !acknowledgement.checked : false;
  const count = sequence.steps.length;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !sequence.isBusy && onClose()}>
      <DialogContent
        data-slot="burner-tx-dialog"
        className="w-full sm:max-w-md mx-auto p-0 gap-0 !rounded-3xl max-h-[90dvh] overflow-y-auto"
      >
        <DialogHeader className="px-6 pt-6 pb-4">
          <DialogTitle className="text-[20px]/[24px] font-semibold text-primary-t">
            {title}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 px-6 pb-6">
          {headline && (
            <div className="flex flex-col gap-1 rounded-2xl bg-surface-a3 border border-a3-b p-4">
              <span className="text-xs text-secondary-t">{headline.label}</span>
              <span className="text-lg font-semibold text-primary-t">{headline.value}</span>
              {headline.sub && <span className="text-xs text-secondary-t">{headline.sub}</span>}
            </div>
          )}

          <div className="flex flex-col">
            {rows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-3 border-b border-a3-b py-2.5 text-sm last:border-b-0"
              >
                <span className="text-secondary-t">{row.label}</span>
                <span className={cn("text-right font-medium", row.emphasis && "font-semibold")}>
                  {row.value}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.06em] text-secondary-t">
              {count} transaction{count === 1 ? "" : "s"}
            </span>
            <ol className="bg-surface-a3 border border-a3-b rounded-3xl">
              {sequence.steps.map((step, index) => (
                <li key={step.number}>
                  <div className="flex items-center gap-3 p-4">
                    <span
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded-full border text-xs font-medium",
                        step.isCompleted
                          ? "text-green border-green"
                          : step.isActive
                            ? "text-primary-t border-primary-t"
                            : "text-secondary-t border-a10-b",
                      )}
                    >
                      {step.isLoading ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : step.isCompleted ? (
                        <CheckIcon className="size-3" />
                      ) : (
                        step.number
                      )}
                    </span>
                    <div className="flex flex-col">
                      <span className="text-sm/5 font-semibold text-primary-t">{step.title}</span>
                      {step.badges?.map((b) => (
                        <span key={b.label} className="text-xs text-secondary-t">
                          {b.label}
                        </span>
                      ))}
                    </div>
                  </div>
                  {index < count - 1 && <div className="border-b border-a5-b mx-4" />}
                </li>
              ))}
            </ol>
          </div>

          {notice && (
            <div className="rounded-xl bg-surface-a3 border border-a3-b p-3 text-xs/5 text-secondary-t">
              {notice}
            </div>
          )}

          {acknowledgement && (
            <div className="flex items-start gap-3 text-sm/5 text-primary-t">
              <Checkbox
                id={ackId}
                checked={acknowledgement.checked}
                onCheckedChange={(c) => acknowledgement.onChange(c === true)}
                className="mt-0.5"
              />
              <label htmlFor={ackId} className="cursor-pointer">
                {acknowledgement.label}
              </label>
            </div>
          )}

          <Button
            className="w-full"
            size="lg"
            disabled={sequence.isBusy || blocked || !sequence.current || !sequence.isReady}
            onClick={sequence.runNext}
          >
            {sequence.isBusy ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Confirm in wallet…
              </>
            ) : (
              (sequence.current?.title ?? "Done")
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
