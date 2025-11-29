// Script to generate a merkle tree of L1 Soulbound token holders
// This should be run periodically to update the L2 verifier contract

const { ethers } = require("hardhat");
const { MerkleTree } = require("merkletreejs");
const keccak256 = require("keccak256");

// L1 Soulbound contract address (update after deployment)
const L1_SOULBOUND_ADDRESS = process.env.L1_SOULBOUND_ADDRESS || "0x0000000000000000000000000000000000000000";

// L1 RPC URL (Ethereum mainnet or Sepolia)
const L1_RPC_URL = process.env.L1_RPC_URL || "https://eth-mainnet.g.alchemy.com/v2/your-api-key";

// Soulbound ABI (minimal for reading holders)
const SOULBOUND_ABI = [
  "event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)",
  "function balanceOf(address owner) view returns (uint256)",
  "function ownerOf(uint256 tokenId) view returns (address)",
];

async function main() {
  console.log("Generating merkle tree of L1 Soulbound holders...\n");

  // Connect to L1
  const l1Provider = new ethers.JsonRpcProvider(L1_RPC_URL);
  const soulbound = new ethers.Contract(L1_SOULBOUND_ADDRESS, SOULBOUND_ABI, l1Provider);

  // Get current block
  const currentBlock = await l1Provider.getBlockNumber();
  console.log(`Current L1 block: ${currentBlock}`);

  // Get all Transfer events to find holders
  // Filter for mints (from = 0x0) and burns (to = 0x0)
  console.log("Fetching Transfer events...");

  const mintFilter = soulbound.filters.Transfer(ethers.ZeroAddress, null, null);
  const burnFilter = soulbound.filters.Transfer(null, ethers.ZeroAddress, null);

  // Get all mint events
  const mintEvents = await soulbound.queryFilter(mintFilter, 0, currentBlock);
  console.log(`Found ${mintEvents.length} mint events`);

  // Get all burn events
  const burnEvents = await soulbound.queryFilter(burnFilter, 0, currentBlock);
  console.log(`Found ${burnEvents.length} burn events`);

  // Build set of current holders
  const holders = new Set();

  // Add all minters
  for (const event of mintEvents) {
    const to = event.args.to;
    holders.add(to.toLowerCase());
  }

  // Remove all burners
  for (const event of burnEvents) {
    const from = event.args.from;
    holders.delete(from.toLowerCase());
  }

  console.log(`\nTotal current holders: ${holders.size}`);

  if (holders.size === 0) {
    console.log("No holders found. Cannot generate merkle tree.");
    return;
  }

  // Convert to array and sort for deterministic tree
  const holderArray = Array.from(holders).sort();

  console.log("\nFirst 10 holders:");
  holderArray.slice(0, 10).forEach((addr, i) => {
    console.log(`  ${i + 1}. ${addr}`);
  });

  // Generate leaves
  const leaves = holderArray.map(addr => keccak256(addr));

  // Create merkle tree
  const tree = new MerkleTree(leaves, keccak256, { sortPairs: true });
  const root = tree.getHexRoot();

  console.log("\n=== MERKLE TREE GENERATED ===");
  console.log(`Root: ${root}`);
  console.log(`Snapshot Block: ${currentBlock}`);
  console.log(`Total Leaves: ${holderArray.length}`);

  // Save tree data for later proof generation
  const treeData = {
    root: root,
    snapshotBlock: currentBlock,
    timestamp: new Date().toISOString(),
    holderCount: holderArray.length,
    holders: holderArray,
  };

  const fs = require("fs");
  const outputPath = `./merkle-tree-${currentBlock}.json`;
  fs.writeFileSync(outputPath, JSON.stringify(treeData, null, 2));
  console.log(`\nTree data saved to: ${outputPath}`);

  // Generate example proofs for first few holders
  console.log("\n=== EXAMPLE PROOFS ===");
  holderArray.slice(0, 3).forEach(addr => {
    const leaf = keccak256(addr);
    const proof = tree.getHexProof(leaf);
    console.log(`\nAddress: ${addr}`);
    console.log(`Proof: ${JSON.stringify(proof)}`);

    // Verify locally
    const verified = tree.verify(proof, leaf, root);
    console.log(`Verified: ${verified}`);
  });

  // Instructions for updating L2 contract
  console.log("\n=== NEXT STEPS ===");
  console.log("1. Deploy or connect to L1IdentityVerifier on L2");
  console.log("2. Call updateMerkleRoot with:");
  console.log(`   - newRoot: ${root}`);
  console.log(`   - snapshotBlock: ${currentBlock}`);
  console.log("3. Users can now verify their identity using proofs from the tree data file");

  return { root, snapshotBlock: currentBlock, holders: holderArray };
}

// Function to generate proof for a specific address
async function generateProof(address, treeDataPath) {
  const fs = require("fs");
  const treeData = JSON.parse(fs.readFileSync(treeDataPath));

  const normalizedAddress = address.toLowerCase();
  if (!treeData.holders.includes(normalizedAddress)) {
    throw new Error(`Address ${address} not found in merkle tree`);
  }

  // Regenerate tree
  const leaves = treeData.holders.map(addr => keccak256(addr));
  const tree = new MerkleTree(leaves, keccak256, { sortPairs: true });

  // Generate proof
  const leaf = keccak256(normalizedAddress);
  const proof = tree.getHexProof(leaf);

  return {
    address: normalizedAddress,
    proof: proof,
    root: treeData.root,
    snapshotBlock: treeData.snapshotBlock,
  };
}

// Upload merkle tree data to Supabase
async function uploadToSupabase(treeData) {
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    console.log("\n⚠️  Supabase credentials not found. Skipping upload.");
    console.log("   Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to enable automatic upload.");
    return false;
  }

  try {
    const { createClient } = require("@supabase/supabase-js");
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

    // Deactivate any existing active trees
    await supabase
      .from("merkle_trees")
      .update({ active: false })
      .eq("active", true);

    // Insert new tree
    const { data, error } = await supabase
      .from("merkle_trees")
      .insert({
        root: treeData.root,
        snapshot_block: treeData.snapshotBlock,
        holder_count: treeData.holderCount,
        holders: treeData.holders,
        active: true,
      })
      .select()
      .single();

    if (error) {
      console.error("Supabase upload error:", error);
      return false;
    }

    console.log("\n✅ Merkle tree uploaded to Supabase");
    console.log(`   ID: ${data.id}`);
    return true;

  } catch (err) {
    console.error("Failed to upload to Supabase:", err.message);
    return false;
  }
}

// Export for use in other scripts
module.exports = { main, generateProof, uploadToSupabase };

// Run if called directly
if (require.main === module) {
  main()
    .then(async (result) => {
      if (result && result.holders && result.holders.length > 0) {
        // Try to upload to Supabase
        await uploadToSupabase({
          root: result.root,
          snapshotBlock: result.snapshotBlock,
          holderCount: result.holders.length,
          holders: result.holders,
        });
      }
      process.exit(0);
    })
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
