/**
 * Reliable transaction confirmation utility using viem directly
 *
 * This addresses the issue where wagmi's useWaitForTransactionReceipt hook
 * doesn't reliably detect confirmations on Base Sepolia. By using viem's
 * waitForTransactionReceipt directly and parsing logs, we get more reliable
 * confirmation detection.
 */

import { PublicClient, decodeEventLog, Hash, TransactionReceipt } from 'viem';
import { baseSepolia } from 'viem/chains';
import ControllerABI from '@/lib/contracts/abis/ColorsphereController.json';

const CONTROLLER_ABI = ControllerABI as const;

export interface CommitmentMadeEvent {
  commitment: `0x${string}`;
  sender: `0x${string}`;
}

export interface NameRegisteredEvent {
  phrase: string;
  phraseId: `0x${string}`;
  owner: `0x${string}`;
  cost: bigint;
  expires: bigint;
}

export interface TransactionResult<T> {
  success: boolean;
  receipt: TransactionReceipt | null;
  event: T | null;
  error: string | null;
}

/**
 * Wait for a transaction receipt with configurable retries
 * More reliable than wagmi's hook on Base Sepolia
 */
export async function waitForReceipt(
  publicClient: PublicClient,
  hash: Hash,
  options: {
    maxRetries?: number;
    retryDelay?: number;
    timeout?: number;
  } = {}
): Promise<TransactionReceipt | null> {
  const { maxRetries = 30, retryDelay = 2000, timeout = 60000 } = options;

  const startTime = Date.now();
  let retries = 0;

  while (retries < maxRetries && Date.now() - startTime < timeout) {
    try {
      const receipt = await publicClient.waitForTransactionReceipt({
        hash,
        timeout: 10000, // 10 second timeout per attempt
        confirmations: 1,
      });

      if (receipt) {
        return receipt;
      }
    } catch (error) {
      // Log error but continue retrying
      console.log(`Receipt fetch attempt ${retries + 1} failed, retrying...`);
    }

    retries++;
    await new Promise((resolve) => setTimeout(resolve, retryDelay));
  }

  return null;
}

/**
 * Wait for commit transaction and extract CommitmentMade event
 */
