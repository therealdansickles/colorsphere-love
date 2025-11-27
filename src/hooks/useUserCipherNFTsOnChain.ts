import { useEffect, useState } from 'react';
import { usePublicClient, useAccount } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { parseAbiItem } from 'viem';
import { CONTRACT_ADDRESSES } from '@/lib/contracts/addresses';

// CipherMinted event signature
const CIPHER_MINTED_EVENT = parseAbiItem(
  'event CipherMinted(uint256 indexed tokenId, address indexed owner, uint32 indexed cipherId, bytes32 phraseId, bool isSoulbound)'
);

// ERC721 Transfer event to track ownership changes
const TRANSFER_EVENT = parseAbiItem(
  'event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)'
);

// Simplified ABI for reading state
const CIPHER_NFT_ABI = [
  {
    name: 'ownerOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [{ name: '', type: 'address' }],
  },
  {
    name: 'tokenData',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [
      { name: 'cipherId', type: 'uint32' },
      { name: 'phraseId', type: 'bytes32' },
      { name: 'isSoulbound', type: 'bool' },
      { name: 'originalOwner', type: 'address' },
    ],
  },
  {
    name: 'nextTokenId',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
] as const;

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
      { name: 'active', type: 'bool' },
    ],
  },
] as const;

export interface OwnedCipherNFT {
  tokenId: bigint;
  cipherId: number;
  cipherName: string;
  phraseId: `0x${string}`;
  isSoulbound: boolean;
  originalOwner: `0x${string}`;
  currentOwner: `0x${string}`;
  mintedAt: Date;
  blockNumber: bigint;
}

/**
 * Hook to fetch user's owned CipherNFTs directly from the blockchain
 * Reads CipherMinted events and verifies current ownership
 */
export function useUserCipherNFTsOnChain() {
  const { address } = useAccount();
  const publicClient = usePublicClient({ chainId: baseSepolia.id });

  const [cipherNFTs, setCipherNFTs] = useState<OwnedCipherNFT[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!address || !publicClient) {
      setCipherNFTs([]);
      return;
    }

    const fetchCipherNFTs = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const cipherNFTAddress = CONTRACT_ADDRESSES.baseSepolia.cipherNFT;
        const cipherRegistryAddress = CONTRACT_ADDRESSES.baseSepolia.cipherRegistry;

        if (cipherNFTAddress === '0x0000000000000000000000000000000000000000') {
          setCipherNFTs([]);
          setIsLoading(false);
          return;
        }

        // Get total supply to know range of token IDs
        const nextTokenId = await publicClient.readContract({
          address: cipherNFTAddress,
          abi: CIPHER_NFT_ABI,
          functionName: 'nextTokenId',
        });

        const ownedNFTs: OwnedCipherNFT[] = [];

        // Check each token to see if user owns it
        // For production with many tokens, use events instead
        for (let tokenId = 1n; tokenId < nextTokenId; tokenId++) {
          try {
            const owner = await publicClient.readContract({
              address: cipherNFTAddress,
              abi: CIPHER_NFT_ABI,
              functionName: 'ownerOf',
              args: [tokenId],
            });

            if ((owner as string).toLowerCase() === address.toLowerCase()) {
              // Get token data
              const tokenData = await publicClient.readContract({
                address: cipherNFTAddress,
                abi: CIPHER_NFT_ABI,
                functionName: 'tokenData',
                args: [tokenId],
              });

              const [cipherId, phraseId, isSoulbound, originalOwner] = tokenData;

              // Get cipher name
              let cipherName = `Cipher #${cipherId}`;
              try {
                const cipherData = await publicClient.readContract({
                  address: cipherRegistryAddress,
                  abi: CIPHER_REGISTRY_ABI,
                  functionName: 'ciphers',
                  args: [cipherId],
                });
                cipherName = cipherData[1]; // name is second element
              } catch {
                // Use default name
              }

              // Get mint timestamp from CipherMinted event
              const mintEvents = await publicClient.getLogs({
                address: cipherNFTAddress,
                event: CIPHER_MINTED_EVENT,
                args: { tokenId },
                fromBlock: 'earliest',
                toBlock: 'latest',
              });

              let mintedAt = new Date();
              let blockNumber = 0n;

              if (mintEvents.length > 0) {
                const block = await publicClient.getBlock({
                  blockNumber: mintEvents[0].blockNumber,
                });
                mintedAt = new Date(Number(block.timestamp) * 1000);
                blockNumber = mintEvents[0].blockNumber;
              }

              ownedNFTs.push({
                tokenId,
                cipherId,
                cipherName,
                phraseId: phraseId as `0x${string}`,
                isSoulbound,
                originalOwner: originalOwner as `0x${string}`,
                currentOwner: owner as `0x${string}`,
                mintedAt,
                blockNumber,
              });
            }
          } catch {
            // Token doesn't exist or was burned
          }
        }

        // Sort by mint date, most recent first
        ownedNFTs.sort((a, b) => Number(b.blockNumber - a.blockNumber));

        setCipherNFTs(ownedNFTs);
      } catch (err) {
        console.error('Error fetching CipherNFTs from chain:', err);
        setError(err instanceof Error ? err : new Error('Failed to fetch CipherNFTs'));
      } finally {
        setIsLoading(false);
      }
    };

    fetchCipherNFTs();
  }, [address, publicClient]);

  return {
    data: cipherNFTs,
    isLoading,
    error,
    refetch: () => {
      if (address && publicClient) {
        setCipherNFTs([]);
        setIsLoading(true);
      }
    },
  };
}

