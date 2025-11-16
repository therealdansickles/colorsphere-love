import { CONTRACT_ADDRESSES } from './addresses';

const PLACEHOLDER_ADDRESS = '0x0000000000000000000000000000000000000000';

/**
 * Check if contracts are deployed (not placeholder addresses)
 */
export function isContractsConfigured(): boolean {
  const addresses = CONTRACT_ADDRESSES.baseSepolia;
  
  return (
    addresses.priceOracle !== PLACEHOLDER_ADDRESS &&
    addresses.phraseRegistry !== PLACEHOLDER_ADDRESS &&
    addresses.controller !== PLACEHOLDER_ADDRESS
  );
}

/**
 * Get a human-readable status message
 */
export function getContractStatus(): string {
  if (isContractsConfigured()) {
    return 'Contracts configured';
  }
  return 'Contracts not yet deployed. Minting will be enabled after deployment.';
}
