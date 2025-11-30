/**
 * Deploy SoulboundColorsphere to Ethereum Sepolia (L1)
 *
 * This contract serves as the L1 identity anchor for cross-chain verification.
 * Users who mint on L1 can later prove ownership on L2 via merkle proofs.
 *
 * Usage:
 *   npx hardhat run scripts/deploy-l1-sepolia.js --network sepolia
 *
 * Prerequisites:
 *   - DEPLOYER_PRIVATE_KEY in .env (with Sepolia ETH)
 *   - SEPOLIA_RPC_URL in .env (optional, defaults to public RPC)
 *   - ETHERSCAN_API_KEY in .env (for verification)
 */

const hre = require('hardhat');

async function main() {
  console.log('========================================');
  console.log('  Colorsphere L1 Sepolia Deployment');
  console.log('========================================\n');

  // Get deployer
  const [deployer] = await hre.ethers.getSigners();
  console.log('Deployer:', deployer.address);

  // Check balance
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log('Balance:', hre.ethers.formatEther(balance), 'ETH\n');

  if (balance === 0n) {
    console.error('ERROR: Deployer has no ETH. Get Sepolia ETH from a faucet.');
    console.log('Faucets:');
    console.log('  - https://sepoliafaucet.com/');
    console.log('  - https://www.alchemy.com/faucets/ethereum-sepolia');
    process.exit(1);
  }

  // Deploy SoulboundColorsphere
  console.log('Deploying SoulboundColorsphere...');
  const SoulboundColorsphere = await hre.ethers.getContractFactory('SoulboundColorsphere');
  const soulbound = await SoulboundColorsphere.deploy();
  await soulbound.waitForDeployment();
  const soulboundAddress = await soulbound.getAddress();
  console.log('SoulboundColorsphere deployed to:', soulboundAddress);

  // Summary
  console.log('\n========================================');
  console.log('  Deployment Complete!');
  console.log('========================================');
  console.log('\nL1 Sepolia Contract:');
  console.log(`  SoulboundColorsphere: ${soulboundAddress}`);
  console.log(`\nView on Etherscan: https://sepolia.etherscan.io/address/${soulboundAddress}`);

  // Verify contract
  console.log('\n--- Verifying contract on Etherscan ---');
  try {
    await hre.run('verify:verify', {
      address: soulboundAddress,
      constructorArguments: [],
    });
    console.log('Contract verified successfully!');
  } catch (error) {
    if (error.message.includes('Already Verified')) {
      console.log('Contract already verified.');
    } else {
      console.log('Verification failed:', error.message);
      console.log('\nTo verify manually later:');
      console.log(`  npx hardhat verify --network sepolia ${soulboundAddress}`);
    }
  }

  // Output for frontend integration
  console.log('\n--- Frontend Integration ---');
  console.log('Add to src/lib/contracts/addresses.ts:\n');
  console.log(`  sepolia: {`);
  console.log(`    soulboundColorsphere: '${soulboundAddress}',`);
  console.log(`  },`);

  // Output for merkle tree generation
  console.log('\n--- Next Steps ---');
  console.log('1. Users can now mint Soulbound tokens on L1 Sepolia');
  console.log('2. After some users mint, generate merkle tree:');
  console.log('   npx hardhat run scripts/generate-merkle-tree.js --network sepolia');
  console.log('3. Upload merkle root to L2 L1IdentityVerifier contract');
  console.log('4. Users can prove L1 ownership on L2 via merkle proofs');

  return { soulboundAddress };
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
