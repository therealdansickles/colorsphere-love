import { usePrivy as usePrivyBase } from '@privy-io/react-auth';

// Safe wrapper: if PrivyProvider is missing, return no-op defaults
export function useSafePrivy(): Partial<ReturnType<typeof usePrivyBase>> & {
  ready: boolean;
  authenticated: boolean;
  login: () => void;
  logout: () => void;
} {
  try {
    return usePrivyBase();
  } catch (e) {
    return {
      ready: true,
      authenticated: false,
      login: () => console.warn('[Privy] login called without provider'),
      logout: () => console.warn('[Privy] logout called without provider'),
      user: undefined,
    } as any;
  }
}
