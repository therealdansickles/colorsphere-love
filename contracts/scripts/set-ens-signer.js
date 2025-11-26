const hre = require('hardhat');

/**
 * Script to set the ENS attestation signer in the ColorsphereController contract
 *
 * Run this script with:
 *   npx hardhat run scripts/set-ens-signer.js --network baseSepolia
 */

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log('Setting ENS signer with account:', deployer.address);

  // Controller address from deployment
  const CONTROLLER_ADDRESS = '0x05c493E90fcc55d95a8cCa1B40150565C09663d3';

  // Attestation signer address (public key of the signer wallet)
  const ATTESTATION_SIGNER = '0x2feca0c433eb4b70fe0f3ab8567c6c66c9ea0835';

  // Connect to deployed Controller
  const Controller = await hre.ethers.getContractFactory('ColorsphereController');
  const controller = Controller.attach(CONTROLLER_ADDRESS);

  // Verify we're the owner
  const owner = await controller.owner();
  if (owner.toLowerCase() !== deployer.address.toLowerCase()) {
    console.error('❌ Error: Deployer is not the owner of Controller');
    console.error('   Owner:', owner);
    console.error('   Deployer:', deployer.address);
    process.exit(1);
  }

  console.log('✅ Verified ownership of Controller\n');

  // Check if signer is already set
  const currentSigner = await controller.ensSigner();

  if (currentSigner.toLowerCase() === ATTESTATION_SIGNER.toLowerCase()) {
    console.log('ℹ️  Signer is already set:', ATTESTATION_SIGNER);
    console.log('   No action needed.\n');
  } else {
    console.log('📝 Setting ENS signer:', ATTESTATION_SIGNER);
    if (currentSigner !== '0x0000000000000000000000000000000000000000') {
      console.log('   Replacing existing signer:', currentSigner);
    }

    try {
      const tx = await controller.setENSSigner(ATTESTATION_SIGNER);
      console.log('   Transaction sent:', tx.hash);

      const receipt = await tx.wait();
      console.log('   ✅ Transaction confirmed in block:', receipt.blockNumber);
      console.log('   Gas used:', receipt.gasUsed.toString());
      console.log();
      console.log('🎉 ENS attestation signer set successfully!');
    } catch (error) {
      console.error('❌ Failed to set signer:', error.message);
      process.exit(1);
    }
  }

  // Verify the signer is set
  const finalSigner = await controller.ensSigner();
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('📊 Final Status:');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('Controller:', CONTROLLER_ADDRESS);
  console.log('ENS Signer:', finalSigner);
  console.log('Set correctly:', finalSigner.toLowerCase() === ATTESTATION_SIGNER.toLowerCase() ? '✅ Yes' : '❌ No');
  console.log('═══════════════════════════════════════════════════════════\n');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
