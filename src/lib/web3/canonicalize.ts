import { keccak256, toBytes } from 'viem';

/**
 * Canonicalize a phrase to match Solidity logic:
 * - Convert to lowercase
 * - Trim leading/trailing whitespace
 * - Collapse multiple spaces to single space
 */
export function canonicalizePhrase(phrase: string): string {
  return phrase
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Generate phraseId from canonicalized phrase (matches Solidity keccak256)
 */
export function getPhraseId(phrase: string): `0x${string}` {
  const canonical = canonicalizePhrase(phrase);
  return keccak256(toBytes(canonical));
}

/**
 * Check if a string is a wallet address (0x + 40 hex chars)
 * Returns true for strings like "0x742d35Cc6634C0532925a3b844Bc454e4438f44e"
 * Returns false for strings like "0xfarmer" or "hello0x123"
 */
export function isWalletAddress(phrase: string): boolean {
  // Must be exactly 42 characters (0x + 40 hex chars)
  if (phrase.length !== 42) return false;

  // Must start with 0x or 0X
  if (!phrase.startsWith('0x') && !phrase.startsWith('0X')) return false;

  // All remaining characters must be hex
  const hexPart = phrase.slice(2);
  return /^[0-9a-fA-F]{40}$/.test(hexPart);
}

/**
 * Validate phrase meets requirements
 */
export function validatePhrase(
  phrase: string,
  userAddress?: string
): { valid: boolean; error?: string } {
  if (!phrase || phrase.trim().length === 0) {
    return { valid: false, error: 'Phrase cannot be empty' };
  }

  const canonical = canonicalizePhrase(phrase);

  if (canonical.length > 280) {
    return { valid: false, error: 'Phrase must be 280 characters or less' };
  }

  // Check for wallet address blocking
  if (isWalletAddress(phrase.trim())) {
    // Allow users to register their own wallet address
    if (userAddress && phrase.trim().toLowerCase() === userAddress.toLowerCase()) {
      return { valid: true };
    }
    return {
      valid: false,
      error: 'Cannot register wallet addresses. You can only register your own wallet address.'
    };
  }

  return { valid: true };
}
