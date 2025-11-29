import { baseSepolia, mainnet, base } from 'viem/chains';
import type { PrivyClientConfig } from '@privy-io/react-auth';

export const privyConfig = {
  appId: import.meta.env.VITE_PRIVY_APP_ID || '',
  config: {
    loginMethods: ['email', 'wallet'],
    appearance: {
      theme: 'dark',
      accentColor: '#8B5CF6',
      // Show wallet list with logos
      showWalletLoginFirst: true,
    },
    // External wallet configuration - show all major wallets
    externalWallets: {
      // Configure WalletConnect to show all compatible wallets
      walletConnect: {
        enabled: true,
      },
      // Enable specific wallet integrations
      coinbaseWallet: {
        connectionOptions: 'smartWalletOnly', // Use smart wallet for better UX
      },
    },
    embeddedWallets: {
      createOnLogin: 'users-without-wallets',
      // Ensure embedded wallet is created for email users
      noPromptOnSignature: false,
    },
    defaultChain: baseSepolia,
    // Include mainnet and base for wallet compatibility - wallets like Rainbow/MetaMask
    // need mainnet in the namespace to connect properly via WalletConnect
    supportedChains: [baseSepolia, mainnet, base],
    // WalletConnect Cloud Project ID - required for mobile wallet connections
    // Get your own at https://cloud.walletconnect.com/
    walletConnectCloudProjectId: import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || '8e33043c7896d06b0dafe7e6d7948e90',
  } as PrivyClientConfig,
};
