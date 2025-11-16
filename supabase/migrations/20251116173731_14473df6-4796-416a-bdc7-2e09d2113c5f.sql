-- Create table for storing user's minted ciphers
CREATE TABLE public.user_ciphers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_address text NOT NULL,
  phrase text NOT NULL,
  phrase_hash text NOT NULL,
  colors jsonb NOT NULL,
  minted_at timestamp with time zone NOT NULL DEFAULT now(),
  expiry_at timestamp with time zone NOT NULL,
  duration_seconds bigint NOT NULL,
  price_paid text NOT NULL,
  tx_hash text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Add index for faster lookups by wallet
CREATE INDEX idx_user_ciphers_wallet ON public.user_ciphers(wallet_address);
CREATE INDEX idx_user_ciphers_expiry ON public.user_ciphers(expiry_at);

-- Enable RLS
ALTER TABLE public.user_ciphers ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can insert their own cipher (identified by wallet address in the data)
CREATE POLICY "Anyone can insert ciphers"
ON public.user_ciphers
FOR INSERT
WITH CHECK (true);

-- Policy: Anyone can view all ciphers (public gallery)
CREATE POLICY "Anyone can view ciphers"
ON public.user_ciphers
FOR SELECT
USING (true);

-- Policy: Only cipher owner can update their own records
CREATE POLICY "Users can update own ciphers"
ON public.user_ciphers
FOR UPDATE
USING (wallet_address = current_setting('request.headers', true)::json->>'wallet-address');

-- Add comment for documentation
COMMENT ON TABLE public.user_ciphers IS 'Stores minted cipher phrases with ownership tracked by wallet address';