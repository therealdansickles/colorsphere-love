// Supabase Edge Function for Merkle Proof Generation
// This function returns merkle proofs for L1 Soulbound holders to verify on L2

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Import merkletreejs for proof generation
// Note: This uses a Deno-compatible implementation
const keccak256 = (data: Uint8Array | string): string => {
  // Simple keccak256 implementation using Web Crypto API
  // In production, use a proper library
  const encoder = new TextEncoder();
  const bytes = typeof data === 'string' ? encoder.encode(data) : data;

  // Use ethers for keccak256
  return ethersKeccak256(bytes);
};

// Import ethers for keccak256
import { ethers } from 'https://esm.sh/ethers@6.9.0';

function ethersKeccak256(data: Uint8Array | string): string {
  if (typeof data === 'string') {
    // If it's an address string, encode it properly
    return ethers.keccak256(ethers.toUtf8Bytes(data.toLowerCase()));
  }
  return ethers.keccak256(data);
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// MerkleTree implementation for Deno
class SimpleMerkleTree {
  private leaves: string[];
  private layers: string[][];

  constructor(leaves: string[]) {
    this.leaves = leaves.sort();
    this.layers = this.buildLayers(this.leaves);
  }

  private buildLayers(leaves: string[]): string[][] {
    const layers: string[][] = [leaves];

    while (layers[layers.length - 1].length > 1) {
      const currentLayer = layers[layers.length - 1];
      const nextLayer: string[] = [];

      for (let i = 0; i < currentLayer.length; i += 2) {
        if (i + 1 < currentLayer.length) {
          // Sort pairs for deterministic tree
          const [left, right] = [currentLayer[i], currentLayer[i + 1]].sort();
          const combined = ethers.concat([left, right]);
          nextLayer.push(ethers.keccak256(combined));
        } else {
          // Odd number of nodes, promote to next layer
          nextLayer.push(currentLayer[i]);
        }
      }

      layers.push(nextLayer);
    }

    return layers;
  }

  getRoot(): string {
    return this.layers[this.layers.length - 1][0] || '0x0000000000000000000000000000000000000000000000000000000000000000';
  }

  getProof(leaf: string): string[] {
    let index = this.leaves.indexOf(leaf);
    if (index === -1) return [];

    const proof: string[] = [];

    for (let i = 0; i < this.layers.length - 1; i++) {
      const layer = this.layers[i];
      const isRightNode = index % 2 === 1;
      const siblingIndex = isRightNode ? index - 1 : index + 1;

      if (siblingIndex < layer.length) {
        proof.push(layer[siblingIndex]);
      }

      index = Math.floor(index / 2);
    }

    return proof;
  }

  verify(proof: string[], leaf: string, root: string): boolean {
    let computedHash = leaf;

    for (const proofElement of proof) {
      const [left, right] = [computedHash, proofElement].sort();
      computedHash = ethers.keccak256(ethers.concat([left, right]));
    }

    return computedHash === root;
  }
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { address } = await req.json();

    // Validate input
    if (!address) {
      return new Response(
        JSON.stringify({ error: 'Missing address' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Normalize address
    const normalizedAddress = address.toLowerCase();

    // Validate address format
    if (!/^0x[a-f0-9]{40}$/i.test(normalizedAddress)) {
      return new Response(
        JSON.stringify({ error: 'Invalid address format' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

    if (!supabaseUrl || !supabaseKey) {
      return new Response(
        JSON.stringify({ error: 'Server configuration error' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get the latest merkle tree data from database
    const { data: treeData, error: dbError } = await supabase
      .from('merkle_trees')
      .select('*')
      .eq('active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (dbError || !treeData) {
      return new Response(
        JSON.stringify({
          error: 'No active merkle tree found. L1 snapshot has not been generated yet.',
          details: dbError?.message
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if address is in the tree
    const holders: string[] = treeData.holders || [];
    if (!holders.includes(normalizedAddress)) {
      return new Response(
        JSON.stringify({
          error: `Address ${address} is not in the merkle tree`,
          hint: 'This address does not own a Soulbound Colorsphere on L1'
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate merkle tree and proof
    const leaves = holders.map(addr => ethersKeccak256(addr));
    const tree = new SimpleMerkleTree(leaves);

    // Generate proof for this address
    const leaf = ethersKeccak256(normalizedAddress);
    const proof = tree.getProof(leaf);

    // Verify the proof locally
    const verified = tree.verify(proof, leaf, treeData.root);

    if (!verified) {
      console.error('Proof verification failed locally');
      return new Response(
        JSON.stringify({ error: 'Internal error: proof verification failed' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Return the proof
    return new Response(
      JSON.stringify({
        address: normalizedAddress,
        proof: proof,
        root: treeData.root,
        snapshotBlock: treeData.snapshot_block,
        verified: true,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Merkle proof error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
