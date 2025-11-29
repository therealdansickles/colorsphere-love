import { useReadContract } from 'wagmi';
import { CONTRACT_ADDRESSES } from '@/lib/contracts/addresses';
import PriceOracleABI from '@/lib/contracts/abis/ColorspherePriceOracle.json';

const ORACLE_ABI = PriceOracleABI as const;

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
