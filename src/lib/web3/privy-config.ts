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
    // WalletConnect Cloud Project ID - required for mobile wallet connections
    // Get your own at https://cloud.walletconnect.com/
    walletConnectCloudProjectId: import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || '8e33043c7896d06b0dafe7e6d7948e90',
  } as PrivyClientConfig,
};
