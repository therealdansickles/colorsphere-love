-- Enable realtime for analytics tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.analytics_events;
ALTER PUBLICATION supabase_realtime ADD TABLE public.text_submissions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.export_events;
ALTER PUBLICATION supabase_realtime ADD TABLE public.visualization_sessions;