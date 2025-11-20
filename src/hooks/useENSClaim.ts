import { useWriteContract, useReadContract, useAccount } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { CONTRACT_ADDRESSES } from '@/lib/contracts/addresses';
import { useToast } from '@/hooks/use-toast';
import { keccak256, encodeAbiParameters, parseAbiParameters } from 'viem';

// ABI for ENS claiming functions
const ENS_CLAIM_ABI = [
  {
    name: 'claimENS',
    type: 'function',
    stateMutability: 'payable',
    inputs: [
      { name: 'ensDomain', type: 'string' },
      { name: 'attestationExpiry', type: 'uint256' },
      { name: 'signature', type: 'bytes' }
    ],
    outputs: [],
  },
  {
    name: 'ensClaimPrice',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    name: 'ensClaimDuration',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    name: 'ensSigner',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'address' }],
  },
  {
    name: 'isAttestationUsed',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'ensDomain', type: 'string' },
      { name: 'owner_', type: 'address' },
      { name: 'attestationExpiry', type: 'uint256' }
    ],
    outputs: [{ name: '', type: 'bool' }],
  },
] as const;

/**
 * Hook to claim an ENS domain as a Colorsphere
 */
export function useClaimENS() {
  const { toast } = useToast();
  const { address, isConnected } = useAccount();
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const claim = async (
    ensDomain: string,
    attestationExpiry: bigint,
    signature: `0x${string}`,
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

    try {
      writeContract({
        address: CONTRACT_ADDRESSES.baseSepolia.controller,
        abi: ENS_CLAIM_ABI,
        functionName: 'claimENS',
        args: [ensDomain, attestationExpiry, signature],
        value: price,
        chain: baseSepolia,
        account: address,
      });
    } catch (err) {
      console.error('ENS claim error:', err);
      toast({
        title: 'Claim Failed',
        description: err instanceof Error ? err.message : 'Failed to claim ENS domain',
        variant: 'destructive',
      });
    }
  };

  return { claim, hash, isPending, error };
}

/**
 * Hook to get the ENS claim price
 */
export function useENSClaimPrice() {
  return useReadContract({
    address: CONTRACT_ADDRESSES.baseSepolia.controller,
    abi: ENS_CLAIM_ABI,
    functionName: 'ensClaimPrice',
  });
}

/**
 * Hook to get the ENS claim duration
 */
export function useENSClaimDuration() {
  return useReadContract({
    address: CONTRACT_ADDRESSES.baseSepolia.controller,
    abi: ENS_CLAIM_ABI,
    functionName: 'ensClaimDuration',
  });
}

/**
 * Hook to get the ENS signer address
 */
export function useENSSigner() {
  return useReadContract({
    address: CONTRACT_ADDRESSES.baseSepolia.controller,
    abi: ENS_CLAIM_ABI,
    functionName: 'ensSigner',
  });
}

/**
 * Hook to check if an attestation has been used
 */
export function useIsAttestationUsed(
  ensDomain: string | undefined,
  owner: `0x${string}` | undefined,
  attestationExpiry: bigint | undefined
) {
  return useReadContract({
    address: CONTRACT_ADDRESSES.baseSepolia.controller,
    abi: ENS_CLAIM_ABI,
    functionName: 'isAttestationUsed',
    args: ensDomain && owner && attestationExpiry ? [ensDomain, owner, attestationExpiry] : undefined,
    query: {
      enabled: !!ensDomain && !!owner && attestationExpiry !== undefined,
    },
  });
}

/**
 * Generate the attestation hash that needs to be signed by the backend
 * This is used by the attestation service
 */
export function generateAttestationHash(
  ensDomain: string,
  owner: `0x${string}`,
  attestationExpiry: bigint
): `0x${string}` {
  const encoded = encodeAbiParameters(
    parseAbiParameters('string, address, uint256'),
    [ensDomain, owner, attestationExpiry]
  );
  return keccak256(encoded);
}

/**
 * Interface for the attestation response from the backend
 */
export interface ENSAttestation {
  ensDomain: string;
  owner: `0x${string}`;
  attestationExpiry: bigint;
  signature: `0x${string}`;
}

/**
 * Request an attestation from the Supabase Edge Function
 * This verifies ENS ownership on L1 and returns a signed attestation
 */
export async function requestENSAttestation(
  ensDomain: string,
  owner: `0x${string}`
): Promise<ENSAttestation> {
  // Use Supabase Edge Function
  const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://delyvpewxnxfhkystmfi.supabase.co';

  const response = await fetch(`${SUPABASE_URL}/functions/v1/ens-attestation`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      // Add anon key if needed for auth
      // 'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify({ ensDomain, owner }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to get ENS attestation');
  }

  const data = await response.json();
  return {
    ensDomain: data.ensDomain,
    owner: data.owner as `0x${string}`,
    attestationExpiry: BigInt(data.attestationExpiry),
    signature: data.signature as `0x${string}`,
  };
}

/**
 * Combined hook for the full ENS claim flow
 */
export function useENSClaimFlow() {
  const { claim, hash, isPending, error } = useClaimENS();
  const { data: price } = useENSClaimPrice();
  const { toast } = useToast();
  const { address } = useAccount();

  const claimENSDomain = async (ensDomain: string) => {
    if (!address) {
      toast({
        title: 'Wallet Required',
        description: 'Please connect your wallet first',
        variant: 'destructive',
      });
      return;
    }

    if (!price) {
      toast({
        title: 'Error',
        description: 'Could not fetch claim price',
        variant: 'destructive',
      });
      return;
    }

    try {
      // Step 1: Get attestation from backend
      toast({
        title: 'Verifying ENS Ownership',
        description: `Checking ownership of ${ensDomain}.eth...`,
      });

      const attestation = await requestENSAttestation(ensDomain, address);

      // Step 2: Submit claim to contract
      toast({
        title: 'Claiming Domain',
        description: 'Please confirm the transaction in your wallet',
      });

      await claim(
        attestation.ensDomain,
        attestation.attestationExpiry,
        attestation.signature,
        price
      );

    } catch (err) {
      console.error('ENS claim flow error:', err);
      toast({
        title: 'Claim Failed',
        description: err instanceof Error ? err.message : 'Failed to claim ENS domain',
        variant: 'destructive',
      });
    }
  };

  return {
    claimENSDomain,
    hash,
    isPending,
    error,
    price,
  };
}
