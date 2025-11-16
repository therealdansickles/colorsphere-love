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
}

// Deployed contract addresses
export const CONTRACT_ADDRESSES = {
  baseSepolia: {
    priceOracle: '${deployment.contracts.priceOracle}' as \`0x\${string}\`,
    phraseRegistry: '${deployment.contracts.phraseRegistry}' as \`0x\${string}\`,
    controller: '${deployment.contracts.controller}' as \`0x\${string}\`,
    ensBridge: '${deployment.contracts.ensBridge}' as \`0x\${string}\`,
    soulboundColorsphere: '${deployment.contracts.soulboundColorsphere}' as \`0x\${string}\`,
    cipherRegistry: '${deployment.contracts.cipherRegistry}' as \`0x\${string}\`,
  },
  base: {
    priceOracle: '0x0000000000000000000000000000000000000000' as \`0x\${string}\`,
    phraseRegistry: '0x0000000000000000000000000000000000000000' as \`0x\${string}\`,
    controller: '0x0000000000000000000000000000000000000000' as \`0x\${string}\`,
    ensBridge: '0x0000000000000000000000000000000000000000' as \`0x\${string}\`,
    soulboundColorsphere: '0x0000000000000000000000000000000000000000' as \`0x\${string}\`,
    cipherRegistry: '0x0000000000000000000000000000000000000000' as \`0x\${string}\`,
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
console.log('  PriceOracle:', deployment.contracts.priceOracle);
console.log('  PhraseRegistry:', deployment.contracts.phraseRegistry);
console.log('  Controller:', deployment.contracts.controller);
console.log('  ENSBridge:', deployment.contracts.ensBridge);
console.log('  SoulboundColorsphere:', deployment.contracts.soulboundColorsphere);
console.log('  CipherRegistry:', deployment.contracts.cipherRegistry);
