import { motion } from 'framer-motion';
import { isMobile } from '@/lib/utils/device';

interface MobileLoaderProps {
  text?: string;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Performance-optimized loader that uses simpler animations on mobile
 */
export default function MobileLoader({ text = 'Loading...', size = 'md' }: MobileLoaderProps) {
  const mobile = isMobile();

  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
  };

  const dotSizes = {
    sm: 'w-1 h-1',
    md: 'w-1.5 h-1.5',
    lg: 'w-2 h-2',
  };

  // Simple CSS spinner for mobile (GPU-accelerated, no JS animation)
  if (mobile) {
    return (
      <div className="flex flex-col items-center gap-3">
        <div className={`${sizeClasses[size]} relative`}>
          <div className="absolute inset-0 rounded-full border-2 border-white/20" />
          <div
            className="absolute inset-0 rounded-full border-2 border-transparent border-t-white animate-spin"
            style={{ animationDuration: '0.8s' }}
          />
        </div>
        {text && (
          <span className="text-xs font-mono text-gray-400">{text}</span>
        )}
      </div>
    );
  }

  // Fancy dot animation for desktop
  return (
    <div className="flex flex-col items-center gap-3">
      <div className={`flex gap-1 ${sizeClasses[size]}`}>
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className={`${dotSizes[size]} rounded-full bg-white`}
            animate={{
              y: [0, -8, 0],
              opacity: [0.5, 1, 0.5],
            }}
            transition={{
              duration: 0.6,
              repeat: Infinity,
              delay: i * 0.15,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>
      {text && (
        <span className="text-xs font-mono text-gray-400">{text}</span>
      )}
    </div>
  );
}

/**
 * Full-screen loading overlay
 */
export function FullScreenLoader({ text = 'Loading...' }: { text?: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="glass-panel p-8 rounded-2xl text-center">
        <MobileLoader text={text} size="lg" />
      </div>
    </div>
  );
}

/**
 * Skeleton loader for cards/content
 */
export function SkeletonCard({ className = '' }: { className?: string }) {
  const mobile = isMobile();

  return (
    <div className={`glass-panel rounded-xl overflow-hidden ${className}`}>
      <div
        className={`h-full w-full bg-gradient-to-r from-white/5 via-white/10 to-white/5 ${
          mobile ? '' : 'animate-pulse'
        }`}
        style={mobile ? undefined : {
          backgroundSize: '200% 100%',
          animation: 'shimmer 1.5s infinite',
        }}
      />
    </div>
  );
}
