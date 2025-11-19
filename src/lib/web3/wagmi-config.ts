import { createConfig } from '@privy-io/wagmi';
import { http } from 'wagmi';
import { mainnet, baseSepolia } from 'wagmi/chains';

export const wagmiConfig = createConfig({
  chains: [baseSepolia, mainnet],
  transports: {
    [baseSepolia.id]: http(),
    [mainnet.id]: http(), // For ENS resolution
  },
});
