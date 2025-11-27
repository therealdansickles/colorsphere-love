import { createConfig } from '@privy-io/wagmi';
import { http } from 'wagmi';
import { mainnet, baseSepolia } from 'wagmi/chains';

export const wagmiConfig = createConfig({
  chains: [baseSepolia, mainnet],
  transports: {
    // Use Base's official RPC for better reliability
    [baseSepolia.id]: http('https://sepolia.base.org', {
      retryCount: 3,
      retryDelay: 1000,
    }),
    [mainnet.id]: http(), // For ENS resolution
  },
});
