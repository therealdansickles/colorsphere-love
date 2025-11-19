import { useAccount, usePublicClient } from 'wagmi';
import { useQuery } from '@tanstack/react-query';
import { normalize } from 'viem/ens';

/**
 * Hook to fetch ENS name owned by the connected wallet
 * Uses reverse resolution to get the primary ENS name
 */
export function useENSName() {
  const { address } = useAccount();
  const publicClient = usePublicClient({ chainId: 1 }); // ENS is on mainnet

  const { data: ensName, isLoading } = useQuery({
    queryKey: ['ensName', address],
    queryFn: async () => {
      if (!address || !publicClient) return null;
      try {
        const name = await publicClient.getEnsName({ address });
        return name;
      } catch (error) {
        console.error('Error fetching ENS name:', error);
        return null;
      }
    },
    enabled: !!address && !!publicClient,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  return {
    ensName,
    isLoading,
    hasENS: !!ensName,
  };
}

/**
 * Hook to check if a phrase matches an ENS name owned by the wallet
 * Returns pricing info for the phrase
 */
export function useENSPricing(phrase: string) {
  const { ensName, isLoading: isLoadingENS } = useENSName();

  // Normalize phrase to ENS-comparable format
  const normalizedPhrase = phrase.trim().toLowerCase();

  // Check if the phrase matches the user's ENS name (without .eth suffix)
  const ensNameWithoutSuffix = ensName?.replace('.eth', '').toLowerCase();
  const isENSOwner = ensNameWithoutSuffix === normalizedPhrase;

  // ENS owners get $1 pricing (approximately 0.0004 ETH at current rates)
  const ENS_OWNER_PRICE = BigInt('400000000000000'); // 0.0004 ETH ≈ $1

  return {
    isENSOwner,
    ensDiscountPrice: isENSOwner ? ENS_OWNER_PRICE : null,
    userENSName: ensName,
    isLoading: isLoadingENS,
  };
}

/**
 * Hook to resolve an ENS name to an address
 */
export function useENSAddress(ensName: string | undefined) {
  const publicClient = usePublicClient({ chainId: 1 });

  const { data: address, isLoading } = useQuery({
    queryKey: ['ensAddress', ensName],
    queryFn: async () => {
      if (!ensName || !publicClient) return null;
      try {
        const normalized = normalize(ensName);
        const resolvedAddress = await publicClient.getEnsAddress({ name: normalized });
        return resolvedAddress;
      } catch (error) {
        console.error('Error resolving ENS name:', error);
        return null;
      }
    },
    enabled: !!ensName && !!publicClient,
    staleTime: 5 * 60 * 1000,
  });

  return {
    address,
    isLoading,
  };
}
