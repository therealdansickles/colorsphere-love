import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import ThreeCanvas from '@/components/ColorSphere/ThreeCanvas';
import { formatDistanceToNow } from 'date-fns';
import type { VisualizationSettings } from '@/components/ColorSphere/types';

// Generic cipher data interface that works with both Supabase and blockchain data
interface CipherData {
  id: string | number;
  phrase: string;
  wallet_address?: string;
  minted_at: string;
  expiry_at: string;
}

interface CipherCardProps {
  cipher: CipherData;
  onRenew?: () => void;
}

const defaultSettings: VisualizationSettings = {
  sphere: {
    rotationSpeed: 0.5,
    innerGlow: 0.3,
    spacing: 0.8,
    ambientLight: 0.5
  },
  token: {
    rotationSpeed: 1.0,
    tokenThickness: 0.15,
    metalness: 0.5,
    glowIntensity: 0.2,
    ambientLight: 0.8
  },
  mandala: {
    layerSpacing: 0.9,
    outlineMode: false,
    petalScale: 1.8,
    metalness: 0.3,
    roughness: 0.8,
    ambientLight: 0.8
  }
};

export function CipherCard({ cipher, onRenew }: CipherCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [layerOpacities, setLayerOpacities] = useState<number[]>([]);
  
  const expiryDate = new Date(cipher.expiry_at);
  const isExpired = expiryDate < new Date();
  const timeUntilExpiry = formatDistanceToNow(expiryDate, { addSuffix: true });

  return (
    <Card 
      className="group relative overflow-hidden bg-gradient-to-br from-background/95 via-background/90 to-background/80 border-border/50 backdrop-blur-2xl hover:border-border transition-all duration-500"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* 3D Preview */}
      <div className="aspect-square w-full overflow-hidden">
        <ThreeCanvas
          text={cipher.phrase}
          mode="sphere"
          settings={defaultSettings}
          layerOpacities={layerOpacities}
          onLayerOpacitiesInit={setLayerOpacities}
        />
      </div>

      {/* Info Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-6">
        <div className="space-y-3">
          <div>
            <h3 className="font-display text-xl text-foreground mb-1 tracking-tight">
              {cipher.phrase}
            </h3>
            <p className="text-sm text-muted-foreground">
              Minted {formatDistanceToNow(new Date(cipher.minted_at), { addSuffix: true })}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Badge 
              variant={isExpired ? "destructive" : "secondary"}
              className="font-mono text-xs"
            >
              {isExpired ? 'Expired' : `Expires ${timeUntilExpiry}`}
            </Badge>
          </div>

          {onRenew && (
            <Button
              onClick={onRenew}
              variant="gradient"
              size="sm"
              className="w-full"
            >
              Renew Cipher
            </Button>
          )}
        </div>
      </div>

      {/* Corner Badge - Always Visible */}
      <div className="absolute top-4 right-4">
        <Badge 
          variant={isExpired ? "destructive" : "default"}
          className="backdrop-blur-xl bg-background/50 border border-border/50"
        >
          {isExpired ? '⏱️ Expired' : '✓ Active'}
        </Badge>
      </div>
    </Card>
  );
}
