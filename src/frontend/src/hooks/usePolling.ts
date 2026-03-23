import { useQuery, type UseQueryOptions } from "@tanstack/react-query";

interface UsePollingOptions<T> {
  /** The query key — used by react-query for caching and deduplication */
  queryKey: string | readonly unknown[];
  /** Async function that fetches from the endpoint */
  fetcher: () => Promise<T>;
  /** Polling interval in milliseconds. Defaults to 60000 (60s). */
  interval?: number;
  /** Additional react-query options */
  options?: Omit<UseQueryOptions<T, Error>, "queryKey" | "queryFn" | "refetchInterval">;
}

interface UsePollingResult<T> {
  data: T | undefined;
  loading: boolean;
  error: Error | null;
  refetch: () => void;
}

/**
 * Hook that polls an endpoint at a fixed interval using react-query's
 * refetchInterval. Returns data, loading, and error states.
 *
 * @example
 * const { data, loading, error } = usePolling({
 *   queryKey: "agents",
 *   fetcher: api.agents,
 *   interval: 60000,
 * });
 */
export function usePolling<T>({
  queryKey,
  fetcher,
  interval = 60000,
  options,
}: UsePollingOptions<T>): UsePollingResult<T> {
  const normalizedKey = Array.isArray(queryKey) ? queryKey : [queryKey];

  const { data, isLoading, error, refetch } = useQuery<T, Error>({
    queryKey: normalizedKey,
    queryFn: fetcher,
    refetchInterval: interval,
    ...options,
  });

  return {
    data,
    loading: isLoading,
    error: error ?? null,
    refetch,
  };
}
