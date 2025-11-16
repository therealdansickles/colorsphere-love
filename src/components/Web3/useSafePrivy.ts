import { usePrivy } from '@privy-io/react-auth';

// Now that PrivyProvider is properly set up, just re-export the hook
export function useSafePrivy() {
  return usePrivy();
}
