// Contract addresses for different networks
// Auto-generated from deployment data

// L2 contracts (Base)
export interface ContractAddresses {
  priceOracle: `0x${string}`;
  phraseRegistry: `0x${string}`;
  controller: `0x${string}`;
  ensBridge: `0x${string}`;
  soulboundColorsphere: `0x${string}`;
  cipherRegistry: `0x${string}`;
  cipherNFT: `0x${string}`;
  l1IdentityVerifier: `0x${string}`;
}

// L1 contracts (Ethereum) - only SoulboundColorsphere for identity anchor
export interface L1ContractAddresses {
  soulboundColorsphere: `0x${string}`;
}

// L1 Ethereum contract addresses
export const L1_CONTRACT_ADDRESSES = {
  // Ethereum Sepolia (L1 testnet)
  sepolia: {
    // TODO: Deploy and update this address
    soulboundColorsphere: '0x0000000000000000000000000000000000000000' as `0x${string}`,
  },
  // Ethereum Mainnet (L1)
  mainnet: {
    soulboundColorsphere: '0x0000000000000000000000000000000000000000' as `0x${string}`,
  },
} as const;

// L2 Base contract addresses
export const CONTRACT_ADDRESSES = {
  baseSepolia: {
    priceOracle: '0xA16C1F19fE92cdB7f7FBd0a2CEbc6dA11F2Ea34e' as `0x${string}`,
    phraseRegistry: '0x2F43817eD96Bf18eDa00Aa5e33f341B759568DCE' as `0x${string}`,
    controller: '0x05c493E90fcc55d95a8cCa1B40150565C09663d3' as `0x${string}`,
    ensBridge: '0xf042F83cFB44717bD98D41BD0571F9bC2E502CF3' as `0x${string}`,
    soulboundColorsphere: '0x3F32B6018c32343C5c7c22786668Ce7624FeDaE1' as `0x${string}`,
    cipherRegistry: '0x2083aa742DeFA2813B79DC6a9eb519b5f480e535' as `0x${string}`,
    cipherNFT: '0xeb7d1c916fa69D07d48253062DA9940e353318C3' as `0x${string}`,
    l1IdentityVerifier: '0xDFfAadAbF10Ca3Ac8B313f5628534155c3522FaD' as `0x${string}`,
  },
  base: {
    priceOracle: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    phraseRegistry: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    controller: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    ensBridge: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    soulboundColorsphere: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    cipherRegistry: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    cipherNFT: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    l1IdentityVerifier: '0x0000000000000000000000000000000000000000' as `0x${string}`,
  },
} as const;

// Get L2 contract addresses by chain ID
export function getContractAddresses(chainId: number): ContractAddresses | null {
  if (chainId === 84532) return CONTRACT_ADDRESSES.baseSepolia;
  if (chainId === 8453) return CONTRACT_ADDRESSES.base;
  return null;
}

// Get L1 contract addresses by chain ID
export function getL1ContractAddresses(chainId: number): L1ContractAddresses | null {
  if (chainId === 11155111) return L1_CONTRACT_ADDRESSES.sepolia;
  if (chainId === 1) return L1_CONTRACT_ADDRESSES.mainnet;
  return null;
}
