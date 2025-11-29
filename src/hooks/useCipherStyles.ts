import { useMemo } from 'react';
import { useCipherData, type CipherData } from './useCipherRegistry';
import {
  getCipherStyle,
  getAllCipherStyles,
  type CipherStyleDefinition,
} from '@/lib/cipherStyles';

/**
 * Combined cipher data (on-chain metadata + visual style definition)
 */
export interface CombinedCipherStyle {
  // On-chain metadata
  onChain: CipherData | null;
  // Visual style definition
  style: CipherStyleDefinition;
  // Computed properties
  isLoaded: boolean;
  hasOnChainData: boolean;
}

/**
 * Hook to get cipher style by ID (combines on-chain data with visual definitions)
 */
export function useCipherStyle(cipherId: number | undefined): CombinedCipherStyle {
  const { data: onChainData, isLoading } = useCipherData(cipherId);

  const result = useMemo((): CombinedCipherStyle => {
    if (cipherId === undefined) {
      return {
        onChain: null,
        style: getCipherStyle(0), // Default to legacy
        isLoaded: true,
        hasOnChainData: false,
      };
    }

    return {
      onChain: onChainData || null,
      style: getCipherStyle(cipherId),
      isLoaded: !isLoading,
      hasOnChainData: !!onChainData,
    };
  }, [cipherId, onChainData, isLoading]);

  return result;
}

/**
 * Hook to get all available cipher styles
 * Returns visual definitions (on-chain data should be queried separately per cipher)
 */
export function useAllCipherStyles() {
  return useMemo(() => getAllCipherStyles(), []);
}

/**
 * Hook to get the active cipher style for particles
 * This combines the selected cipher ID with its visual style
 */
export function useActiveCipherStyle(activeCipherId: number | null) {
  const { style, onChain, isLoaded } = useCipherStyle(activeCipherId ?? undefined);

  return useMemo(() => ({
    style,
    onChain,
    isLoaded,
    isActive: activeCipherId !== null,
  }), [style, onChain, isLoaded, activeCipherId]);
}

export type { CipherStyleDefinition };
