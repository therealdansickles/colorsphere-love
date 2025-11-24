const hre = require('hardhat');

/**
 * Script to add initial cipher styles to the CipherRegistry
 *
 * Run this script with:
 *   npx hardhat run contracts/scripts/add-cipher-styles.js --network baseSepolia
 *
 * Make sure the deployer address is the owner of CipherRegistry
 */

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log('Adding cipher styles with account:', deployer.address);

  // CipherRegistry address from deployment
  const CIPHER_REGISTRY_ADDRESS = '0x2083aa742DeFA2813B79DC6a9eb519b5f480e535';

  // Connect to deployed CipherRegistry
  const CipherRegistry = await hre.ethers.getContractFactory('CipherRegistry');
  const cipherRegistry = CipherRegistry.attach(CIPHER_REGISTRY_ADDRESS);

  // Verify we're the owner
  const owner = await cipherRegistry.owner();
  if (owner.toLowerCase() !== deployer.address.toLowerCase()) {
    console.error('❌ Error: Deployer is not the owner of CipherRegistry');
    console.error('   Owner:', owner);
    console.error('   Deployer:', deployer.address);
    process.exit(1);
  }

  console.log('✅ Verified ownership of CipherRegistry\n');

  // Define initial cipher styles
  // You can modify these or add more as needed
  const ciphers = [
    {
      name: 'Classic Sphere',
      artist: deployer.address, // Can be changed to artist address
      maxClaimsPerPhrase: 0, // 0 = unlimited
      maxClaimsPerAddress: 0, // 0 = unlimited
      maxSupply: 0, // 0 = unlimited
      claimFee: hre.ethers.parseEther('0'), // Free for now
      royaltyReceiver: deployer.address, // Can be changed to artist address
      royaltyBps: 250, // 2.5%
    },
    {
      name: 'Neon Grid',
      artist: deployer.address,
      maxClaimsPerPhrase: 3, // Max 3 per phrase
      maxClaimsPerAddress: 10, // Max 10 per address
      maxSupply: 1000, // Max 1000 total
      claimFee: hre.ethers.parseEther('0.001'), // 0.001 ETH
      royaltyReceiver: deployer.address,
      royaltyBps: 500, // 5%
    },
    {
      name: 'Organic Flow',
      artist: deployer.address,
      maxClaimsPerPhrase: 1, // One per phrase
      maxClaimsPerAddress: 0, // Unlimited per address
      maxSupply: 0, // Unlimited total
      claimFee: hre.ethers.parseEther('0.0005'),
      royaltyReceiver: deployer.address,
      royaltyBps: 300, // 3%
    },
    {
      name: 'Pixelated Dreams',
      artist: deployer.address,
      maxClaimsPerPhrase: 5,
      maxClaimsPerAddress: 5,
      maxSupply: 500,
      claimFee: hre.ethers.parseEther('0.002'),
      royaltyReceiver: deployer.address,
      royaltyBps: 750, // 7.5%
    },
  ];

  console.log(`📋 Adding ${ciphers.length} cipher styles...\n`);

  // Add each cipher
  for (let i = 0; i < ciphers.length; i++) {
    const cipher = ciphers[i];

    console.log(`[${i + 1}/${ciphers.length}] Adding "${cipher.name}"...`);
    console.log('  Artist:', cipher.artist);
    console.log('  Max claims per phrase:', cipher.maxClaimsPerPhrase || 'unlimited');
    console.log('  Max claims per address:', cipher.maxClaimsPerAddress || 'unlimited');
    console.log('  Max supply:', cipher.maxSupply || 'unlimited');
    console.log('  Claim fee:', hre.ethers.formatEther(cipher.claimFee), 'ETH');
    console.log('  Royalty:', cipher.royaltyBps / 100, '%');

    try {
      const tx = await cipherRegistry.addCipher(
        cipher.name,
        cipher.artist,
        cipher.maxClaimsPerPhrase,
        cipher.maxClaimsPerAddress,
        cipher.maxSupply,
        cipher.claimFee,
        cipher.royaltyReceiver,
        cipher.royaltyBps
      );

      const receipt = await tx.wait();

      // Get the cipher ID from the event
      const event = receipt.logs.find(log => {
        try {
          const parsed = cipherRegistry.interface.parseLog(log);
          return parsed.name === 'CipherAdded';
        } catch {
          return false;
        }
      });

      let cipherId = 'unknown';
      if (event) {
        const parsed = cipherRegistry.interface.parseLog(event);
        cipherId = parsed.args.id.toString();
      }

      console.log('  ✅ Added with ID:', cipherId);
      console.log('  Transaction:', receipt.hash);
      console.log();
    } catch (error) {
      console.error('  ❌ Failed:', error.message);
      console.log();
    }
  }

  console.log('🎉 Cipher styles added successfully!\n');

  // Display current ciphers
  console.log('═══════════════════════════════════════════════════════════');
  console.log('📊 Current Ciphers in Registry:');
  console.log('═══════════════════════════════════════════════════════════');

  const nextId = await cipherRegistry.nextCipherId();
  for (let id = 1; id < nextId; id++) {
    const cipher = await cipherRegistry.ciphers(id);
    if (cipher.id > 0) {
      console.log(`\nCipher #${id}: ${cipher.name}`);
      console.log(`  Artist: ${cipher.artist}`);
      console.log(`  Fee: ${hre.ethers.formatEther(cipher.claimFee)} ETH`);
      console.log(`  Supply: ${cipher.totalSupply}/${cipher.maxSupply || '∞'}`);
      console.log(`  Active: ${cipher.active}`);
    }
  }
  console.log('\n═══════════════════════════════════════════════════════════');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
