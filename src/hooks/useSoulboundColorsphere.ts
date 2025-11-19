import { useReadContract, useWriteContract, useAccount, useWaitForTransactionReceipt } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { CONTRACT_ADDRESSES } from '@/lib/contracts/addresses';
import { useToast } from '@/hooks/use-toast';
import { useEffect, useRef } from 'react';
import SoulboundABI from '@/lib/contracts/abis/SoulboundColorsphere.json';

const SOULBOUND_ABI = SoulboundABI as const;

/**
 * Hook to check if user owns a Soulbound Colorsphere
 */
export function useHasSoulbound() {
  const { address } = useAccount();
  const isContractDeployed = CONTRACT_ADDRESSES.baseSepolia.soulboundColorsphere !== '0x0000000000000000000000000000000000000000';

  const { data: balance, isLoading, refetch } = useReadContract({
    address: CONTRACT_ADDRESSES.baseSepolia.soulboundColorsphere,
    abi: SOULBOUND_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: !!address && isContractDeployed,
    },
  });

  // User has soulbound if balance > 0
  const hasSoulbound = balance !== undefined ? (balance as bigint) > 0n : false;

  return {
    hasSoulbound,
    isLoading,
    refetch,
  };
}

/**
 * Hook to mint a Soulbound Colorsphere
 */
export function useMintSoulbound() {
  const { toast } = useToast();
  const { address, isConnected } = useAccount();
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const mint = async () => {
    if (!isConnected || !address) {
      toast({
        title: 'Wallet Required',
        description: 'Please connect your wallet first',
        variant: 'destructive',
      });
      return;
    }

    try {
      writeContract({
        address: CONTRACT_ADDRESSES.baseSepolia.soulboundColorsphere,
        abi: SOULBOUND_ABI,
        functionName: 'mint',
        args: [],
        chain: baseSepolia,
        account: address,
      });
    } catch (err) {
      console.error('Mint soulbound error:', err);
      toast({
        title: 'Mint Failed',
        description: err instanceof Error ? err.message : 'Failed to mint Soulbound Colorsphere',
        variant: 'destructive',
      });
    }
  };

  return { mint, hash, isPending, error };
}

/**
 * Combined hook for the full soulbound mint flow
 */
export function useSoulboundMintFlow() {
  const { hasSoulbound, isLoading: isCheckingOwnership, refetch } = useHasSoulbound();
  const { mint, hash, isPending: isMinting, error: mintError } = useMintSoulbound();
  const { toast } = useToast();
  const hasRefetched = useRef(false);

  const { isLoading: isConfirming, isSuccess, isError: isTxError } = useWaitForTransactionReceipt({ hash });

  // Refetch ownership status when mint succeeds (only once)
  useEffect(() => {
    if (isSuccess && !hasRefetched.current) {
      hasRefetched.current = true;
      refetch();
    }
  }, [isSuccess, refetch]);

  // Reset the ref when a new transaction starts
  useEffect(() => {
    if (hash) {
      hasRefetched.current = false;
    }
  }, [hash]);

  return {
    hasSoulbound,
    isCheckingOwnership,
    mint,
    isMinting,
    isConfirming,
    isSuccess,
    isTxError,
    mintError,
    txHash: hash,
  };
}
