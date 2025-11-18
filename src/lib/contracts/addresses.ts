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

// Contract addresses - Base Sepolia deployed 2025-11-18
export const CONTRACT_ADDRESSES = {
  baseSepolia: {
    priceOracle: '0x743477d49ADA434277222809F2bEDc7397be990A' as `0x${string}`,
    phraseRegistry: '0x45402292096278eCf1e55e9d0cec94af034215C1' as `0x${string}`,
    controller: '0x985EaA39418fDd4913D9C2352246900E864c5059' as `0x${string}`,
    ensBridge: '0xdF26EC1dF04250A38faA880352B007FB762b5D43' as `0x${string}`,
    soulboundColorsphere: '0x4401046DA7f0F38b3A58DEDF53d9340FD61622c6' as `0x${string}`,
    cipherRegistry: '0xdbe53A666b5C6138cEAa25665f1A7FbF97f7afac' as `0x${string}`,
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
