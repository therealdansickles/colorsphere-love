import { useWriteContract, useReadContract, useAccount } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { useToast } from '@/hooks/use-toast';
import { CONTRACT_ADDRESSES } from '@/lib/contracts/addresses';

// L1IdentityVerifier contract address (from addresses.ts)
const L1_IDENTITY_VERIFIER_ADDRESS = CONTRACT_ADDRESSES.baseSepolia.l1IdentityVerifier;

// ABI for L1IdentityVerifier
const L1_IDENTITY_VERIFIER_ABI = [
  {
    name: 'verifyIdentity',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'proof', type: 'bytes32[]' }],
    outputs: [],
  },
  {
    name: 'hasVerifiedIdentity',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'bool' }],
  },
  {
    name: 'isInMerkleTree',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'account', type: 'address' },
      { name: 'proof', type: 'bytes32[]' }
    ],
    outputs: [{ name: '', type: 'bool' }],
  },
  {
    name: 'getVerificationStatus',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [
      { name: 'isVerified', type: 'bool' },
      { name: 'rootVerifiedIn', type: 'bytes32' },
      { name: 'needsReverification', type: 'bool' }
    ],
  },
  {
    name: 'merkleRoot',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'bytes32' }],
  },
  {
    name: 'snapshotBlock',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    name: 'lastUpdated',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
] as const;

/**
 * Hook to verify L1 identity using a merkle proof
 */
export function useVerifyL1Identity() {
  const { toast } = useToast();
  const { address, isConnected } = useAccount();
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const verify = async (proof: `0x${string}`[]) => {
    if (!isConnected || !address) {
      toast({
        title: 'Wallet Required',
        description: 'Please connect your wallet first',
        variant: 'destructive',
      });
      return;
    }

    if (L1_IDENTITY_VERIFIER_ADDRESS === '0x0000000000000000000000000000000000000000') {
      toast({
        title: 'Contract Not Deployed',
        description: 'L1IdentityVerifier contract is not yet deployed',
        variant: 'destructive',
      });
      return;
    }

    try {
      writeContract({
        address: L1_IDENTITY_VERIFIER_ADDRESS,
        abi: L1_IDENTITY_VERIFIER_ABI,
        functionName: 'verifyIdentity',
        args: [proof],
        chain: baseSepolia,
        account: address,
      });
    } catch (err) {
      console.error('Verify identity error:', err);
      toast({
        title: 'Verification Failed',
        description: err instanceof Error ? err.message : 'Failed to verify L1 identity',
        variant: 'destructive',
      });
    }
  };

  return { verify, hash, isPending, error };
}

/**
 * Hook to check if an address has verified L1 identity
 */
export function useHasVerifiedL1Identity(account?: `0x${string}`) {
  return useReadContract({
    address: L1_IDENTITY_VERIFIER_ADDRESS,
    abi: L1_IDENTITY_VERIFIER_ABI,
    functionName: 'hasVerifiedIdentity',
    args: account ? [account] : undefined,
    query: {
      enabled: !!account && L1_IDENTITY_VERIFIER_ADDRESS !== '0x0000000000000000000000000000000000000000',
      refetchInterval: 10000, // Refetch every 10 seconds
    },
  });
}

/**
 * Hook to get full verification status
 */
export function useVerificationStatus(account?: `0x${string}`) {
  const result = useReadContract({
    address: L1_IDENTITY_VERIFIER_ADDRESS,
    abi: L1_IDENTITY_VERIFIER_ABI,
    functionName: 'getVerificationStatus',
    args: account ? [account] : undefined,
    query: {
      enabled: !!account && L1_IDENTITY_VERIFIER_ADDRESS !== '0x0000000000000000000000000000000000000000',
    },
  });

  return {
    ...result,
    isVerified: result.data?.[0],
    rootVerifiedIn: result.data?.[1],
    needsReverification: result.data?.[2],
  };
}

/**
 * Hook to get current merkle root info
 */
export function useMerkleRootInfo() {
  const root = useReadContract({
    address: L1_IDENTITY_VERIFIER_ADDRESS,
    abi: L1_IDENTITY_VERIFIER_ABI,
    functionName: 'merkleRoot',
    query: {
      enabled: L1_IDENTITY_VERIFIER_ADDRESS !== '0x0000000000000000000000000000000000000000',
    },
  });

  const snapshotBlock = useReadContract({
    address: L1_IDENTITY_VERIFIER_ADDRESS,
    abi: L1_IDENTITY_VERIFIER_ABI,
    functionName: 'snapshotBlock',
    query: {
      enabled: L1_IDENTITY_VERIFIER_ADDRESS !== '0x0000000000000000000000000000000000000000',
    },
  });

  const lastUpdated = useReadContract({
    address: L1_IDENTITY_VERIFIER_ADDRESS,
    abi: L1_IDENTITY_VERIFIER_ABI,
    functionName: 'lastUpdated',
    query: {
      enabled: L1_IDENTITY_VERIFIER_ADDRESS !== '0x0000000000000000000000000000000000000000',
    },
  });

  return {
    merkleRoot: root.data,
    snapshotBlock: snapshotBlock.data,
    lastUpdated: lastUpdated.data,
    isLoading: root.isLoading || snapshotBlock.isLoading || lastUpdated.isLoading,
  };
}

/**
 * Fetch merkle proof for an address from the API
 * Returns the proof array for L1 identity verification
 */
export async function fetchMerkleProof(address: `0x${string}`): Promise<`0x${string}`[]> {
  // Use the merkle-proof Edge Function to get the proof
  const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://delyvpewxnxfhkystmfi.supabase.co';

  const response = await fetch(`${SUPABASE_URL}/functions/v1/merkle-proof`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ address }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch merkle proof');
  }

  const data = await response.json();
  return data.proof as `0x${string}`[];
}

/**
 * Combined hook for the full L1 identity verification flow
 */
export function useL1IdentityFlow() {
  const { verify, hash, isPending, error } = useVerifyL1Identity();
  const { address } = useAccount();
  const { data: isVerified, isLoading: isCheckingStatus } = useHasVerifiedL1Identity(address);
  const { toast } = useToast();

  const verifyL1Identity = async () => {
    if (!address) {
      toast({
        title: 'Wallet Required',
        description: 'Please connect your wallet first',
        variant: 'destructive',
      });
      return;
    }

    try {
      // Step 1: Fetch merkle proof
      toast({
        title: 'Fetching Proof',
        description: 'Getting your merkle proof from the server...',
      });

      const proof = await fetchMerkleProof(address);

      // Step 2: Submit verification
      toast({
        title: 'Verifying Identity',
        description: 'Please confirm the transaction in your wallet',
      });

      await verify(proof);

    } catch (err) {
      console.error('L1 identity flow error:', err);
      toast({
        title: 'Verification Failed',
        description: err instanceof Error ? err.message : 'Failed to verify L1 identity',
        variant: 'destructive',
      });
    }
  };

  return {
    verifyL1Identity,
    hash,
    isPending,
    error,
    isVerified,
    isCheckingStatus,
  };
}
