import { useMemo, useState } from "react";
import { useAccount } from "wagmi";
import { Skeleton } from "@/components/ui/skeleton";
import { priceAtLastDecay } from "@/lib/bonds/bond-math";
import { hasBondIndexer } from "@/lib/bonds/chain";
import type { BondChartInput } from "@/lib/bonds/chart-model";
import { parseDecimal } from "@/lib/indexer/rows";
import { useBondChainId } from "@/lib/hooks/bonds/useBondChainId";
import { useBondPurchases } from "@/lib/hooks/bonds/useBondPurchases";
import { useLastReserveMarket } from "@/lib/hooks/bonds/useLastReserveMarket";
import { useMyBonds } from "@/lib/hooks/bonds/useMyBonds";
import { useOhmSpotIn } from "@/lib/hooks/bonds/useOhmSpotIn";
import {
  type ReserveBondMarket,
  useReserveBondMarkets,
} from "@/lib/hooks/bonds/useReserveBondMarkets";
import { useReserveMarketRows } from "@/lib/hooks/bonds/useReserveMarketRows";
import { BondMarketHeader } from "@/modules/ohm/components/bonds/bond-market-header";
import { BondPriceChart } from "@/modules/ohm/components/bonds/bond-price-chart";
import { BondPurchaseCard } from "@/modules/ohm/components/bonds/bond-purchase-card";
import { BondPurchasesTable } from "@/modules/ohm/components/bonds/bond-purchases-table";
import { BondsEmptyState } from "@/modules/ohm/components/bonds/bonds-empty-state";
import { MyBondsTable } from "@/modules/ohm/components/bonds/my-bonds-table";

function LiveMarket({
  market,
  markets,
  onSelect,
  myBonds,
}: {
  market: ReserveBondMarket;
  markets: ReserveBondMarket[];
  onSelect(id: bigint): void;
  /** Rendered between the chart and this market's purchases. */
  myBonds: React.ReactNode;
}) {
  const { spot } = useOhmSpotIn(market.quoteToken.address);
  const { purchases } = useBondPurchases(market.id);
  const { rows } = useReserveMarketRows();
  const indexed = hasBondIndexer(useBondChainId());
  const [previewOhm, setPreviewOhm] = useState(0);

  const row = rows.find((r) => r.marketId === String(market.id));
  const nowSec = Math.min(Date.now() / 1000, market.concludesSec);
  // biome-ignore lint/correctness/useExhaustiveDependencies: nowSec moves every render; the 12s market refetch redraws the chart
  const input = useMemo<BondChartInput>(() => {
    // Without indexed purchases, the chain can still work out the opening price, but only
    // until the first sale: each purchase moves lastDecay forward by its size, not to its time.
    const unindexed = !row && purchases.length === 0;
    const fromChain =
      !unindexed || market.soldOhm > 0
        ? undefined
        : priceAtLastDecay({
            nowSec,
            priceNow: market.priceUnclamped,
            lastDecaySec: market.decay.lastDecaySec,
            decayLengthSec: market.decay.lengthSec,
            floor: market.floor,
          });
    return {
      openSec: market.startSec,
      closeSec: market.concludesSec,
      nowSec,
      openPrice: row
        ? parseDecimal(row.initialPriceInQuoteToken)
        : (purchases[0]?.pricePaid ?? fromChain ?? market.price),
      historyUnknown: unindexed && market.soldOhm > 0,
      floor: market.floor,
      bondNow: market.price,
      bondNowUnclamped: market.priceUnclamped,
      spotNow: spot,
      purchases,
      decay: market.decay,
      capacityOhm: market.capacityOhm + market.soldOhm,
      soldOhm: market.soldOhm,
      currentDebtOhm: market.currentDebtOhm,
    };
  }, [market, row, purchases, spot]);

  return (
    <>
      <BondMarketHeader market={market} markets={markets} spot={spot} onSelect={onSelect} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="order-2 min-w-0 xl:order-1">
          <BondPriceChart
            input={input}
            quoteSymbol={market.quoteToken.symbol}
            previewPayoutOhm={previewOhm}
          />
        </div>
        <div className="order-1 xl:order-2">
          <BondPurchaseCard market={market} spot={spot} onAmountChange={setPreviewOhm} />
        </div>
      </div>
      {myBonds}
      {/* Purchases come from the indexer, so a chain without one would show none. */}
      {indexed && (
        <BondPurchasesTable purchases={purchases} quoteSymbol={market.quoteToken.symbol} />
      )}
    </>
  );
}

export function BondsPage() {
  const { address, isConnected } = useAccount();
  const { markets, isLoading } = useReserveBondMarkets();
  const { market: last } = useLastReserveMarket(markets.map((m) => m.id));
  const myBonds = useMyBonds(address);
  const [selected, setSelected] = useState<bigint>();

  const market = markets.find((m) => m.id === selected) ?? markets[0];
  const showMyBonds = isConnected && myBonds.bonds.length > 0;
  const myBondsTable = showMyBonds ? (
    <MyBondsTable
      bonds={myBonds.bonds}
      claimableOhm={myBonds.claimableOhm}
      vestingOhm={myBonds.vestingOhm}
    />
  ) : null;

  if (isLoading && !market) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-[420px] w-full" />
      </div>
    );
  }

  if (!market) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <BondsEmptyState last={last} isConnected={isConnected} />
        {myBondsTable}
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <LiveMarket market={market} markets={markets} onSelect={setSelected} myBonds={myBondsTable} />
    </div>
  );
}
