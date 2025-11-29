import { useReadContract, useWriteContract, useAccount, useWaitForTransactionReceipt, useSwitchChain, useChainId, usePublicClient } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { CONTRACT_ADDRESSES } from '@/lib/contracts/addresses';
import { useToast } from '@/hooks/use-toast';
import { useEffect, useRef, useState, useMemo } from 'react';
import SoulboundABI from '@/lib/contracts/abis/SoulboundColorsphere.json';
import { parseAbiItem } from 'viem';

const SOULBOUND_ABI = SoulboundABI as const;

// Transfer event signature for ERC721
const TRANSFER_EVENT = parseAbiItem('event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)');

/**
 * Hook to get the mint date for a user's Soulbound Colorsphere
 * Queries Transfer events where from=0x0 (mint) and to=user
 */
export function useSoulboundMintDate() {
  const { address } = useAccount();
  const publicClient = usePublicClient({ chainId: baseSepolia.id });
  const [mintDate, setMintDate] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const isContractDeployed = CONTRACT_ADDRESSES.baseSepolia.soulboundColorsphere !== '0x0000000000000000000000000000000000000000';

  useEffect(() => {
    async function fetchMintDate() {
      if (!address || !publicClient || !isContractDeployed) {
        setMintDate(null);
        return;
      }

      setIsLoading(true);
      try {
        // Query Transfer events from zero address (mints) to this user
        const logs = await publicClient.getLogs({
          address: CONTRACT_ADDRESSES.baseSepolia.soulboundColorsphere,
          event: TRANSFER_EVENT,
          args: {
            from: '0x0000000000000000000000000000000000000000' as `0x${string}`,
            to: address,
          },
          fromBlock: 'earliest',
          toBlock: 'latest',
        });

        if (logs.length > 0) {
          // Get the first mint event (should only be one for Soulbound)
          const mintLog = logs[0];
          const block = await publicClient.getBlock({ blockNumber: mintLog.blockNumber });
          setMintDate(new Date(Number(block.timestamp) * 1000));
        } else {
          setMintDate(null);
        }
      } catch (error) {
        console.error('Error fetching mint date:', error);
        setMintDate(null);
      } finally {
        setIsLoading(false);
      }
    }

    fetchMintDate();
  }, [address, publicClient, isContractDeployed]);

  return { mintDate, isLoading };
}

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
  const { address, isConnected, connector } = useAccount();
  const chainId = useChainId();
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync, isPending, error } = useWriteContract();
  const [hash, setHash] = useState<`0x${string}` | undefined>(undefined);

  const mint = async () => {
    if (!isConnected || !address) {
      toast({
        title: 'Wallet Required',
        description: 'Please connect your wallet first',
        variant: 'destructive',
      });
      return;
    }

    // CRITICAL: Ensure we're on Base Sepolia before minting
    if (chainId !== baseSepolia.id) {
      try {
        toast({
          title: 'Switching Network',
          description: 'Please approve switching to Base Sepolia in your wallet',
        });
        await switchChainAsync({ chainId: baseSepolia.id });
      } catch {
        toast({
          title: 'Wrong Network',
          description: 'Please switch to Base Sepolia network in your wallet to continue',
          variant: 'destructive',
        });
        return;
      }
    }

    try {
      const txHash = await writeContractAsync({
        address: CONTRACT_ADDRESSES.baseSepolia.soulboundColorsphere,
        abi: SOULBOUND_ABI,
        functionName: 'mint',
        args: [],
        connector,
      });
      setHash(txHash);
    } catch (err: any) {

      // User rejected transaction
      if (err?.code === 4001 || err?.message?.includes('rejected')) {
        toast({
          title: 'Transaction Cancelled',
          description: 'You cancelled the transaction',
          variant: 'destructive',
        });
        return;
      }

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
  const { mint: baseMint, hash, isPending: isMinting, error: mintError } = useMintSoulbound();
  const { toast } = useToast();
  const hasRefetched = useRef(false);
  const [mintSuccess, setMintSuccess] = useState(false);
  const [isTimedOut, setIsTimedOut] = useState(false);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const initialHasSoulbound = useRef<boolean | null>(null);

  // Wrap mint to reset timeout state
  const mint = async () => {
    setIsTimedOut(false);
    setMintSuccess(false);
    await baseMint();
  };

  const { isLoading: isConfirming, isSuccess: receiptSuccess, isError: isTxError } = useWaitForTransactionReceipt({
    hash,
    chainId: baseSepolia.id,
    pollingInterval: 1000,
  });

  // Store initial soulbound status when mint starts
  useEffect(() => {
    if (hash && initialHasSoulbound.current === null) {
      initialHasSoulbound.current = hasSoulbound;
    }
  }, [hash, hasSoulbound]);

  // Poll for balance change as fallback when we have a hash
  const { address } = useAccount();

  useEffect(() => {
    if (hash && !mintSuccess && !receiptSuccess && !isTimedOut) {
      // Set a 60-second timeout
      timeoutRef.current = setTimeout(() => {
        setIsTimedOut(true);
        if (pollingRef.current) {
          clearInterval(pollingRef.current);
          pollingRef.current = null;
        }
        toast({
          title: 'Transaction Timeout',
          description: 'Could not confirm transaction. Please check your wallet or try again.',
          variant: 'destructive',
        });
      }, 60000);

      // Start polling for balance changes using refetch
      pollingRef.current = setInterval(async () => {
        try {
          const result = await refetch();
          const balance = result.data;

          // If balance > 0, mint succeeded
          if (balance && (balance as bigint) > 0n) {
            setMintSuccess(true);
            if (pollingRef.current) {
              clearInterval(pollingRef.current);
              pollingRef.current = null;
            }
            if (timeoutRef.current) {
              clearTimeout(timeoutRef.current);
              timeoutRef.current = null;
            }
          }
        } catch {
          // Ignore polling errors - will retry
        }
      }, 2000); // Poll every 2 seconds

      return () => {
        if (pollingRef.current) {
          clearInterval(pollingRef.current);
          pollingRef.current = null;
        }
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
      };
    }
  }, [hash, mintSuccess, receiptSuccess, isTimedOut, refetch, toast]);

  // Also watch hasSoulbound directly - if it becomes true, we succeeded
  useEffect(() => {
    if (hash && hasSoulbound && !mintSuccess) {
      setMintSuccess(true);
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    }
  }, [hash, hasSoulbound, mintSuccess]);

  // Handle receipt success
  useEffect(() => {
    if (receiptSuccess && !hasRefetched.current) {
      hasRefetched.current = true;
      setMintSuccess(true);
      refetch();
    }
  }, [receiptSuccess, refetch]);

  // Reset state when a new transaction starts
  useEffect(() => {
    if (hash) {
      hasRefetched.current = false;
      setMintSuccess(false);
      initialHasSoulbound.current = null;
    }
  }, [hash]);

  // Combined success state (either receipt or balance polling detected success)
  const isSuccess = mintSuccess || receiptSuccess;

  return {
    hasSoulbound,
    isCheckingOwnership,
    mint,
    isMinting,
    isConfirming: hash ? (isConfirming && !isSuccess && !isTimedOut) : false,
    isSuccess,
    isTxError: isTxError || isTimedOut,
    mintError,
    txHash: hash,
  };
}
