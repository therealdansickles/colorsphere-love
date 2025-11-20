// Contract addresses for different networks
// Auto-generated from deployment data

export interface ContractAddresses {
  priceOracle: `0x${string}`;
  phraseRegistry: `0x${string}`;
  controller: `0x${string}`;
  ensBridge: `0x${string}`;
  soulboundColorsphere: `0x${string}`;
  cipherRegistry: `0x${string}`;
}

// Deployed contract addresses
export const CONTRACT_ADDRESSES = {
  baseSepolia: {
    priceOracle: '0x78Dd591eFB515284e16C055858c3344b77b764Ae' as `0x${string}`,
    phraseRegistry: '0x82BF2108c79132fa4a20bC3E77591186c8d82B4d' as `0x${string}`,
    controller: '0x4c837f7708e44c6268E46E0E62FE5811b9549693' as `0x${string}`,
    ensBridge: '0x98184359F5e3C11DB5C5f1Cc5665464CAEe7D784' as `0x${string}`,
    soulboundColorsphere: '0x6C4889CcCB5DAA39fe27d85ffd12F6D28fc569ff' as `0x${string}`,
    cipherRegistry: '0x40D643D103aa9bA664D033B7D6b707FA38E1000E' as `0x${string}`,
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
