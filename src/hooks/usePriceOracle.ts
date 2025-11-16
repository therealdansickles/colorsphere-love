import { useReadContract } from 'wagmi';
import { CONTRACT_ADDRESSES } from '@/lib/contracts/addresses';

// Placeholder ABI - will be replaced after contract compilation
const ORACLE_ABI = [
  {
    name: 'price',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'phrase', type: 'string' },
      { name: 'duration', type: 'uint256' },
    ],
    outputs: [{ name: '', type: 'uint256' }],
  },
] as const;

export function useGetPrice(phrase: string | undefined, duration: bigint = 31536000n) {
  const isContractDeployed = CONTRACT_ADDRESSES.baseSepolia.priceOracle !== '0x0000000000000000000000000000000000000000';
  
  return useReadContract({
    address: CONTRACT_ADDRESSES.baseSepolia.priceOracle,
    abi: ORACLE_ABI,
    functionName: 'price',
    args: phrase ? [phrase, duration] : undefined,
    query: {
      enabled: !!phrase && phrase.length > 0 && isContractDeployed,
    },
  });
}
