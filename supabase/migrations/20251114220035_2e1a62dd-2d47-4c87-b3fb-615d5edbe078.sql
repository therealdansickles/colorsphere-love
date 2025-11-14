-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- Create user_roles table for role management
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check admin role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- RLS policies for user_roles (admin-only access)
CREATE POLICY "Admins can view all roles"
  ON public.user_roles
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert roles"
  ON public.user_roles
  FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Create analytics_events table
CREATE TABLE public.analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  event_data JSONB,
  session_id UUID NOT NULL,
  user_fingerprint TEXT,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert analytics (anonymous tracking)
CREATE POLICY "Anyone can insert analytics"
  ON public.analytics_events
  FOR INSERT
  WITH CHECK (true);

-- Only admins can read analytics
CREATE POLICY "Admins can read analytics"
  ON public.analytics_events
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Create text_submissions table
CREATE TABLE public.text_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  text_input TEXT NOT NULL,
  word_count INTEGER NOT NULL,
  character_count INTEGER NOT NULL,
  session_id UUID NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.text_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert text submissions"
  ON public.text_submissions
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can read text submissions"
  ON public.text_submissions
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Create export_events table
CREATE TABLE public.export_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  export_type TEXT NOT NULL,
  text_input TEXT,
  mode TEXT,
  settings JSONB,
  session_id UUID NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.export_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert export events"
  ON public.export_events
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can read export events"
  ON public.export_events
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Create visualization_sessions table
CREATE TABLE public.visualization_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_start TIMESTAMPTZ NOT NULL DEFAULT now(),
  session_end TIMESTAMPTZ,
  total_interactions INTEGER DEFAULT 0,
  unique_texts_created INTEGER DEFAULT 0,
  exports_count INTEGER DEFAULT 0
);

ALTER TABLE public.visualization_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert sessions"
  ON public.visualization_sessions
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update their sessions"
  ON public.visualization_sessions
  FOR UPDATE
  USING (true);

CREATE POLICY "Admins can read sessions"
  ON public.visualization_sessions
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Create index for better query performance
CREATE INDEX idx_analytics_events_timestamp ON public.analytics_events(timestamp DESC);
CREATE INDEX idx_analytics_events_session ON public.analytics_events(session_id);
CREATE INDEX idx_text_submissions_timestamp ON public.text_submissions(timestamp DESC);
CREATE INDEX idx_export_events_timestamp ON public.export_events(timestamp DESC);