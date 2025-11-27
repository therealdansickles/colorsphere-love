import { useEffect, useRef } from 'react';
import { useWriteContract, useAccount, useSwitchChain, useChainId } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { CONTRACT_ADDRESSES } from '@/lib/contracts/addresses';
import { useToast } from '@/hooks/use-toast';
import ControllerABI from '@/lib/contracts/abis/ColorsphereController.json';

const CONTROLLER_ABI = ControllerABI as const;

export function useCommitToRegister() {
  const { toast } = useToast();
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChainAsync } = useSwitchChain();
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract();

  const commit = async (commitment: `0x${string}`) => {
    console.log('[Commit] Starting commit with:', { commitment, address, chainId });

    if (!isConnected || !address) {
      toast({
        title: 'Wallet Required',
        description: 'Please connect your wallet first',
        variant: 'destructive',
      });
      return;
    }

    // Ensure we're on Base Sepolia before sending transaction
    if (chainId !== baseSepolia.id) {
      try {
        toast({
          title: 'Switching Network',
          description: 'Please approve switching to Base Sepolia in your wallet',
        });
        await switchChainAsync({ chainId: baseSepolia.id });
      } catch (err) {
        console.error('[Commit] Network switch failed:', err);
        toast({
          title: 'Wrong Network',
          description: 'Please switch to Base Sepolia network to continue',
          variant: 'destructive',
        });
        return;
      }
    }

    // Reset any previous state
    reset();

    const controllerAddress = CONTRACT_ADDRESSES.baseSepolia.controller;
    console.log('[Commit] Calling contract:', { controllerAddress, commitment });

    try {
      writeContract({
        address: controllerAddress,
        abi: CONTROLLER_ABI,
        functionName: 'commit',
        args: [commitment],
        chain: baseSepolia,
        account: address,
      });
      console.log('[Commit] writeContract called, waiting for wallet popup...');
    } catch (err) {
      console.error('[Commit] writeContract error:', err);
      toast({
        title: 'Commit Failed',
        description: err instanceof Error ? err.message : 'Failed to commit registration',
        variant: 'destructive',
      });
    }
  };

  // Track if we've logged this hash already to prevent duplicate logs
  const loggedHashRef = useRef<string | null>(null);

  useEffect(() => {
    if (hash && hash !== loggedHashRef.current) {
      console.log('[Commit] Transaction hash:', hash);
      loggedHashRef.current = hash;
    }
  }, [hash]);

  useEffect(() => {
    if (error) {
      console.error('[Commit] Error state:', error);
    }
  }, [error]);

  return { commit, hash, isPending, error, reset };
}

export function useRegisterPhrase() {
  const { toast } = useToast();
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChainAsync } = useSwitchChain();
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const register = async (
    phrase: string,
    owner: `0x${string}`,
    duration: bigint,
    secret: `0x${string}`,
    price: bigint
  ) => {
    if (!isConnected || !address) {
      toast({
        title: 'Wallet Required',
        description: 'Please connect your wallet first',
        variant: 'destructive',
      });
      return;
    }

    // Ensure we're on Base Sepolia before sending transaction
    if (chainId !== baseSepolia.id) {
      try {
        toast({
          title: 'Switching Network',
          description: 'Please approve switching to Base Sepolia in your wallet',
        });
        await switchChainAsync({ chainId: baseSepolia.id });
      } catch (err) {
        toast({
          title: 'Wrong Network',
          description: 'Please switch to Base Sepolia network to continue',
          variant: 'destructive',
        });
        return;
      }
    }

    try {
      writeContract({
        address: CONTRACT_ADDRESSES.baseSepolia.controller,
        abi: CONTROLLER_ABI,
        functionName: 'register',
        args: [phrase, owner, duration, secret],
        value: price,
        chain: baseSepolia,
        account: address,
      });
    } catch (err) {
      console.error('Register error:', err);
      toast({
        title: 'Registration Failed',
        description: err instanceof Error ? err.message : 'Failed to register phrase',
        variant: 'destructive',
      });
    }
  };

  return { register, hash, isPending, error };
}

export function useRenewPhrase() {
  const { toast } = useToast();
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChainAsync } = useSwitchChain();
  const { writeContract, data: hash, isPending, error, isSuccess } = useWriteContract();

  const renew = async (phrase: string, duration: bigint, price: bigint) => {
    if (!isConnected || !address) {
      toast({
        title: 'Wallet Required',
        description: 'Please connect your wallet first',
        variant: 'destructive',
      });
      return;
    }

    // Ensure we're on Base Sepolia before sending transaction
    if (chainId !== baseSepolia.id) {
      try {
        toast({
          title: 'Switching Network',
          description: 'Please approve switching to Base Sepolia in your wallet',
        });
        await switchChainAsync({ chainId: baseSepolia.id });
      } catch (err) {
        toast({
          title: 'Wrong Network',
          description: 'Please switch to Base Sepolia network to continue',
          variant: 'destructive',
        });
        return;
      }
    }

    try {
      writeContract({
        address: CONTRACT_ADDRESSES.baseSepolia.controller,
        abi: CONTROLLER_ABI,
        functionName: 'renew',
        args: [phrase, duration],
        value: price,
        chain: baseSepolia,
        account: address,
      });
    } catch (err) {
      console.error('Renew error:', err);
      toast({
        title: 'Renewal Failed',
        description: err instanceof Error ? err.message : 'Failed to renew phrase',
        variant: 'destructive',
      });
    }
  };

  return { renew, hash, isPending, error, isSuccess };
}
