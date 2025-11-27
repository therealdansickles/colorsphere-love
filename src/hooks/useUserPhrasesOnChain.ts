import { useEffect, useState } from 'react';
import { usePublicClient, useAccount } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { parseAbiItem, type Log } from 'viem';
import { CONTRACT_ADDRESSES } from '@/lib/contracts/addresses';

// Event signatures
const NAME_REGISTERED_EVENT = parseAbiItem(
  'event NameRegistered(string phrase, bytes32 phraseId, address owner, uint256 expiry)'
);

const NAME_RENEWED_EVENT = parseAbiItem(
  'event NameRenewed(bytes32 indexed phraseId, uint256 newExpiry)'
);

// Simplified ABI for reading current state
const PHRASE_REGISTRY_ABI = [
  {
    name: 'ownerOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [{ name: '', type: 'address' }],
  },
  {
    name: 'expiry',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'phraseId', type: 'bytes32' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
] as const;

export interface OwnedPhrase {
  phrase: string;
  phraseId: `0x${string}`;
  owner: `0x${string}`;
  expiry: bigint;
  expiryDate: Date;
  mintedAt: Date;
  blockNumber: bigint;
}

/**
 * Hook to fetch user's owned phrases directly from the blockchain
 * Reads NameRegistered events from the Controller contract and verifies current ownership
 */
export function useUserPhrasesOnChain() {
  const { address } = useAccount();
  const publicClient = usePublicClient({ chainId: baseSepolia.id });

  const [phrases, setPhrases] = useState<OwnedPhrase[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!address || !publicClient) {
      setPhrases([]);
      return;
    }

    const fetchPhrases = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const controllerAddress = CONTRACT_ADDRESSES.baseSepolia.controller;
        const registryAddress = CONTRACT_ADDRESSES.baseSepolia.phraseRegistry;

        if (controllerAddress === '0x0000000000000000000000000000000000000000') {
          setPhrases([]);
          setIsLoading(false);
          return;
        }

        // Fetch all NameRegistered events from the Controller
        // The Controller emits events with the full phrase string
        const logs = await publicClient.getLogs({
          address: controllerAddress,
          event: NAME_REGISTERED_EVENT,
          fromBlock: 'earliest',
          toBlock: 'latest',
        });

        // Also fetch renewal events to get updated expiry times
        const renewalLogs = await publicClient.getLogs({
          address: registryAddress,
          event: NAME_RENEWED_EVENT,
          fromBlock: 'earliest',
          toBlock: 'latest',
        });

        // Build a map of phraseId -> latest expiry from renewals
        const renewalMap = new Map<string, bigint>();
        for (const log of renewalLogs) {
          const phraseId = log.args.phraseId as `0x${string}`;
          const newExpiry = log.args.newExpiry as bigint;
          const existing = renewalMap.get(phraseId);
          if (!existing || newExpiry > existing) {
            renewalMap.set(phraseId, newExpiry);
          }
        }

        // Filter and verify current ownership
        const ownedPhrases: OwnedPhrase[] = [];

        for (const log of logs) {
          const { phrase, phraseId, owner, expiry } = log.args as {
            phrase: string;
            phraseId: `0x${string}`;
            owner: `0x${string}`;
            expiry: bigint;
          };

          // Check if user is still the current owner
          try {
            const currentOwner = await publicClient.readContract({
              address: registryAddress,
              abi: PHRASE_REGISTRY_ABI,
              functionName: 'ownerOf',
              args: [BigInt(phraseId)],
            });

            if (currentOwner.toLowerCase() === address.toLowerCase()) {
              // Get the latest expiry (might have been renewed)
              const currentExpiry = await publicClient.readContract({
                address: registryAddress,
                abi: PHRASE_REGISTRY_ABI,
                functionName: 'expiry',
                args: [phraseId],
              });

              // Get block timestamp for mint date
              const block = await publicClient.getBlock({
                blockNumber: log.blockNumber,
              });

              ownedPhrases.push({
                phrase,
                phraseId,
                owner: currentOwner as `0x${string}`,
                expiry: currentExpiry,
                expiryDate: new Date(Number(currentExpiry) * 1000),
                mintedAt: new Date(Number(block.timestamp) * 1000),
                blockNumber: log.blockNumber,
              });
            }
          } catch (err) {
            // Token might not exist anymore (expired and reclaimed)
            console.debug(`Phrase ${phraseId} no longer exists or not owned`);
          }
        }

        // Sort by mint date, most recent first
        ownedPhrases.sort((a, b) => Number(b.blockNumber - a.blockNumber));

        setPhrases(ownedPhrases);
      } catch (err) {
        console.error('Error fetching phrases from chain:', err);
        setError(err instanceof Error ? err : new Error('Failed to fetch phrases'));
      } finally {
        setIsLoading(false);
      }
    };

    fetchPhrases();
  }, [address, publicClient]);

  return {
    data: phrases,
    isLoading,
    error,
    refetch: () => {
      // Trigger re-fetch by updating address dependency
      if (address && publicClient) {
        setPhrases([]);
        setIsLoading(true);
      }
    },
  };
}

