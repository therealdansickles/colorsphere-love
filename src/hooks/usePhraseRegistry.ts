import { useReadContract } from 'wagmi';
import { CONTRACT_ADDRESSES } from '@/lib/contracts/addresses';
import PhraseRegistryABI from '@/lib/contracts/abis/ColorspherePhraseRegistry.json';

const REGISTRY_ABI = PhraseRegistryABI as const;

export function useCheckAvailability(phraseId: `0x${string}` | undefined) {
  const isContractDeployed = CONTRACT_ADDRESSES.baseSepolia.phraseRegistry !== '0x0000000000000000000000000000000000000000';

  return useReadContract({
    address: CONTRACT_ADDRESSES.baseSepolia.phraseRegistry,
    abi: REGISTRY_ABI,
    functionName: 'available',
    args: phraseId ? [phraseId] : undefined,
    query: {
      enabled: !!phraseId && isContractDeployed,
      refetchInterval: 5000, // Refetch every 5 seconds
    },
  });
}

export function usePhraseOwner(phraseId: `0x${string}` | undefined) {
  // ownerOf takes uint256 tokenId, which is the phraseId cast to uint256
  const tokenId = phraseId ? BigInt(phraseId) : undefined;

  return useReadContract({
    address: CONTRACT_ADDRESSES.baseSepolia.phraseRegistry,
    abi: REGISTRY_ABI,
    functionName: 'ownerOf',
    args: tokenId ? [tokenId] : undefined,
    query: {
      enabled: !!tokenId,
    },
  });
}

export function usePhraseExpiry(phraseId: `0x${string}` | undefined) {
  return useReadContract({
    address: CONTRACT_ADDRESSES.baseSepolia.phraseRegistry,
    abi: REGISTRY_ABI,
    functionName: 'expiry',
    args: phraseId ? [phraseId] : undefined,
    query: {
      enabled: !!phraseId,
    },
  });
}
