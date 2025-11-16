import { baseSepolia } from 'viem/chains';
import type { PrivyClientConfig } from '@privy-io/react-auth';

export const privyConfig = {
  appId: 'cmi122xjy02g3k00cs85flcr9',
  config: {
    loginMethods: ['email', 'wallet'],
    appearance: {
      theme: 'dark',
      accentColor: '#8B5CF6',
    },
    embeddedWallets: {
      createOnLogin: 'users-without-wallets',
    },
    defaultChain: baseSepolia,
    supportedChains: [baseSepolia],
  } as PrivyClientConfig,
};
