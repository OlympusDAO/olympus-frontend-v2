const cacheScope = JSON.stringify([
  import.meta.env.VITE_TREASURY_SUBGRAPH_METRICS_API,
  import.meta.env.VITE_PROTOCOL_INDEXER_API,
  import.meta.env.VITE_TESTNET_MODE,
]);

// Only use for public, JSON-serializable protocol data. A reload can paint the
// last fresh result immediately while Query refreshes it in the background.
export function publicMetricQuery<T>(
  queryKey: readonly unknown[],
  staleTime: number,
  fetchData: () => Promise<T>,
) {
  const key = `pulse:v1:${cacheScope}:${JSON.stringify(queryKey)}`;
  return {
    queryKey,
    staleTime,
    initialDataUpdatedAt: 0,
    initialData: (): T | undefined => {
      try {
        const raw = sessionStorage.getItem(key);
        if (!raw) return;
        const { timestamp, data } = JSON.parse(raw);
        const age = Date.now() - timestamp;
        if (age >= 0 && age < staleTime) return data;
      } catch {
        // Storage may be disabled or contain an unreadable entry.
      }
    },
    queryFn: async () => {
      const data = await fetchData();
      try {
        sessionStorage.setItem(key, JSON.stringify({ timestamp: Date.now(), data }));
      } catch {
        // Quota and privacy settings must not prevent live updates.
      }
      return data;
    },
  };
}
