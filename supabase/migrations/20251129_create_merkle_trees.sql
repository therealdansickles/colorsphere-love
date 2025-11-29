-- Create merkle_trees table for storing L1 Soulbound holder snapshots
-- This table stores the merkle tree data needed for L1 identity verification on L2

CREATE TABLE IF NOT EXISTS merkle_trees (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  root VARCHAR(66) NOT NULL,  -- Merkle root (0x + 64 hex chars)
  snapshot_block BIGINT NOT NULL,  -- L1 block number at snapshot
  holder_count INTEGER NOT NULL,
  holders JSONB NOT NULL,  -- Array of addresses
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Ensure root is unique
  CONSTRAINT unique_root UNIQUE (root)
);

-- Index for querying active trees
CREATE INDEX IF NOT EXISTS idx_merkle_trees_active ON merkle_trees (active, created_at DESC);

-- Only one tree should be active at a time
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_tree ON merkle_trees (active) WHERE active = TRUE;

-- Enable Row Level Security
ALTER TABLE merkle_trees ENABLE ROW LEVEL SECURITY;

-- Public read access (for proof generation)
CREATE POLICY "Public read access" ON merkle_trees
  FOR SELECT
  USING (true);

-- Only service role can insert/update (from admin scripts)
CREATE POLICY "Service role can manage" ON merkle_trees
  FOR ALL
  USING (auth.role() = 'service_role');

-- Add comment for documentation
COMMENT ON TABLE merkle_trees IS 'Stores merkle tree snapshots of L1 Soulbound holders for L2 identity verification';
