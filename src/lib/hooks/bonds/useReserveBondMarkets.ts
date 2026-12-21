import { useMemo } from "react";
import { type Address, erc20Abi, formatUnits } from "viem";
import { useReadContract, useReadContracts } from "wagmi";
import BondAggregatorABI from "@/abis/BondAggregator";
import BondFixedTermSDAABI from "@/abis/BondFixedTermSDA";
import BondFixedTermTellerABI from "@/abis/BondFixedTermTeller";
import { scaleMarketPrice } from "@/lib/bonds/bond-math";
import { isReserveBondOwner } from "@/lib/bonds/constants";
import { ContractName, getContractAddress } from "@/lib/contracts";
import { useBondChainId } from "@/lib/hooks/bonds/useBondChainId";
import { TOKENS, TokenName, getTokenAddress } from "@/lib/tokens";

export type ReserveBondMarket = {
  id: bigint;
  owner: Address;
  quoteToken: { address: Address; symbol: string; decimals: number };
  vestingSec: number;
  startSec: number;
  concludesSec: number;
  /** Quote tokens per OHM a buyer pays now. */
  price: number;
  /** Price now before the floor clamp, for the projection. */
  priceUnclamped: number;
  priceRaw: bigint;
  scale: bigint;
  floor: number;
  /** OHM still for sale. */
  capacityOhm: number;
  soldOhm: number;
  purchasedQuote: number;
  maxPayoutOhm: number;
  /** Most quote tokens one purchase can take right now. */
  maxAmountInRaw: bigint;
  currentDebtOhm: number;
  decay: { lastDecaySec: number; lengthSec: number };
  /** The SDA caps each purchase at this interval's share of capacity (maxPayout). */
  depositIntervalSec: number;
  /** Teller fee for our referrer, as a share (0.001 = 0.1%). */
  feeShare: number;
};

const REFRESH_MS = 12_000;
/** BondBaseTeller.FEE_DECIMALS */
const FEE_DECIMALS = 1e5;
const OHM_DECIMALS = TOKENS[TokenName.OHM].decimals;

type MarketTuple = readonly [
  Address,
  Address,
  Address,
  Address,
  boolean,
  bigint,
  bigint,
  bigint,
  bigint,
  bigint,
  bigint,
  bigint,
];

