// Contract addresses for different networks
// This file will be auto-populated after deployment

export interface ContractAddresses {
  PriceOracle: string;
  PhraseRegistry: string;
  Controller: string;
  ENSBridge: string;
  SoulboundColorsphere: string;
  CipherRegistry: string;
}

export const CONTRACT_ADDRESSES: Record<number, ContractAddresses> = {
  // Base Sepolia (testnet)
  84532: {
    PriceOracle: '',
    PhraseRegistry: '',
    Controller: '',
    ENSBridge: '',
    SoulboundColorsphere: '',
    CipherRegistry: '',
  },
  // Base Mainnet (for future production deployment)
  8453: {
    PriceOracle: '',
    PhraseRegistry: '',
    Controller: '',
    ENSBridge: '',
    SoulboundColorsphere: '',
    CipherRegistry: '',
  },
};

export function getContractAddresses(chainId: number): ContractAddresses | null {
  return CONTRACT_ADDRESSES[chainId] || null;
}

export function getContractAddress(
  chainId: number,
  contractName: keyof ContractAddresses
): string | null {
  const addresses = getContractAddresses(chainId);
  return addresses ? addresses[contractName] : null;
}
