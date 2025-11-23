const fs = require('fs');
const path = require('path');

/**
 * Helper script to copy compiled ABIs to the frontend directory
 * Run after compilation: node contracts/scripts/copy-abis.js
 */

const contracts = [
  'ColorspherePriceOracle',
  'ColorspherePhraseRegistry',
  'ColorsphereController',
  'ColorsphereENSBridge',
  'CipherRegistry',
  'SoulboundColorsphere',
  'CipherNFT',
  'L1IdentityVerifier'
];

const artifactsDir = path.join(__dirname, '../artifacts/contracts');
const abiDir = path.join(__dirname, '../../src/lib/contracts/abis');

// Ensure ABI directory exists
if (!fs.existsSync(abiDir)) {
  fs.mkdirSync(abiDir, { recursive: true });
}

console.log('📋 Copying contract ABIs...\n');

contracts.forEach(contractName => {
  const artifactPath = path.join(artifactsDir, `${contractName}.sol`, `${contractName}.json`);
  
  if (!fs.existsSync(artifactPath)) {
    console.log(`⚠️  ${contractName}: Artifact not found, skipping...`);
    return;
  }

  const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
  const abi = artifact.abi;
  
  const abiPath = path.join(abiDir, `${contractName}.json`);
  fs.writeFileSync(abiPath, JSON.stringify(abi, null, 2));
  
  console.log(`✅ ${contractName}: ABI copied`);
});

console.log('\n✨ Done! ABIs are ready in src/lib/contracts/abis/');
