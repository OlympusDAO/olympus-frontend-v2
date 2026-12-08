import { useEffect, useState } from "react";
import { useBlock } from "wagmi";

/**
 * Current chain time in seconds. Maturity and liquidation are judged against block time, which
 * can differ from the browser clock (and does on a time-warped fork), so due-date states
 * read the latest block and tick forward locally between polls.
 */
export function useChainNow(): number {
  const { data: block } = useBlock({ query: { refetchInterval: 30_000 } });
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    if (!block) return;
    const fetchedAt = Date.now();
    setOffset(0);
    const id = setInterval(() => setOffset(Math.floor((Date.now() - fetchedAt) / 1000)), 15_000);
    return () => clearInterval(id);
  }, [block]);

  const base = block ? Number(block.timestamp) : Math.floor(Date.now() / 1000);
  return base + offset;
}
