const hre = require('hardhat');

/**
 * Script to authorize an attestation signer in the ENSBridge contract
 *
 * Run this script with:
 *   npx hardhat run contracts/scripts/set-ens-signer.js --network baseSepolia
 */

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log('Setting ENS signer with account:', deployer.address);

  // ENSBridge address from deployment
  const ENS_BRIDGE_ADDRESS = '0xf042F83cFB44717bD98D41BD0571F9bC2E502CF3';

  // Attestation signer address (public key of the signer wallet)
  const ATTESTATION_SIGNER = '0x2feca0c433eb4b70fe0f3ab8567c6c66c9ea0835';

  // Connect to deployed ENSBridge
  const ENSBridge = await hre.ethers.getContractFactory('ColorsphereENSBridge');
  const ensBridge = ENSBridge.attach(ENS_BRIDGE_ADDRESS);

  // Verify we're the owner
  const owner = await ensBridge.owner();
  if (owner.toLowerCase() !== deployer.address.toLowerCase()) {
    console.error('❌ Error: Deployer is not the owner of ENSBridge');
    console.error('   Owner:', owner);
    console.error('   Deployer:', deployer.address);
    process.exit(1);
  }

  console.log('✅ Verified ownership of ENSBridge\n');

  // Check if signer is already authorized
  const isAuthorized = await ensBridge.isAuthorizedSigner(ATTESTATION_SIGNER);

  if (isAuthorized) {
    console.log('ℹ️  Signer is already authorized:', ATTESTATION_SIGNER);
    console.log('   No action needed.\n');
  } else {
    console.log('📝 Authorizing signer:', ATTESTATION_SIGNER);

    try {
      const tx = await ensBridge.setAuthorizedSigner(ATTESTATION_SIGNER, true);
      console.log('   Transaction sent:', tx.hash);

      const receipt = await tx.wait();
      console.log('   ✅ Transaction confirmed in block:', receipt.blockNumber);
      console.log('   Gas used:', receipt.gasUsed.toString());
      console.log();
      console.log('🎉 Attestation signer authorized successfully!');
    } catch (error) {
      console.error('❌ Failed to authorize signer:', error.message);
      process.exit(1);
    }
  }

  // Verify the authorization
  const finalCheck = await ensBridge.isAuthorizedSigner(ATTESTATION_SIGNER);
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('📊 Final Status:');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('ENSBridge:', ENS_BRIDGE_ADDRESS);
  console.log('Signer:', ATTESTATION_SIGNER);
  console.log('Authorized:', finalCheck ? '✅ Yes' : '❌ No');
  console.log('═══════════════════════════════════════════════════════════\n');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
