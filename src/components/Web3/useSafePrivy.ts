import { usePrivy } from '@privy-io/react-auth';

// Safe wrapper: returns minimal shape and avoids throw if Provider missing
export function useSafePrivy() {
  try {
    return usePrivy();
  } catch (e) {
    // Return a stub when provider is absent to prevent crashes
    return { ready: false, authenticated: false } as any;
  }
}