/**
 * Hook to fetch all registered phrases (for explore/gallery view)
 * Returns phrases from all users
 */
export function useAllPhrasesOnChain(limit = 50) {
  const publicClient = usePublicClient({ chainId: baseSepolia.id });

  const [phrases, setPhrases] = useState<OwnedPhrase[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!publicClient) return;

    const fetchAllPhrases = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const controllerAddress = CONTRACT_ADDRESSES.baseSepolia.controller;
        const registryAddress = CONTRACT_ADDRESSES.baseSepolia.phraseRegistry;

        if (controllerAddress === '0x0000000000000000000000000000000000000000') {
          setPhrases([]);
          setIsLoading(false);
          return;
        }

        // Fetch all NameRegistered events
        const logs = await publicClient.getLogs({
          address: controllerAddress,
          event: NAME_REGISTERED_EVENT,
          fromBlock: 'earliest',
          toBlock: 'latest',
        });

        // Process most recent events first (up to limit)
        const recentLogs = logs.slice(-limit).reverse();
        const allPhrases: OwnedPhrase[] = [];

        for (const log of recentLogs) {
          const { phrase, phraseId, owner } = log.args as {
            phrase: string;
            phraseId: `0x${string}`;
            owner: `0x${string}`;
          };

          try {
            // Get current owner and expiry
            const [currentOwner, currentExpiry] = await Promise.all([
              publicClient.readContract({
                address: registryAddress,
                abi: PHRASE_REGISTRY_ABI,
                functionName: 'ownerOf',
                args: [BigInt(phraseId)],
              }),
              publicClient.readContract({
                address: registryAddress,
                abi: PHRASE_REGISTRY_ABI,
                functionName: 'expiry',
                args: [phraseId],
              }),
            ]);

            const block = await publicClient.getBlock({
              blockNumber: log.blockNumber,
            });

            allPhrases.push({
              phrase,
              phraseId,
              owner: currentOwner as `0x${string}`,
              expiry: currentExpiry,
              expiryDate: new Date(Number(currentExpiry) * 1000),
              mintedAt: new Date(Number(block.timestamp) * 1000),
              blockNumber: log.blockNumber,
            });
          } catch (err) {
            // Token might be expired/burned
            console.debug(`Phrase ${phraseId} no longer exists`);
          }
        }

        setPhrases(allPhrases);
      } catch (err) {
        console.error('Error fetching all phrases:', err);
        setError(err instanceof Error ? err : new Error('Failed to fetch phrases'));
      } finally {
        setIsLoading(false);
      }
    };

    fetchAllPhrases();
  }, [publicClient, limit]);

  return { data: phrases, isLoading, error };
}
