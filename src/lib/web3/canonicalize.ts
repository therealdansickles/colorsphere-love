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
 * Validate phrase meets requirements
 */
export function validatePhrase(phrase: string): { valid: boolean; error?: string } {
  if (!phrase || phrase.trim().length === 0) {
    return { valid: false, error: 'Phrase cannot be empty' };
  }

  const canonical = canonicalizePhrase(phrase);
  
  if (canonical.length > 280) {
    return { valid: false, error: 'Phrase must be 280 characters or less' };
  }

  return { valid: true };
}
