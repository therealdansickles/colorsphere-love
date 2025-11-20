// Supabase Edge Function for ENS Attestation
// This function verifies ENS ownership on L1 and returns a signed attestation

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { ethers } from 'https://esm.sh/ethers@6.9.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ENS Registry address on Ethereum mainnet
const ENS_REGISTRY_ADDRESS = '0x00000000000C2E074eC69A0dFb2997BA6C7d2e1e';

// ENS Registry ABI (minimal)
const ENS_REGISTRY_ABI = [
  'function owner(bytes32 node) view returns (address)',
  'function resolver(bytes32 node) view returns (address)',
];

// ENS Resolver ABI (for getting address)
const ENS_RESOLVER_ABI = [
  'function addr(bytes32 node) view returns (address)',
];

// Compute the namehash for an ENS name
function namehash(name: string): string {
  let node = '0x0000000000000000000000000000000000000000000000000000000000000000';

  if (name) {
    const labels = name.split('.');
    for (let i = labels.length - 1; i >= 0; i--) {
      const labelHash = ethers.keccak256(ethers.toUtf8Bytes(labels[i]));
      node = ethers.keccak256(ethers.concat([node, labelHash]));
    }
  }

  return node;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { ensDomain, owner } = await req.json();

    // Validate inputs
    if (!ensDomain || !owner) {
      return new Response(
        JSON.stringify({ error: 'Missing ensDomain or owner' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get environment variables
    const ETHEREUM_RPC_URL = Deno.env.get('ETHEREUM_RPC_URL');
    const ATTESTATION_SIGNER_KEY = Deno.env.get('ATTESTATION_SIGNER_KEY');

    if (!ETHEREUM_RPC_URL || !ATTESTATION_SIGNER_KEY) {
      return new Response(
        JSON.stringify({ error: 'Server configuration error' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Connect to Ethereum mainnet
    const provider = new ethers.JsonRpcProvider(ETHEREUM_RPC_URL);

    // Construct full domain name
    const fullDomain = `${ensDomain}.eth`;
    const node = namehash(fullDomain);

    // Get ENS registry
    const ensRegistry = new ethers.Contract(ENS_REGISTRY_ADDRESS, ENS_REGISTRY_ABI, provider);

    // Get the resolver for this name
    const resolverAddress = await ensRegistry.resolver(node);

    if (resolverAddress === ethers.ZeroAddress) {
      return new Response(
        JSON.stringify({ error: `ENS domain "${fullDomain}" not found` }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get the address that the ENS name resolves to
    const resolver = new ethers.Contract(resolverAddress, ENS_RESOLVER_ABI, provider);
    const ensOwner = await resolver.addr(node);

    // Verify ownership
    if (ensOwner.toLowerCase() !== owner.toLowerCase()) {
      return new Response(
        JSON.stringify({
          error: `Address ${owner} does not own ${fullDomain}. Owner is ${ensOwner}`
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create attestation
    // Expiry is 1 hour from now
    const attestationExpiry = Math.floor(Date.now() / 1000) + 3600;

    // Create the attestation hash (must match contract)
    const abiCoder = ethers.AbiCoder.defaultAbiCoder();
    const encoded = abiCoder.encode(
      ['string', 'address', 'uint256'],
      [ensDomain, owner, attestationExpiry]
    );
    const attestationHash = ethers.keccak256(encoded);

    // Sign the attestation
    const signer = new ethers.Wallet(ATTESTATION_SIGNER_KEY);
    const signature = await signer.signMessage(ethers.getBytes(attestationHash));

    // Return the attestation
    return new Response(
      JSON.stringify({
        ensDomain,
        owner,
        attestationExpiry: attestationExpiry.toString(),
        signature,
        fullDomain,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('ENS attestation error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
