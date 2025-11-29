import { ReactNode } from 'react';

interface TwoColumnLayoutProps {
  leftContent?: ReactNode;  // Sphere area content (mode switcher, etc.)
  rightContent: ReactNode;  // Panel content
  className?: string;
}

/**
 * TwoColumnLayout - Side-by-side layout with sphere area (left) and panel area (right)
 *
 * Desktop (lg+): 60/40 grid split
 * Mobile: Stack vertically, sphere on top (40vh), panel below
 *
 * Uses fixed positioning to fill the viewport (escapes GlobalLayout padding).
 * The left column is transparent to show the particle sphere through it.
 * The right column contains glass panels for UI content.
 */
const TwoColumnLayout = ({ leftContent, rightContent, className = '' }: TwoColumnLayoutProps) => {
  return (
    <div
      className={`
        fixed inset-0 z-10 pt-20 sm:pt-24 pointer-events-none
        flex flex-col lg:grid lg:grid-cols-[3fr_2fr]
        ${className}
      `}
    >
      {/* Sphere Area (Left) - Transparent to show particles */}
      <div className="relative min-h-[40vh] lg:min-h-0 lg:h-full flex items-end justify-start p-6 pointer-events-none">
        {leftContent && (
          <div className="pointer-events-auto">
            {leftContent}
          </div>
        )}
      </div>

      {/* Panel Area (Right) - Glass panels */}
      <div className="flex-1 lg:h-full flex flex-col justify-center p-6 lg:p-8 pointer-events-auto overflow-y-auto">
        {rightContent}
      </div>
    </div>
  );
};

export default TwoColumnLayout;
