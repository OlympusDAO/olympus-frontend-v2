import { formatUnits } from "viem";
import type { TokenWithBalance } from "@/lib/hooks/useToken";
import type { BurnerMarket } from "@/lib/hooks/burner-loans/useBurnerLoansMarkets";

/** TokenBigInput descriptor for a market's collateral, with the given balance shown. */
export function tokenFor(market: BurnerMarket, balance: bigint | undefined): TokenWithBalance {
  return {
    addresses: {},
    address: market.asset,
    symbol: market.symbol,
    decimals: market.decimals,
    icon: market.icon ?? "USDSColorTokenIcon",
    price: market.prices ? Number(formatUnits(market.prices.collateralUsdPrice, 18)) : 0,
    balance,
    formattedBalance: balance !== undefined ? formatUnits(balance, market.decimals) : "0",
  };
}

/** TokenBigInput descriptor for OHM, with `amount` in the balance slot (a limit or a balance). */
export function ohmToken(amount: bigint | undefined, market: BurnerMarket): TokenWithBalance {
  return {
    addresses: {},
    symbol: "OHM",
    decimals: 9,
    icon: "OHMTokenIcon",
    price: market.prices ? Number(formatUnits(market.prices.ohmUsdPrice, 18)) : 0,
    balance: amount,
    formattedBalance: amount !== undefined ? formatUnits(amount, 9) : "0",
  };
}
