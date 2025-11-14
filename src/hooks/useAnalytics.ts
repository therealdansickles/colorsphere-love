import { useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { VisualizationMode } from '@/components/ColorSphere/types';
import { z } from 'zod';

// Validation schemas
const textInputSchema = z.object({
  text: z.string().max(10000, 'Text input exceeds maximum length of 10000 characters'),
  wordCount: z.number().min(0),
  characterCount: z.number().min(0).max(10000),
});

const exportTypeSchema = z.enum(['png', 'glb', 'mp4', 'url']);

const modeSchema = z.enum(['sphere', 'mandala', 'tokens']);

const eventDataSchema = z.record(z.any()).optional();

let sessionId: string | null = null;

const getSessionId = async () => {
  if (!sessionId) {
    // Try to get authenticated user ID first
    const { data: { user } } = await supabase.auth.getUser();
    sessionId = user?.id || crypto.randomUUID();
  }
  return sessionId;
};

export const useAnalytics = () => {
  const sessionRef = useRef<string | null>(null);

  useEffect(() => {
    // Initialize session on mount
    const initialize = async () => {
      sessionRef.current = await getSessionId();
      initSession();
    };
    initialize();

    // End session on unmount
    return () => {
      endSession();
    };
  }, []);

  const initSession = async () => {
    const sid = await getSessionId();
    const { error } = await supabase
      .from('visualization_sessions')
      .insert({ id: sid, session_start: new Date().toISOString() });
    
    if (error) {
      console.error('Error initializing session:', error);
    }
  };

  const endSession = async () => {
    const sid = await getSessionId();
    const { error } = await supabase
      .from('visualization_sessions')
      .update({ session_end: new Date().toISOString() })
      .eq('id', sid);
    
    if (error) {
      console.error('Error ending session:', error);
    }
  };

  const trackTextInput = async (text: string) => {
    const sid = await getSessionId();
    const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
    const characterCount = text.length;

    // Validate input
    try {
      textInputSchema.parse({ text, wordCount, characterCount });
    } catch (error) {
      console.error('Invalid text input:', error);
      return;
    }

    // Track in text_submissions
    await supabase.from('text_submissions').insert({
      text_input: text,
      word_count: wordCount,
      character_count: characterCount,
      session_id: sid,
    });

    // Track as event
    await supabase.from('analytics_events').insert({
      event_type: 'text_input',
      event_data: { text, wordCount, characterCount },
      session_id: sid,
    });

    // Update session stats
    const { data: sessionData } = await supabase
      .from('visualization_sessions')
      .select('unique_texts_created')
      .eq('id', sid)
      .single();
    
    if (sessionData) {
      await supabase
        .from('visualization_sessions')
        .update({ unique_texts_created: (sessionData.unique_texts_created || 0) + 1 })
        .eq('id', sid);
    }
  };

  const trackModeChange = async (mode: VisualizationMode) => {
    const sid = await getSessionId();
    
    // Validate mode
    try {
      modeSchema.parse(mode);
    } catch (error) {
      console.error('Invalid mode:', error);
      return;
    }

    await supabase.from('analytics_events').insert({
      event_type: 'mode_change',
      event_data: { mode },
      session_id: sid,
    });

    // Update total interactions
    await supabase
      .from('visualization_sessions')
      .select('total_interactions')
      .eq('id', sid)
      .single()
      .then(({ data }) => {
        if (data) {
          supabase
            .from('visualization_sessions')
            .update({ total_interactions: (data.total_interactions || 0) + 1 })
            .eq('id', sid);
        }
      });
  };

  const trackExport = async (
    type: string,
    text: string,
    mode: string,
    settings: any
  ) => {
    const sid = await getSessionId();
    
    // Validate inputs
    try {
      exportTypeSchema.parse(type);
      modeSchema.parse(mode);
      textInputSchema.parse({ 
        text, 
        wordCount: text.trim().split(/\s+/).filter(Boolean).length,
        characterCount: text.length 
      });
      eventDataSchema.parse(settings);
    } catch (error) {
      console.error('Invalid export data:', error);
      return;
    }
    
    // Track export event
    await supabase.from('export_events').insert({
      export_type: type,
      text_input: text,
      mode,
      settings,
      session_id: sid,
    });

    // Track as analytics event
    await supabase.from('analytics_events').insert({
      event_type: 'export',
      event_data: { type, mode, text },
      session_id: sid,
    });

    // Update session export count
    await supabase
      .from('visualization_sessions')
      .select('exports_count')
      .eq('id', sid)
      .single()
      .then(({ data }) => {
        if (data) {
          supabase
            .from('visualization_sessions')
            .update({ exports_count: (data.exports_count || 0) + 1 })
            .eq('id', sid);
        }
      });
  };

  const trackSettingsChange = async (setting: string, value: any) => {
    const sid = await getSessionId();
    
    // Validate event data
    try {
      eventDataSchema.parse({ setting, value });
    } catch (error) {
      console.error('Invalid settings data:', error);
      return;
    }

    await supabase.from('analytics_events').insert({
      event_type: 'settings_change',
      event_data: { setting, value },
      session_id: sid,
    });
  };

  return {
    trackTextInput,
    trackModeChange,
    trackExport,
    trackSettingsChange,
  };
};
