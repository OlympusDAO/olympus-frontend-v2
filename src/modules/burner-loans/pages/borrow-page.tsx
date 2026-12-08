import { useEffect, useMemo, useRef, useState } from "react";
import type { Address } from "viem";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Icon } from "@/components/icon";
import {
  useBurnerLoansMarkets,
  marketBorrowRoom,
} from "@/lib/hooks/burner-loans/useBurnerLoansMarkets";
import { useBurnerLoansPositions } from "@/lib/hooks/burner-loans/useBurnerLoansPositions";
import { useChainNow } from "@/lib/hooks/burner-loans/useChainNow";
import { cn } from "@/lib/utils";
import { BurnerStatsBar } from "../components/stats-bar";
import { BorrowForm } from "../components/borrow-form";
import { RepayForm } from "../components/repay-form";
import { ExtendForm } from "../components/extend-form";
import { CollateralForm } from "../components/collateral-form";
import { LoanBanner } from "../components/loan-banner";
import { YourLoans, type LoanTab } from "../components/your-loans";
import { PanelLockContext } from "../components/panel-lock";
import { useChainId } from "wagmi";

export function BurnerBorrowPage() {
  const chainId = useChainId();
  const now = useChainNow();
  const { markets, isDeployed, isLoading, availableCapacityOhm } = useBurnerLoansMarkets();
  const { positions } = useBurnerLoansPositions(markets);
  const [asset, setAsset] = useState<Address>();
  const [tab, setTab] = useState<LoanTab>("borrow");
  const panelRef = useRef<HTMLDivElement>(null);
  // True while a form's transaction dialog is open; keeps that tab mounted until it closes.
  const [locked, setLocked] = useState(false);

  // Default to the wallet's most urgent loan, else the first market.
  useEffect(() => {
    if (asset || markets.length === 0) return;
    const withDebt = positions
      .filter((p) => p.debtOhm > 0n)
      .sort((a, b) => a.maturity - b.maturity);
    setAsset(withDebt[0]?.market.asset ?? markets[0].asset);
  }, [asset, markets, positions]);

  const market = markets.find((m) => m.asset === asset) ?? markets[0];
  const position = positions.find((p) => p.market.asset === market?.asset);
  const hasDebt = (position?.debtOhm ?? 0n) > 0n;
  const hasCollateral = (position?.collateral ?? 0n) > 0n;
  const room = market ? marketBorrowRoom(market, availableCapacityOhm) : undefined;

  const select = (next: Address, nextTab: LoanTab) => {
    setAsset(next);
    setTab(nextTab);
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Tabs that need an open loan fall back to Borrow when the selected market has none.
  const activeTab: LoanTab = useMemo(() => {
    if (locked) return tab;
    if ((tab === "repay" || tab === "extend") && !hasDebt) return "borrow";
    if (tab === "collateral" && !hasCollateral) return "borrow";
    return tab;
  }, [tab, hasDebt, hasCollateral, locked]);

  if (!isDeployed) {
    return (
      <Card className="p-10 text-center">
        <p className="font-semibold text-secondary-t">
          Burner Loans isn't live on this network yet.
        </p>
      </Card>
    );
  }

  return (
    <div data-slot="burner-borrow-page">
      <LoanBanner positions={positions} now={now} onAction={select} />
      <BurnerStatsBar market={market} roomOhm={room} isLoading={isLoading} />

      {!isLoading && markets.length === 0 && (
        <Card className="mt-8 p-10 text-center">
          <p className="font-semibold text-secondary-t">No collateral markets are open yet.</p>
        </Card>
      )}

      {market && (
        <div ref={panelRef} className="scroll-mt-24">
          {!market.config.originationsEnabled && (
            <Card className="mt-8 p-6 text-center">
              <p className="font-medium text-secondary-t">
                New borrowing is paused for {market.symbol}.
              </p>
              <p className="mt-1 text-sm text-tertiary-t">
                You can still repay, add collateral and withdraw. Extensions are paused too.
              </p>
            </Card>
          )}

          <PanelLockContext.Provider value={setLocked}>
            <Tabs
              variant="primary"
              value={activeTab}
              onValueChange={(v) => v && setTab(v as LoanTab)}
              className="mt-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <TabsList variant="primary">
                  <TabsTrigger variant="primary" value="borrow">
                    {hasDebt ? "Borrow more" : "Borrow"}
                  </TabsTrigger>
                  <TabsTrigger variant="primary" value="repay" disabled={!hasDebt}>
                    Repay
                  </TabsTrigger>
                  <TabsTrigger variant="primary" value="extend" disabled={!hasDebt}>
                    Extend
                  </TabsTrigger>
                  <TabsTrigger variant="primary" value="collateral" disabled={!hasCollateral}>
                    Collateral
                  </TabsTrigger>
                </TabsList>

                {markets.length > 1 && (
                  <fieldset className="flex gap-2">
                    <legend className="sr-only">Collateral</legend>
                    {markets.map((m) => (
                      <button
                        key={m.asset}
                        type="button"
                        aria-pressed={m.asset === market.asset}
                        onClick={() => setAsset(m.asset)}
                        className={cn(
                          "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium",
                          m.asset === market.asset
                            ? "border-primary-t bg-surface-a5"
                            : "border-a5-b text-secondary-t",
                        )}
                      >
                        {m.icon && <Icon name={m.icon} className="size-4" />}
                        {m.symbol}
                      </button>
                    ))}
                  </fieldset>
                )}
              </div>

              <Card className="p-4 sm:p-6">
                <TabsContent variant="primary" value="borrow">
                  <BorrowForm
                    key={`borrow-${market.asset}`}
                    market={market}
                    position={position}
                    roomOhm={room ?? 0n}
                    now={now}
                  />
                </TabsContent>
                {position && (hasDebt || locked) && (
                  <>
                    <TabsContent variant="primary" value="repay">
                      <RepayForm
                        key={`repay-${market.asset}`}
                        position={position}
                        now={now}
                        chainId={chainId}
                      />
                    </TabsContent>
                    <TabsContent variant="primary" value="extend">
                      <ExtendForm key={`extend-${market.asset}`} position={position} now={now} />
                    </TabsContent>
                  </>
                )}
                {position && (hasCollateral || locked) && (
                  <TabsContent variant="primary" value="collateral">
                    <CollateralForm
                      key={`collateral-${market.asset}`}
                      position={position}
                      now={now}
                    />
                  </TabsContent>
                )}
              </Card>
            </Tabs>
          </PanelLockContext.Provider>
        </div>
      )}

      <YourLoans positions={positions} now={now} selectedAsset={market?.asset} onSelect={select} />
    </div>
  );
}