/**
 * Hook to fetch all CipherNFTs (for gallery/explore view)
 */
export function useAllCipherNFTsOnChain(limit = 50) {
  const publicClient = usePublicClient({ chainId: baseSepolia.id });

  const [cipherNFTs, setCipherNFTs] = useState<OwnedCipherNFT[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!publicClient) return;

    const fetchAllCipherNFTs = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const cipherNFTAddress = CONTRACT_ADDRESSES.baseSepolia.cipherNFT;
        const cipherRegistryAddress = CONTRACT_ADDRESSES.baseSepolia.cipherRegistry;

        if (cipherNFTAddress === '0x0000000000000000000000000000000000000000') {
          setCipherNFTs([]);
          setIsLoading(false);
          return;
        }

        // Get all CipherMinted events
        const logs = await publicClient.getLogs({
          address: cipherNFTAddress,
          event: CIPHER_MINTED_EVENT,
          fromBlock: 'earliest',
          toBlock: 'latest',
        });

        // Process most recent events first
        const recentLogs = logs.slice(-limit).reverse();
        const allNFTs: OwnedCipherNFT[] = [];

        for (const log of recentLogs) {
          const { tokenId, owner, cipherId, phraseId, isSoulbound } = log.args as {
            tokenId: bigint;
            owner: `0x${string}`;
            cipherId: number;
            phraseId: `0x${string}`;
            isSoulbound: boolean;
          };

          try {
            // Get current owner
            const currentOwner = await publicClient.readContract({
              address: cipherNFTAddress,
              abi: CIPHER_NFT_ABI,
              functionName: 'ownerOf',
              args: [tokenId],
            });

            // Get cipher name
            let cipherName = `Cipher #${cipherId}`;
            try {
              const cipherData = await publicClient.readContract({
                address: cipherRegistryAddress,
                abi: CIPHER_REGISTRY_ABI,
                functionName: 'ciphers',
                args: [cipherId],
              });
              cipherName = cipherData[1];
            } catch {
              // Use default
            }

            const block = await publicClient.getBlock({
              blockNumber: log.blockNumber,
            });

            allNFTs.push({
              tokenId,
              cipherId,
              cipherName,
              phraseId,
              isSoulbound,
              originalOwner: owner,
              currentOwner: currentOwner as `0x${string}`,
              mintedAt: new Date(Number(block.timestamp) * 1000),
              blockNumber: log.blockNumber,
            });
          } catch {
            // Token might be burned
          }
        }

        setCipherNFTs(allNFTs);
      } catch (err) {
        console.error('Error fetching all CipherNFTs:', err);
        setError(err instanceof Error ? err : new Error('Failed to fetch CipherNFTs'));
      } finally {
        setIsLoading(false);
      }
    };

    fetchAllCipherNFTs();
  }, [publicClient, limit]);

  return { data: cipherNFTs, isLoading, error };
}