export function useReserveBondMarkets(): {
  markets: ReserveBondMarket[];
  isLoading: boolean;
  error?: Error;
  refetch(): void;
} {
  const CHAIN = useBondChainId();
  const aggregator = getContractAddress(ContractName.BOND_AGGREGATOR, CHAIN);
  const sda = getContractAddress(ContractName.BOND_FIXED_TERM_SDA, CHAIN);
  const teller = getContractAddress(ContractName.BOND_FIXED_TERM_TELLER, CHAIN);
  const referrer = getContractAddress(ContractName.DAO_TREASURY, CHAIN);
  const ohm = getTokenAddress(TokenName.OHM, CHAIN);

  const live = useReadContract({
    address: aggregator,
    abi: BondAggregatorABI,
    functionName: "liveMarketsFor",
    args: ohm ? [ohm, true] : undefined,
    chainId: CHAIN,
    query: { enabled: !!aggregator && !!ohm, refetchInterval: REFRESH_MS },
  });
  const ids = (live.data as readonly bigint[] | undefined) ?? [];

  // Stage 1: which auctioneer and who owns each live OHM-payout market.
  const stage1 = useReadContracts({
    contracts: ids.flatMap((id) => [
      {
        address: aggregator,
        abi: BondAggregatorABI,
        functionName: "getAuctioneer",
        args: [id],
        chainId: CHAIN,
      },
      {
        address: sda,
        abi: BondFixedTermSDAABI,
        functionName: "markets",
        args: [id],
        chainId: CHAIN,
      },
    ]),
    query: { enabled: ids.length > 0 && !!sda, refetchInterval: REFRESH_MS },
  });

  const candidates = useMemo(() => {
    if (!stage1.data || !sda || !ohm) return [];
    return ids.flatMap((id, i) => {
      const auctioneer = stage1.data?.[i * 2]?.result as Address | undefined;
      const market = stage1.data?.[i * 2 + 1]?.result as MarketTuple | undefined;
      if (!auctioneer || !market) return [];
      if (auctioneer.toLowerCase() !== sda.toLowerCase()) return [];
      if (market[1].toLowerCase() !== ohm.toLowerCase()) return [];
      if (!isReserveBondOwner(market[0], CHAIN)) return [];
      return [{ id, market }];
    });
  }, [ids, stage1.data, sda, ohm, CHAIN]);

  // Stage 2: everything else we need for each reserve market.
  const PER = 9;
  const stage2 = useReadContracts({
    contracts: candidates.flatMap(({ id, market }) => [
      { address: sda, abi: BondFixedTermSDAABI, functionName: "terms", args: [id], chainId: CHAIN },
      {
        address: sda,
        abi: BondFixedTermSDAABI,
        functionName: "metadata",
        args: [id],
        chainId: CHAIN,
      },
      {
        address: sda,
        abi: BondFixedTermSDAABI,
        functionName: "currentDebt",
        args: [id],
        chainId: CHAIN,
      },
      {
        address: sda,
        abi: BondFixedTermSDAABI,
        functionName: "currentControlVariable",
        args: [id],
        chainId: CHAIN,
      },
      {
        address: aggregator,
        abi: BondAggregatorABI,
        functionName: "marketPrice",
        args: [id],
        chainId: CHAIN,
      },
      {
        address: aggregator,
        abi: BondAggregatorABI,
        functionName: "maxAmountAccepted",
        args: [id, referrer],
        chainId: CHAIN,
      },
      {
        address: teller,
        abi: BondFixedTermTellerABI,
        functionName: "getFee",
        args: [referrer],
        chainId: CHAIN,
      },
      { address: market[2], abi: erc20Abi, functionName: "symbol", chainId: CHAIN },
      { address: market[2], abi: erc20Abi, functionName: "decimals", chainId: CHAIN },
    ]),
    query: { enabled: candidates.length > 0 && !!referrer, refetchInterval: REFRESH_MS },
  });

  const markets = useMemo(() => {
    if (!stage2.data) return [];
    return candidates
      .flatMap(({ id, market }, i): ReserveBondMarket[] => {
        const r = (k: number) => stage2.data?.[i * PER + k]?.result;
        // Field order on the deployed SDA:
        // terms = controlVariable, maxDebt, vesting, conclusion
        // metadata = lastTune, lastDecay, length, depositInterval, tuneInterval,
        //   tuneAdjustmentDelay, debtDecayInterval, tuneIntervalCapacity, tuneBelowCapacity, lastTuneDebt
        const terms = r(0) as readonly [bigint, bigint, number, number] | undefined;
        const meta = r(1) as
          | readonly [
              number,
              number,
              number,
              number,
              number,
              number,
              number,
              bigint,
              bigint,
              bigint,
            ]
          | undefined;
        const currentDebt = r(2) as bigint | undefined;
        const cv = r(3) as bigint | undefined;
        const priceRaw = r(4) as bigint | undefined;
        const maxIn = r(5) as bigint | undefined;
        const fee = r(6) as number | undefined;
        const symbol = r(7) as string | undefined;
        const decimals = r(8) as number | undefined;
        if (
          !terms ||
          !meta ||
          currentDebt === undefined ||
          cv === undefined ||
          priceRaw === undefined
        )
          return [];
        if (maxIn === undefined || symbol === undefined || decimals === undefined) return [];

        const [
          owner,
          ,
          quote,
          ,
          capacityInQuote,
          capacity,
          ,
          minPrice,
          maxPayout,
          sold,
          purchased,
          scale,
        ] = market;
        const toPrice = (raw: bigint) => scaleMarketPrice(raw, scale, OHM_DECIMALS, decimals);
        const price = toPrice(priceRaw);
        const ohmAmount = (raw: bigint) => Number(formatUnits(raw, OHM_DECIMALS));
        const capacityOhm = capacityInQuote
          ? price > 0
            ? Number(formatUnits(capacity, decimals)) / price
            : 0
          : ohmAmount(capacity);

        return [
          {
            id,
            owner,
            quoteToken: { address: quote, symbol, decimals },
            vestingSec: Number(terms[2]),
            startSec: Number(terms[3]) - Number(meta[2]),
            concludesSec: Number(terms[3]),
            price,
            // marketPrice = controlVariable × currentDebt / scale, before the floor clamp
            priceUnclamped: scale > 0n ? toPrice((cv * currentDebt + scale - 1n) / scale) : 0,
            priceRaw,
            scale,
            floor: toPrice(minPrice),
            capacityOhm,
            soldOhm: ohmAmount(sold),
            purchasedQuote: Number(formatUnits(purchased, decimals)),
            maxPayoutOhm: ohmAmount(maxPayout),
            maxAmountInRaw: maxIn,
            currentDebtOhm: ohmAmount(currentDebt),
            decay: { lastDecaySec: Number(meta[1]), lengthSec: Number(meta[6]) },
            depositIntervalSec: Number(meta[3]),
            feeShare: Number(fee ?? 0) / FEE_DECIMALS,
          },
        ];
      })
      .sort((a, b) => (a.id < b.id ? 1 : -1));
  }, [candidates, stage2.data]);

  return {
    markets,
    isLoading: live.isLoading || stage1.isLoading || stage2.isLoading,
    error: (live.error ?? stage1.error ?? stage2.error) || undefined,
    refetch: () => {
      live.refetch?.();
      stage1.refetch?.();
      stage2.refetch?.();
    },
  };
}
