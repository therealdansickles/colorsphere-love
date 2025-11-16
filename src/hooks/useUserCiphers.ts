import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables, TablesInsert } from '@/integrations/supabase/types';

type UserCipher = Tables<'user_ciphers'>;
type UserCipherInsert = TablesInsert<'user_ciphers'>;

/**
 * Fetch all ciphers for a specific wallet address
 */
export function useUserCiphers(walletAddress: string | undefined) {
  return useQuery({
    queryKey: ['user-ciphers', walletAddress],
    queryFn: async () => {
      if (!walletAddress) return [];
      
      const { data, error } = await supabase
        .from('user_ciphers')
        .select('*')
        .eq('wallet_address', walletAddress.toLowerCase())
        .order('minted_at', { ascending: false });

      if (error) throw error;
      return data as UserCipher[];
    },
    enabled: !!walletAddress,
  });
}

/**
 * Fetch all ciphers (for gallery/explore view)
 */
export function useAllCiphers(limit = 50) {
  return useQuery({
    queryKey: ['all-ciphers', limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_ciphers')
        .select('*')
        .order('minted_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data as UserCipher[];
    },
  });
}

/**
 * Save a newly minted cipher to the database
 */
export function useSaveCipher() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (cipher: UserCipherInsert) => {
      const { data, error } = await supabase
        .from('user_ciphers')
        .insert({
          ...cipher,
          wallet_address: cipher.wallet_address.toLowerCase(),
        })
        .select()
        .single();

      if (error) throw error;
      return data as UserCipher;
    },
    onSuccess: (data) => {
      // Invalidate queries to refetch
      queryClient.invalidateQueries({ queryKey: ['user-ciphers', data.wallet_address] });
      queryClient.invalidateQueries({ queryKey: ['all-ciphers'] });
    },
  });
}

/**
 * Check if a phrase has already been minted
 */
export function useCheckPhraseMinted(phraseHash: string | undefined) {
  return useQuery({
    queryKey: ['phrase-minted', phraseHash],
    queryFn: async () => {
      if (!phraseHash) return false;
      
      const { data, error } = await supabase
        .from('user_ciphers')
        .select('id')
        .eq('phrase_hash', phraseHash)
        .limit(1);

      if (error) throw error;
      return data.length > 0;
    },
    enabled: !!phraseHash,
  });
}
