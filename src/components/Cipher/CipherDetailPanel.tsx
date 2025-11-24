import { ReactNode } from 'react';
import { X, ExternalLink, Calendar, Clock, User } from 'lucide-react';
import { formatDistanceToNow, differenceInDays } from 'date-fns';
import ThreeCanvas from '@/components/ColorSphere/ThreeCanvas';
import type { VisualizationSettings } from '@/components/ColorSphere/types';

interface CipherDetailPanelProps {
  open: boolean;
  onClose: () => void;
  cipher: {
    id: string | number;
    phrase: string;
    minted_at?: string;
    expiry_at?: string;
    owner?: string;
    mode?: 'sphere' | 'token' | 'mandala';
  };
  actions?: ReactNode;
  explorerUrl?: string;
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

/**
 * CipherDetailPanel - Right-side sliding panel for cipher details
 * Uses V3.3 glass aesthetic, doesn't block particle view
 */
export function CipherDetailPanel({
  open,
  onClose,
  cipher,
  actions,
  explorerUrl
}: CipherDetailPanelProps) {
  if (!open) return null;

  // Calculate expiry status if available
  const expiryDate = cipher.expiry_at ? new Date(cipher.expiry_at) : null;
  const daysLeft = expiryDate ? differenceInDays(expiryDate, new Date()) : null;
  const isExpired = daysLeft !== null && daysLeft <= 0;
  const isExpiringSoon = daysLeft !== null && daysLeft > 0 && daysLeft <= 30;

  const getExpiryColor = () => {
    if (isExpired) return 'text-red-400';
    if (isExpiringSoon) return 'text-orange-400';
    return 'text-green-400';
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity"
        onClick={onClose}
      />

      {/* Side Panel */}
      <div className="fixed right-0 top-0 h-full w-full sm:w-96 z-50 transform transition-transform duration-300">
        <div className="h-full glass-panel-side p-6 flex flex-col space-y-6 overflow-y-auto">

          {/* Header */}
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white">Cipher Details</h2>
              <p className="text-xs text-gray-500 font-mono uppercase tracking-wider mt-1">
                ID: {cipher.id}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-white/10 transition-colors"
              aria-label="Close panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 3D Preview */}
          <div className="aspect-square rounded-xl overflow-hidden border border-white/10 bg-black/20">
            <ThreeCanvas
              text={cipher.phrase}
              mode={cipher.mode || 'sphere'}
              settings={defaultSettings}
              layerOpacities={[]}
              onLayerOpacitiesInit={() => {}}
            />
          </div>

          {/* Phrase */}
          <div>
            <div className="text-xs text-gray-500 font-mono uppercase tracking-wider mb-2">
              Phrase
            </div>
            <h3 className="text-xl font-bold text-white break-words">
              "{cipher.phrase}"
            </h3>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 gap-3">

            {/* Minted Date */}
            {cipher.minted_at && (
              <div className="glass-panel p-3 rounded-xl">
                <div className="flex items-center gap-2 text-xs text-gray-400 mb-1">
                  <Calendar className="w-3 h-3" />
                  <span className="uppercase tracking-wider font-mono">Minted</span>
                </div>
                <div className="text-sm text-white">
                  {formatDistanceToNow(new Date(cipher.minted_at), { addSuffix: true })}
                </div>
              </div>
            )}

            {/* Expiry */}
            {cipher.expiry_at && (
              <div className="glass-panel p-3 rounded-xl">
                <div className="flex items-center gap-2 text-xs text-gray-400 mb-1">
                  <Clock className="w-3 h-3" />
                  <span className="uppercase tracking-wider font-mono">Expires</span>
                </div>
                <div className={`text-sm font-medium ${getExpiryColor()}`}>
                  {isExpired
                    ? 'EXPIRED'
                    : daysLeft !== null
                    ? `${daysLeft} days`
                    : 'Never'}
                </div>
              </div>
            )}

            {/* Owner */}
            {cipher.owner && (
              <div className="glass-panel p-3 rounded-xl col-span-2">
                <div className="flex items-center gap-2 text-xs text-gray-400 mb-1">
                  <User className="w-3 h-3" />
                  <span className="uppercase tracking-wider font-mono">Owner</span>
                </div>
                <div className="text-sm text-white font-mono">
                  {cipher.owner.slice(0, 6)}...{cipher.owner.slice(-4)}
                </div>
              </div>
            )}
          </div>

          {/* Status Badge */}
          {daysLeft !== null && (
            <div className="text-center">
              {isExpired ? (
                <div className="inline-block px-4 py-2 bg-red-500/20 border border-red-500/30 rounded-full">
                  <span className="text-sm font-mono text-red-400 uppercase tracking-wider">
                    Expired
                  </span>
                </div>
              ) : isExpiringSoon ? (
                <div className="inline-block px-4 py-2 bg-orange-500/20 border border-orange-500/30 rounded-full animate-pulse">
                  <span className="text-sm font-mono text-orange-400 uppercase tracking-wider">
                    Expiring Soon - {daysLeft} Days Left
                  </span>
                </div>
              ) : (
                <div className="inline-block px-4 py-2 bg-green-500/20 border border-green-500/30 rounded-full">
                  <span className="text-sm font-mono text-green-400 uppercase tracking-wider">
                    Active
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Custom Actions (passed from parent) */}
          {actions && (
            <div className="space-y-3">
              {actions}
            </div>
          )}

          {/* View on Explorer */}
          {explorerUrl && (
            <button
              onClick={() => window.open(explorerUrl, '_blank')}
              className="w-full px-6 py-3 border border-white/20 rounded-full hover:bg-white/10 transition-colors flex items-center justify-center gap-2"
            >
              <span className="text-sm font-mono">View on BaseScan</span>
              <ExternalLink className="w-4 h-4" />
            </button>
          )}

          {/* Close Button (mobile friendly) */}
          <button
            onClick={onClose}
            className="w-full px-6 py-3 bg-white/5 rounded-full hover:bg-white/10 transition-colors text-sm font-mono"
          >
            Close
          </button>
        </div>
      </div>
    </>
  );
}

export default CipherDetailPanel;
