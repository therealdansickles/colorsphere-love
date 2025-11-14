-- Remove user_fingerprint column to eliminate privacy tracking concerns
ALTER TABLE public.analytics_events DROP COLUMN IF EXISTS user_fingerprint;