import { useWallets } from '@privy-io/react-auth';
import { useWriteContract } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { CONTRACT_ADDRESSES } from '@/lib/contracts/addresses';
import { useToast } from '@/hooks/use-toast';

// Placeholder ABI - will be replaced after contract compilation
const CONTROLLER_ABI = [
  {
    name: 'commitToRegister',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'commitment', type: 'bytes32' }],
    outputs: [],
  },
  {
    name: 'register',
    type: 'function',
    stateMutability: 'payable',
    inputs: [
      { name: 'phrase', type: 'string' },
      { name: 'owner', type: 'address' },
      { name: 'duration', type: 'uint256' },
      { name: 'secret', type: 'bytes32' },
    ],
    outputs: [],
  },
  {
    name: 'renew',
    type: 'function',
    stateMutability: 'payable',
    inputs: [
      { name: 'phraseId', type: 'bytes32' },
      { name: 'duration', type: 'uint256' },
    ],
    outputs: [],
  },
] as const;

export function useCommitToRegister() {
  const { toast } = useToast();
  const { wallets } = useWallets();
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const commit = async (commitment: `0x${string}`) => {
    const activeWallet = wallets[0];
    
    if (!activeWallet) {
      toast({
        title: 'Wallet Required',
        description: 'Please connect your wallet first',
        variant: 'destructive',
      });
      return;
    }

    try {
      writeContract({
        address: CONTRACT_ADDRESSES.baseSepolia.controller,
        abi: CONTROLLER_ABI,
        functionName: 'commitToRegister',
        args: [commitment],
        chain: baseSepolia,
        account: activeWallet.address as `0x${string}`,
      });
    } catch (err) {
      console.error('Commit error:', err);
      toast({
        title: 'Commit Failed',
        description: err instanceof Error ? err.message : 'Failed to commit registration',
        variant: 'destructive',
      });
    }
  };

  return { commit, hash, isPending, error };
}

export function useRegisterPhrase() {
  const { toast } = useToast();
  const { wallets } = useWallets();
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const register = async (
    phrase: string,
    owner: `0x${string}`,
    duration: bigint,
    secret: `0x${string}`,
    price: bigint
  ) => {
    const activeWallet = wallets[0];
    
    if (!activeWallet) {
      toast({
        title: 'Wallet Required',
        description: 'Please connect your wallet first',
        variant: 'destructive',
      });
      return;
    }

    try {
      writeContract({
        address: CONTRACT_ADDRESSES.baseSepolia.controller,
        abi: CONTROLLER_ABI,
        functionName: 'register',
        args: [phrase, owner, duration, secret],
        value: price,
        chain: baseSepolia,
        account: activeWallet.address as `0x${string}`,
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
  const { wallets } = useWallets();
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const renew = async (phraseId: `0x${string}`, duration: bigint, price: bigint) => {
    const activeWallet = wallets[0];
    
    if (!activeWallet) {
      toast({
        title: 'Wallet Required',
        description: 'Please connect your wallet first',
        variant: 'destructive',
      });
      return;
    }

    try {
      writeContract({
        address: CONTRACT_ADDRESSES.baseSepolia.controller,
        abi: CONTROLLER_ABI,
        functionName: 'renew',
        args: [phraseId, duration],
        value: price,
        chain: baseSepolia,
        account: activeWallet.address as `0x${string}`,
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

  return { renew, hash, isPending, error };
}
