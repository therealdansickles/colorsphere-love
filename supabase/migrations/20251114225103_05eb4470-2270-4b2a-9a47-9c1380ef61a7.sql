-- Fix Issue 1: Remove unrestricted UPDATE policy on visualization_sessions
-- Sessions should be immutable after creation to prevent tampering
DROP POLICY IF EXISTS "Anyone can update their sessions" ON visualization_sessions;

-- Fix Issue 2: Add session validation to prevent unlimited spam inserts
-- Drop existing permissive policies
DROP POLICY IF EXISTS "Anyone can insert text submissions" ON text_submissions;
DROP POLICY IF EXISTS "Anyone can insert export events" ON export_events;
DROP POLICY IF EXISTS "Anyone can insert analytics" ON analytics_events;

-- Create new policies with session validation
CREATE POLICY "Insert text submissions with valid session" ON text_submissions
FOR INSERT WITH CHECK (
  character_count <= 10000 AND
  session_id IS NOT NULL AND
  EXISTS (SELECT 1 FROM visualization_sessions WHERE id = session_id AND session_start > now() - interval '24 hours')
);

CREATE POLICY "Insert export events with valid session" ON export_events
FOR INSERT WITH CHECK (
  session_id IS NOT NULL AND
  EXISTS (SELECT 1 FROM visualization_sessions WHERE id = session_id AND session_start > now() - interval '24 hours')
);

CREATE POLICY "Insert analytics with valid session" ON analytics_events
FOR INSERT WITH CHECK (
  session_id IS NOT NULL AND
  EXISTS (SELECT 1 FROM visualization_sessions WHERE id = session_id AND session_start > now() - interval '24 hours')
);