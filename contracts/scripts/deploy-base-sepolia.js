const hre = require('hardhat');
const fs = require('fs');
const path = require('path');

/**
 * Deployment script for Colorsphere contracts on Base Sepolia testnet.
 * 
 * Run this script with:
 *   npx hardhat run contracts/scripts/deploy-base-sepolia.js --network baseSepolia
 * 
 * Make sure you have:
 * 1. Compiled the contracts: npx hardhat compile
 * 2. Set DEPLOYER_PRIVATE_KEY in your environment
 * 3. Funded your deployer address with Base Sepolia ETH
 */
async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log('Deploying contracts with account:', deployer.address);
  const balance = await deployer.getBalance();
  console.log('Account balance:', hre.ethers.utils.formatEther(balance), 'ETH');

  // ---------------------------------------------------------------------------
  // 1. Deploy the price oracle
  // Testnet-friendly prices (much lower than mainnet)
  const wordPrices = [
    hre.ethers.BigNumber.from(0), // 0th index unused
    hre.ethers.BigNumber.from(0), // 1‑letter names (reserved)
    hre.ethers.utils.parseEther('0.001').div(365 * 24 * 3600), // 2‑letters: 0.001 ETH/year
    hre.ethers.utils.parseEther('0.0005').div(365 * 24 * 3600), // 3‑letters: 0.0005 ETH/year
    hre.ethers.utils.parseEther('0.0002').div(365 * 24 * 3600), // 4‑letters: 0.0002 ETH/year
    hre.ethers.utils.parseEther('0.0001').div(365 * 24 * 3600), // 5‑letters: 0.0001 ETH/year
    hre.ethers.utils.parseEther('0.00005').div(365 * 24 * 3600) // 6+ letters: 0.00005 ETH/year
  ];
  const phrasePrice = hre.ethers.utils.parseEther('0.00005').div(365 * 24 * 3600); // flat 0.00005 ETH/year
  
  console.log('\n📋 Deploying PriceOracle...');
  const PriceOracle = await hre.ethers.getContractFactory('ColorspherePriceOracle');
  const priceOracle = await PriceOracle.deploy(wordPrices, phrasePrice);
  await priceOracle.deployed();
  console.log('✅ PriceOracle deployed to:', priceOracle.address);

  // ---------------------------------------------------------------------------
  // 2. Deploy the registry
  console.log('\n📋 Deploying PhraseRegistry...');
  const Registry = await hre.ethers.getContractFactory('ColorspherePhraseRegistry');
  const registry = await Registry.deploy(deployer.address);
  await registry.deployed();
  console.log('✅ PhraseRegistry deployed to:', registry.address);

  // ---------------------------------------------------------------------------
  // 3. Deploy the controller
  console.log('\n📋 Deploying Controller...');
  const Controller = await hre.ethers.getContractFactory('ColorsphereController');
  const controller = await Controller.deploy(registry.address, priceOracle.address);
  await controller.deployed();
  console.log('✅ Controller deployed to:', controller.address);

  // Set the controller on the registry
  console.log('\n🔧 Setting controller on registry...');
  const txSetController = await registry.setController(controller.address);
  await txSetController.wait();
  console.log('✅ Controller set on the registry');

  // ---------------------------------------------------------------------------
  // 4. Deploy the ENS bridge
  // For Base Sepolia, we'll use placeholder addresses since ENS is not on Base
  // These can be updated later if needed
  const NAME_WRAPPER_ADDRESS = process.env.ENS_WRAPPER || '0x0000000000000000000000000000000000000000';
  const BASE_REGISTRAR_ADDRESS = process.env.ENS_REGISTRAR || '0x0000000000000000000000000000000000000000';
  
  console.log('\n📋 Deploying ENSBridge...');
  const ENSBridge = await hre.ethers.getContractFactory('ColorsphereENSBridge');
  const ensBridge = await ENSBridge.deploy(NAME_WRAPPER_ADDRESS, BASE_REGISTRAR_ADDRESS);
  await ensBridge.deployed();
  console.log('✅ ENSBridge deployed to:', ensBridge.address);

  // ---------------------------------------------------------------------------
  // 5. Deploy the soulbound registry
  console.log('\n📋 Deploying SoulboundColorsphere...');
  const Soulbound = await hre.ethers.getContractFactory('SoulboundColorsphere');
  const soulbound = await Soulbound.deploy();
  await soulbound.deployed();
  console.log('✅ SoulboundColorsphere deployed to:', soulbound.address);

  // ---------------------------------------------------------------------------
  // 6. Deploy the cipher registry
  console.log('\n📋 Deploying CipherRegistry...');
  const CipherRegistry = await hre.ethers.getContractFactory('CipherRegistry');
  const cipherRegistry = await CipherRegistry.deploy();
  await cipherRegistry.deployed();
  console.log('✅ CipherRegistry deployed to:', cipherRegistry.address);

  // ---------------------------------------------------------------------------
  // Save deployment addresses
  const deploymentData = {
    network: 'baseSepolia',
    chainId: 84532,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {
      PriceOracle: priceOracle.address,
      PhraseRegistry: registry.address,
      Controller: controller.address,
      ENSBridge: ensBridge.address,
      SoulboundColorsphere: soulbound.address,
      CipherRegistry: cipherRegistry.address
    }
  };

  const deploymentsDir = path.join(__dirname, '../../src/lib/contracts/deployments');
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  const deploymentPath = path.join(deploymentsDir, 'baseSepolia.json');
  fs.writeFileSync(deploymentPath, JSON.stringify(deploymentData, null, 2));

  console.log('\n🎉 Deployment complete!');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('📊 Deployed Contract Addresses:');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('PriceOracle:         ', priceOracle.address);
  console.log('PhraseRegistry:      ', registry.address);
  console.log('Controller:          ', controller.address);
  console.log('ENSBridge:           ', ensBridge.address);
  console.log('SoulboundColorsphere:', soulbound.address);
  console.log('CipherRegistry:      ', cipherRegistry.address);
  console.log('═══════════════════════════════════════════════════════════');
  console.log('\n💾 Deployment data saved to:', deploymentPath);
  console.log('\n🔍 Verify contracts on BaseScan:');
  console.log('https://sepolia.basescan.org/address/' + controller.address);
  console.log('\n🔄 Next steps:');
  console.log('  1. Copy ABIs:    node contracts/scripts/copy-abis.js');
  console.log('  2. Update addrs: node contracts/scripts/update-frontend-addresses.js');
  console.log('  3. Test at:      /mint in your app');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
