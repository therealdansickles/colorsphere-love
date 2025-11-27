import { useReadContract } from 'wagmi';
import { CONTRACT_ADDRESSES } from '@/lib/contracts/addresses';

// Simplified ABI for the CipherRegistry
const CIPHER_REGISTRY_ABI = [
  {
    name: 'ciphers',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'id', type: 'uint32' }],
    outputs: [
      { name: 'id', type: 'uint32' },
      { name: 'name', type: 'string' },
      { name: 'artist', type: 'address' },
      { name: 'maxClaimsPerPhrase', type: 'uint256' },
      { name: 'maxClaimsPerAddress', type: 'uint256' },
      { name: 'maxSupply', type: 'uint256' },
      { name: 'totalSupply', type: 'uint256' },
      { name: 'claimFee', type: 'uint256' },
      { name: 'royaltyReceiver', type: 'address' },
      { name: 'royaltyBps', type: 'uint96' },
      { name: 'active', type: 'bool' }
    ],
  },
  {
    name: 'nextCipherId',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint32' }],
  },
] as const;

export interface CipherData {
  id: number;
  name: string;
  artist: `0x${string}`;
  maxClaimsPerPhrase: bigint;
  maxClaimsPerAddress: bigint;
  maxSupply: bigint;
  totalSupply: bigint;
  claimFee: bigint;
  royaltyReceiver: `0x${string}`;
  royaltyBps: number;
  active: boolean;
}

/**
 * Hook to get cipher data by ID
 */
export function useCipherData(cipherId: number | undefined) {
  const isContractDeployed = CONTRACT_ADDRESSES.baseSepolia.cipherRegistry !== '0x0000000000000000000000000000000000000000';

  const result = useReadContract({
    address: CONTRACT_ADDRESSES.baseSepolia.cipherRegistry,
    abi: CIPHER_REGISTRY_ABI,
    functionName: 'ciphers',
    args: cipherId !== undefined ? [cipherId] : undefined,
    query: {
      enabled: cipherId !== undefined && isContractDeployed,
    },
  });

  // Transform the tuple result into a more usable object
  // Convert uint32/uint96 values to Number for safe arithmetic
  const data: CipherData | undefined = result.data ? {
    id: typeof result.data[0] === 'bigint' ? Number(result.data[0]) : result.data[0],
    name: result.data[1],
    artist: result.data[2],
    maxClaimsPerPhrase: result.data[3],
    maxClaimsPerAddress: result.data[4],
    maxSupply: result.data[5],
    totalSupply: result.data[6],
    claimFee: result.data[7],
    royaltyReceiver: result.data[8],
    royaltyBps: typeof result.data[9] === 'bigint' ? Number(result.data[9]) : result.data[9],
    active: result.data[10],
  } : undefined;

  return {
    ...result,
    data,
  };
}

/**
 * Hook to get the next cipher ID (total number of ciphers + 1)
 */
export function useNextCipherId() {
  const isContractDeployed = CONTRACT_ADDRESSES.baseSepolia.cipherRegistry !== '0x0000000000000000000000000000000000000000';

  return useReadContract({
    address: CONTRACT_ADDRESSES.baseSepolia.cipherRegistry,
    abi: CIPHER_REGISTRY_ABI,
    functionName: 'nextCipherId',
    query: {
      enabled: isContractDeployed,
    },
  });
}

/**
 * Hook to get multiple ciphers (useful for listing available ciphers)
 */
export function useAllCiphers() {
  const { data: nextId, isLoading, error } = useNextCipherId();

  // Safely convert BigInt to number - nextId is uint32 so safe to convert
  // nextId = 1 means no ciphers yet (IDs start at 1)
  let cipherCount = 0;
  if (nextId !== undefined && nextId !== null) {
    // Handle both BigInt and number types
    const nextIdNum = typeof nextId === 'bigint' ? Number(nextId) : nextId;
    cipherCount = Math.max(0, nextIdNum - 1);
  }

  return {
    cipherCount,
    isLoading,
    error,
    // Individual cipher queries would be made by the consuming component
  };
}
