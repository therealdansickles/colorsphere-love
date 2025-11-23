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
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log('Account balance:', hre.ethers.formatEther(balance), 'ETH');

  // ---------------------------------------------------------------------------
  // 1. Deploy the price oracle
  // Testnet-friendly prices (much lower than mainnet)
  const SECONDS_PER_YEAR = BigInt(365 * 24 * 3600);
  const wordPrices = [
    BigInt(0), // 0th index unused
    BigInt(0), // 1-letter names (reserved)
    hre.ethers.parseEther('0.001') / SECONDS_PER_YEAR, // 2-letters: 0.001 ETH/year
    hre.ethers.parseEther('0.0005') / SECONDS_PER_YEAR, // 3-letters: 0.0005 ETH/year
    hre.ethers.parseEther('0.0002') / SECONDS_PER_YEAR, // 4-letters: 0.0002 ETH/year
    hre.ethers.parseEther('0.0001') / SECONDS_PER_YEAR, // 5-letters: 0.0001 ETH/year
    hre.ethers.parseEther('0.00005') / SECONDS_PER_YEAR // 6+ letters: 0.00005 ETH/year
  ];
  const phrasePrice = hre.ethers.parseEther('0.00005') / SECONDS_PER_YEAR; // flat 0.00005 ETH/year
  
  console.log('\n📋 Deploying PriceOracle...');
  const PriceOracle = await hre.ethers.getContractFactory('ColorspherePriceOracle');
  const priceOracle = await PriceOracle.deploy(wordPrices, phrasePrice);
  await priceOracle.waitForDeployment();
  const priceOracleAddress = await priceOracle.getAddress();
  console.log('✅ PriceOracle deployed to:', priceOracleAddress);

  // ---------------------------------------------------------------------------
  // 2. Deploy the registry
  console.log('\n📋 Deploying PhraseRegistry...');
  const Registry = await hre.ethers.getContractFactory('ColorspherePhraseRegistry');
  const registry = await Registry.deploy(deployer.address);
  await registry.waitForDeployment();
  const registryAddress = await registry.getAddress();
  console.log('✅ PhraseRegistry deployed to:', registryAddress);

  // ---------------------------------------------------------------------------
  // 3. Deploy the controller
  console.log('\n📋 Deploying Controller...');
  const Controller = await hre.ethers.getContractFactory('ColorsphereController');
  const controller = await Controller.deploy(registryAddress, priceOracleAddress);
  await controller.waitForDeployment();
  const controllerAddress = await controller.getAddress();
  console.log('✅ Controller deployed to:', controllerAddress);

  // Set the controller on the registry
  console.log('\n🔧 Setting controller on registry...');
  const txSetController = await registry.setController(controllerAddress);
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
  await ensBridge.waitForDeployment();
  const ensBridgeAddress = await ensBridge.getAddress();
  console.log('✅ ENSBridge deployed to:', ensBridgeAddress);

  // ---------------------------------------------------------------------------
  // 5. Deploy the soulbound registry
  console.log('\n📋 Deploying SoulboundColorsphere...');
  const Soulbound = await hre.ethers.getContractFactory('SoulboundColorsphere');
  const soulbound = await Soulbound.deploy();
  await soulbound.waitForDeployment();
  const soulboundAddress = await soulbound.getAddress();
  console.log('✅ SoulboundColorsphere deployed to:', soulboundAddress);

  // ---------------------------------------------------------------------------
  // 6. Deploy the cipher registry
  console.log('\n📋 Deploying CipherRegistry...');
  const CipherRegistry = await hre.ethers.getContractFactory('CipherRegistry');
  const cipherRegistry = await CipherRegistry.deploy();
  await cipherRegistry.waitForDeployment();
  const cipherRegistryAddress = await cipherRegistry.getAddress();
  console.log('✅ CipherRegistry deployed to:', cipherRegistryAddress);

  // ---------------------------------------------------------------------------
  // 7. Deploy CipherNFT
  console.log('\n📋 Deploying CipherNFT...');
  const CipherNFT = await hre.ethers.getContractFactory('CipherNFT');
  const cipherNFT = await CipherNFT.deploy(
    cipherRegistryAddress,
    registryAddress,
    soulboundAddress
  );
  await cipherNFT.waitForDeployment();
  const cipherNFTAddress = await cipherNFT.getAddress();
  console.log('✅ CipherNFT deployed to:', cipherNFTAddress);

  // Set CipherNFT as minter on CipherRegistry
  console.log('\n🔧 Setting CipherNFT as minter on CipherRegistry...');
  const txSetMinter = await cipherRegistry.setMinter(cipherNFTAddress);
  await txSetMinter.wait();
  console.log('✅ Minter set on CipherRegistry');

  // ---------------------------------------------------------------------------
  // 8. Deploy L1IdentityVerifier
  console.log('\n📋 Deploying L1IdentityVerifier...');
  const L1IdentityVerifier = await hre.ethers.getContractFactory('L1IdentityVerifier');
  const l1IdentityVerifier = await L1IdentityVerifier.deploy();
  await l1IdentityVerifier.waitForDeployment();
  const l1IdentityVerifierAddress = await l1IdentityVerifier.getAddress();
  console.log('✅ L1IdentityVerifier deployed to:', l1IdentityVerifierAddress);

  // ---------------------------------------------------------------------------
  // Save deployment addresses
  const deploymentData = {
    network: 'baseSepolia',
    chainId: 84532,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {
      PriceOracle: priceOracleAddress,
      PhraseRegistry: registryAddress,
      Controller: controllerAddress,
      ENSBridge: ensBridgeAddress,
      SoulboundColorsphere: soulboundAddress,
      CipherRegistry: cipherRegistryAddress,
      CipherNFT: cipherNFTAddress,
      L1IdentityVerifier: l1IdentityVerifierAddress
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
  console.log('PriceOracle:         ', priceOracleAddress);
  console.log('PhraseRegistry:      ', registryAddress);
  console.log('Controller:          ', controllerAddress);
  console.log('ENSBridge:           ', ensBridgeAddress);
  console.log('SoulboundColorsphere:', soulboundAddress);
  console.log('CipherRegistry:      ', cipherRegistryAddress);
  console.log('CipherNFT:           ', cipherNFTAddress);
  console.log('L1IdentityVerifier:  ', l1IdentityVerifierAddress);
  console.log('═══════════════════════════════════════════════════════════');
  console.log('\n💾 Deployment data saved to:', deploymentPath);
  console.log('\n🔍 Verify contracts on BaseScan:');
  console.log('https://sepolia.basescan.org/address/' + controllerAddress);
  console.log('\n🔄 Next steps:');
  console.log('  1. Copy ABIs:    node contracts/scripts/copy-abis.js');
  console.log('  2. Update addrs: node contracts/scripts/update-frontend-addresses.js');
  console.log('  3. Test at:      /mint in your app');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
