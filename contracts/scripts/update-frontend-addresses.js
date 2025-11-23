const fs = require('fs');
const path = require('path');

/**
 * Helper script to update frontend contract addresses after deployment
 * Run after deployment: node contracts/scripts/update-frontend-addresses.js
 */

const deploymentPath = path.join(__dirname, '../../src/lib/contracts/deployments/baseSepolia.json');
const addressesPath = path.join(__dirname, '../../src/lib/contracts/addresses.ts');

if (!fs.existsSync(deploymentPath)) {
  console.error('❌ Deployment file not found. Please deploy contracts first.');
  process.exit(1);
}

const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));

const addressesContent = `// Contract addresses for different networks
// Auto-generated from deployment data

export interface ContractAddresses {
  priceOracle: \`0x\${string}\`;
  phraseRegistry: \`0x\${string}\`;
  controller: \`0x\${string}\`;
  ensBridge: \`0x\${string}\`;
  soulboundColorsphere: \`0x\${string}\`;
  cipherRegistry: \`0x\${string}\`;
  cipherNFT: \`0x\${string}\`;
  l1IdentityVerifier: \`0x\${string}\`;
}

// Deployed contract addresses
export const CONTRACT_ADDRESSES = {
  baseSepolia: {
    priceOracle: '${deployment.contracts.PriceOracle}' as \`0x\${string}\`,
    phraseRegistry: '${deployment.contracts.PhraseRegistry}' as \`0x\${string}\`,
    controller: '${deployment.contracts.Controller}' as \`0x\${string}\`,
    ensBridge: '${deployment.contracts.ENSBridge}' as \`0x\${string}\`,
    soulboundColorsphere: '${deployment.contracts.SoulboundColorsphere}' as \`0x\${string}\`,
    cipherRegistry: '${deployment.contracts.CipherRegistry}' as \`0x\${string}\`,
    cipherNFT: '${deployment.contracts.CipherNFT}' as \`0x\${string}\`,
    l1IdentityVerifier: '${deployment.contracts.L1IdentityVerifier}' as \`0x\${string}\`,
  },
  base: {
    priceOracle: '0x0000000000000000000000000000000000000000' as \`0x\${string}\`,
    phraseRegistry: '0x0000000000000000000000000000000000000000' as \`0x\${string}\`,
    controller: '0x0000000000000000000000000000000000000000' as \`0x\${string}\`,
    ensBridge: '0x0000000000000000000000000000000000000000' as \`0x\${string}\`,
    soulboundColorsphere: '0x0000000000000000000000000000000000000000' as \`0x\${string}\`,
    cipherRegistry: '0x0000000000000000000000000000000000000000' as \`0x\${string}\`,
    cipherNFT: '0x0000000000000000000000000000000000000000' as \`0x\${string}\`,
    l1IdentityVerifier: '0x0000000000000000000000000000000000000000' as \`0x\${string}\`,
  },
} as const;

export function getContractAddresses(chainId: number): ContractAddresses | null {
  if (chainId === 84532) return CONTRACT_ADDRESSES.baseSepolia;
  if (chainId === 8453) return CONTRACT_ADDRESSES.base;
  return null;
}
`;

fs.writeFileSync(addressesPath, addressesContent);

console.log('✅ Frontend addresses updated successfully!');
console.log('\nDeployed addresses:');
console.log('  PriceOracle:', deployment.contracts.PriceOracle);
console.log('  PhraseRegistry:', deployment.contracts.PhraseRegistry);
console.log('  Controller:', deployment.contracts.Controller);
console.log('  ENSBridge:', deployment.contracts.ENSBridge);
console.log('  SoulboundColorsphere:', deployment.contracts.SoulboundColorsphere);
console.log('  CipherRegistry:', deployment.contracts.CipherRegistry);
console.log('  CipherNFT:', deployment.contracts.CipherNFT);
console.log('  L1IdentityVerifier:', deployment.contracts.L1IdentityVerifier);