export async function waitForCommitConfirmation(
  publicClient: PublicClient,
  hash: Hash,
  expectedCommitment: `0x${string}`,
  expectedSender: `0x${string}`
): Promise<TransactionResult<CommitmentMadeEvent>> {
  try {
    const receipt = await waitForReceipt(publicClient, hash);

    if (!receipt) {
      return {
        success: false,
        receipt: null,
        event: null,
        error: 'Transaction receipt not found after timeout',
      };
    }

    // Check if transaction succeeded
    if (receipt.status === 'reverted') {
      return {
        success: false,
        receipt,
        event: null,
        error: 'Transaction reverted on-chain',
      };
    }

    // Parse logs to find CommitmentMade event
    for (const log of receipt.logs) {
      try {
        const decoded = decodeEventLog({
          abi: CONTROLLER_ABI,
          data: log.data,
          topics: log.topics,
        });

        if (decoded.eventName === 'CommitmentMade') {
          const args = decoded.args as unknown as CommitmentMadeEvent;

          // Verify this is our commitment
          if (
            args.commitment.toLowerCase() === expectedCommitment.toLowerCase() &&
            args.sender.toLowerCase() === expectedSender.toLowerCase()
          ) {
            return {
              success: true,
              receipt,
              event: args,
              error: null,
            };
          }
        }
      } catch {
        // Not our event, continue
      }
    }

    // Transaction succeeded but we didn't find our event
    // This shouldn't happen but handle it gracefully
    return {
      success: true,
      receipt,
      event: null,
      error: null,
    };
  } catch (error) {
    return {
      success: false,
      receipt: null,
      event: null,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Wait for register transaction and extract NameRegistered event
 */
export async function waitForRegisterConfirmation(
  publicClient: PublicClient,
  hash: Hash,
  expectedPhraseId: `0x${string}`,
  expectedOwner: `0x${string}`
): Promise<TransactionResult<NameRegisteredEvent>> {
  try {
    const receipt = await waitForReceipt(publicClient, hash);

    if (!receipt) {
      return {
        success: false,
        receipt: null,
        event: null,
        error: 'Transaction receipt not found after timeout',
      };
    }

    // Check if transaction succeeded
    if (receipt.status === 'reverted') {
      return {
        success: false,
        receipt,
        event: null,
        error: 'Transaction reverted on-chain',
      };
    }

    // Parse logs to find NameRegistered event
    for (const log of receipt.logs) {
      try {
        const decoded = decodeEventLog({
          abi: CONTROLLER_ABI,
          data: log.data,
          topics: log.topics,
        });

        if (decoded.eventName === 'NameRegistered') {
          const args = decoded.args as unknown as NameRegisteredEvent;

          // Verify this is our registration
          if (
            args.phraseId.toLowerCase() === expectedPhraseId.toLowerCase() &&
            args.owner.toLowerCase() === expectedOwner.toLowerCase()
          ) {
            return {
              success: true,
              receipt,
              event: args,
              error: null,
            };
          }
        }
      } catch {
        // Not our event, continue
      }
    }

    // Transaction succeeded but we didn't find our event
    // This could happen if the phrase was already registered
    return {
      success: true,
      receipt,
      event: null,
      error: null,
    };
  } catch (error) {
    return {
      success: false,
      receipt: null,
      event: null,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Fallback: Query for event directly if receipt parsing fails
 * Uses getLogs to query historical events
 */
export async function queryCommitmentEvent(
  publicClient: PublicClient,
  controllerAddress: `0x${string}`,
  commitment: `0x${string}`,
  sender: `0x${string}`,
  fromBlock: bigint
): Promise<CommitmentMadeEvent | null> {
  try {
    const logs = await publicClient.getLogs({
      address: controllerAddress,
      event: {
        type: 'event',
        name: 'CommitmentMade',
        inputs: [
          { type: 'bytes32', name: 'commitment', indexed: true },
          { type: 'address', name: 'sender', indexed: true },
        ],
      },
      args: {
        commitment,
        sender,
      },
      fromBlock,
      toBlock: 'latest',
    });

    if (logs.length > 0) {
      const log = logs[0];
      return {
        commitment: log.args.commitment as `0x${string}`,
        sender: log.args.sender as `0x${string}`,
      };
    }

    return null;
  } catch (error) {
    console.error('Error querying commitment event:', error);
    return null;
  }
}

/**
 * Fallback: Query for NameRegistered event directly
 */
export async function queryNameRegisteredEvent(
  publicClient: PublicClient,
  controllerAddress: `0x${string}`,
  owner: `0x${string}`,
  fromBlock: bigint
): Promise<NameRegisteredEvent | null> {
  try {
    const logs = await publicClient.getLogs({
      address: controllerAddress,
      event: {
        type: 'event',
        name: 'NameRegistered',
        inputs: [
          { type: 'string', name: 'phrase', indexed: false },
          { type: 'bytes32', name: 'phraseId', indexed: false },
          { type: 'address', name: 'owner', indexed: true },
          { type: 'uint256', name: 'cost', indexed: false },
          { type: 'uint256', name: 'expires', indexed: false },
        ],
      },
      args: {
        owner,
      },
      fromBlock,
      toBlock: 'latest',
    });

    if (logs.length > 0) {
      // Return the most recent registration
      const log = logs[logs.length - 1];
      return {
        phrase: log.args.phrase as string,
        phraseId: log.args.phraseId as `0x${string}`,
        owner: log.args.owner as `0x${string}`,
        cost: log.args.cost as bigint,
        expires: log.args.expires as bigint,
      };
    }

    return null;
  } catch (error) {
    console.error('Error querying NameRegistered event:', error);
    return null;
  }
}
