import { useWriteContract, useReadContract, useAccount } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { CONTRACT_ADDRESSES } from '@/lib/contracts/addresses';
import { useToast } from '@/hooks/use-toast';

// Note: This will need to be updated once CipherNFT is deployed
// For now, we'll use a placeholder address
const CIPHER_NFT_ADDRESS = '0x0000000000000000000000000000000000000000' as `0x${string}`;

// Simplified ABI for the functions we need
const CIPHER_NFT_ABI = [
  {
    name: 'mintPhraseCipher',
    type: 'function',
    stateMutability: 'payable',
    inputs: [
      { name: 'cipherId', type: 'uint32' },
      { name: 'phraseId', type: 'bytes32' }
    ],
    outputs: [],
  },
  {
    name: 'mintSoulboundCipher',
    type: 'function',
    stateMutability: 'payable',
    inputs: [
      { name: 'cipherId', type: 'uint32' }
    ],
    outputs: [],
  },
  {
    name: 'getTokenCipher',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [
      { name: 'cipherId', type: 'uint32' },
      { name: 'phraseId', type: 'bytes32' },
      { name: 'isSoulbound', type: 'bool' },
      { name: 'originalOwner', type: 'address' }
    ],
  },
  {
    name: 'remainingClaimsForPhrase',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'cipherId', type: 'uint32' },
      { name: 'phraseId', type: 'bytes32' }
    ],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    name: 'remainingClaimsForAddress',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'cipherId', type: 'uint32' },
      { name: 'user', type: 'address' }
    ],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    name: 'claimsPerPhrase',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'cipherId', type: 'uint32' },
      { name: 'phraseId', type: 'bytes32' }
    ],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    name: 'claimsPerAddress',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'cipherId', type: 'uint32' },
      { name: 'user', type: 'address' }
    ],
    outputs: [{ name: '', type: 'uint256' }],
  },
] as const;

/**
 * Hook to mint a cipher-styled NFT of an owned phrase
 */
export function useMintPhraseCipher() {
  const { toast } = useToast();
  const { address, isConnected } = useAccount();
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const mint = async (cipherId: number, phraseId: `0x${string}`, fee: bigint) => {
    if (!isConnected || !address) {
      toast({
        title: 'Wallet Required',
        description: 'Please connect your wallet first',
        variant: 'destructive',
      });
      return;
    }

    if (CIPHER_NFT_ADDRESS === '0x0000000000000000000000000000000000000000') {
      toast({
        title: 'Contract Not Deployed',
        description: 'CipherNFT contract is not yet deployed',
        variant: 'destructive',
      });
      return;
    }

    try {
      writeContract({
        address: CIPHER_NFT_ADDRESS,
        abi: CIPHER_NFT_ABI,
        functionName: 'mintPhraseCipher',
        args: [cipherId, phraseId],
        value: fee,
        chain: baseSepolia,
        account: address,
      });
    } catch (err) {
      console.error('Mint phrase cipher error:', err);
      toast({
        title: 'Mint Failed',
        description: err instanceof Error ? err.message : 'Failed to mint cipher',
        variant: 'destructive',
      });
    }
  };

  return { mint, hash, isPending, error };
}

/**
 * Hook to mint a cipher-styled NFT of soulbound identity
 */
export function useMintSoulboundCipher() {
  const { toast } = useToast();
  const { address, isConnected } = useAccount();
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const mint = async (cipherId: number, fee: bigint) => {
    if (!isConnected || !address) {
      toast({
        title: 'Wallet Required',
        description: 'Please connect your wallet first',
        variant: 'destructive',
      });
      return;
    }

    if (CIPHER_NFT_ADDRESS === '0x0000000000000000000000000000000000000000') {
      toast({
        title: 'Contract Not Deployed',
        description: 'CipherNFT contract is not yet deployed',
        variant: 'destructive',
      });
      return;
    }

    try {
      writeContract({
        address: CIPHER_NFT_ADDRESS,
        abi: CIPHER_NFT_ABI,
        functionName: 'mintSoulboundCipher',
        args: [cipherId],
        value: fee,
        chain: baseSepolia,
        account: address,
      });
    } catch (err) {
      console.error('Mint soulbound cipher error:', err);
      toast({
        title: 'Mint Failed',
        description: err instanceof Error ? err.message : 'Failed to mint cipher',
        variant: 'destructive',
      });
    }
  };

  return { mint, hash, isPending, error };
}

/**
 * Hook to check remaining claims for a phrase on a cipher
 */
export function useRemainingPhraseClaims(cipherId: number | undefined, phraseId: `0x${string}` | undefined) {
  return useReadContract({
    address: CIPHER_NFT_ADDRESS,
    abi: CIPHER_NFT_ABI,
    functionName: 'remainingClaimsForPhrase',
    args: cipherId !== undefined && phraseId ? [cipherId, phraseId] : undefined,
    query: {
      enabled: cipherId !== undefined && !!phraseId && CIPHER_NFT_ADDRESS !== '0x0000000000000000000000000000000000000000',
    },
  });
}

/**
 * Hook to check remaining claims for an address on a cipher
 */
export function useRemainingAddressClaims(cipherId: number | undefined, userAddress: `0x${string}` | undefined) {
  return useReadContract({
    address: CIPHER_NFT_ADDRESS,
    abi: CIPHER_NFT_ABI,
    functionName: 'remainingClaimsForAddress',
    args: cipherId !== undefined && userAddress ? [cipherId, userAddress] : undefined,
    query: {
      enabled: cipherId !== undefined && !!userAddress && CIPHER_NFT_ADDRESS !== '0x0000000000000000000000000000000000000000',
    },
  });
}

/**
 * Hook to get token cipher data
 */
export function useTokenCipherData(tokenId: bigint | undefined) {
  return useReadContract({
    address: CIPHER_NFT_ADDRESS,
    abi: CIPHER_NFT_ABI,
    functionName: 'getTokenCipher',
    args: tokenId !== undefined ? [tokenId] : undefined,
    query: {
      enabled: tokenId !== undefined && CIPHER_NFT_ADDRESS !== '0x0000000000000000000000000000000000000000',
    },
  });
}
