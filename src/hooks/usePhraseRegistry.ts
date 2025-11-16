import { useReadContract } from 'wagmi';
import { CONTRACT_ADDRESSES } from '@/lib/contracts/addresses';

// Placeholder ABI - will be replaced after contract compilation
const REGISTRY_ABI = [
  {
    name: 'isAvailable',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'phraseId', type: 'bytes32' }],
    outputs: [{ name: '', type: 'bool' }],
  },
  {
    name: 'ownerOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'phraseId', type: 'bytes32' }],
    outputs: [{ name: '', type: 'address' }],
  },
  {
    name: 'expiryOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'phraseId', type: 'bytes32' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
] as const;

export function useCheckAvailability(phraseId: `0x${string}` | undefined) {
  const isContractDeployed = CONTRACT_ADDRESSES.baseSepolia.phraseRegistry !== '0x0000000000000000000000000000000000000000';
  
  return useReadContract({
    address: CONTRACT_ADDRESSES.baseSepolia.phraseRegistry,
    abi: REGISTRY_ABI,
    functionName: 'isAvailable',
    args: phraseId ? [phraseId] : undefined,
    query: {
      enabled: !!phraseId && isContractDeployed,
      refetchInterval: 5000, // Refetch every 5 seconds
    },
  });
}

export function usePhraseOwner(phraseId: `0x${string}` | undefined) {
  return useReadContract({
    address: CONTRACT_ADDRESSES.baseSepolia.phraseRegistry,
    abi: REGISTRY_ABI,
    functionName: 'ownerOf',
    args: phraseId ? [phraseId] : undefined,
    query: {
      enabled: !!phraseId,
    },
  });
}

export function usePhraseExpiry(phraseId: `0x${string}` | undefined) {
  return useReadContract({
    address: CONTRACT_ADDRESSES.baseSepolia.phraseRegistry,
    abi: REGISTRY_ABI,
    functionName: 'expiryOf',
    args: phraseId ? [phraseId] : undefined,
    query: {
      enabled: !!phraseId,
    },
  });
}
