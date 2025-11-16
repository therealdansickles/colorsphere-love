// Contract addresses for different networks
// This file will be auto-populated after deployment

export interface ContractAddresses {
  priceOracle: `0x${string}`;
  phraseRegistry: `0x${string}`;
  controller: `0x${string}`;
  ensBridge: `0x${string}`;
  soulboundColorsphere: `0x${string}`;
  cipherRegistry: `0x${string}`;
}

// Placeholder addresses - will be replaced after deployment
export const CONTRACT_ADDRESSES = {
  baseSepolia: {
    priceOracle: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    phraseRegistry: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    controller: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    ensBridge: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    soulboundColorsphere: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    cipherRegistry: '0x0000000000000000000000000000000000000000' as `0x${string}`,
  },
  base: {
    priceOracle: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    phraseRegistry: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    controller: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    ensBridge: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    soulboundColorsphere: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    cipherRegistry: '0x0000000000000000000000000000000000000000' as `0x${string}`,
  },
} as const;

export function getContractAddresses(chainId: number): ContractAddresses | null {
  if (chainId === 84532) return CONTRACT_ADDRESSES.baseSepolia;
  if (chainId === 8453) return CONTRACT_ADDRESSES.base;
  return null;
}
