import { QueryClient } from '@tanstack/react-query';

const MAX_RETRIES = 2;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      refetchOnWindowFocus: false,
      // Retrying a 4xx (not found, forbidden, validation) never helps.
      retry: (failureCount, error) => !error?.isClientError && failureCount < MAX_RETRIES,
    },
    mutations: {
      retry: false,
    },
  },
});
