import { ReactNode } from 'react';

interface TwoColumnLayoutProps {
  leftContent?: ReactNode;  // Sphere area content (mode switcher, etc.)
  rightContent: ReactNode;  // Panel content
  className?: string;
}

/**
 * TwoColumnLayout - Side-by-side layout with sphere area (left) and panel area (right)
 *
 * Desktop (lg+): 60/40 grid split - mode switcher bottom-left, panel right
 * Mobile: Stack vertically - sphere fills viewport with mode switcher at bottom-center,
 *         panel slides up from bottom with rounded corners
 *
 * Uses fixed positioning to fill the viewport (escapes GlobalLayout padding).
 * The left column is transparent to show the particle sphere through it.
 * The right column contains glass panels for UI content.
 */
const TwoColumnLayout = ({ leftContent, rightContent, className = '' }: TwoColumnLayoutProps) => {
  return (
    <div
      className={`
        fixed inset-0 z-10 pt-16 sm:pt-20 lg:pt-24 pointer-events-none
        flex flex-col lg:grid lg:grid-cols-[3fr_2fr]
        ${className}
      `}
    >
      {/* Mobile: Mode switcher floats at bottom center above the panel */}
      {leftContent && (
        <div className="lg:hidden absolute left-1/2 -translate-x-1/2 bottom-[45%] z-20 pointer-events-auto">
          {leftContent}
        </div>
      )}

      {/* Sphere Area (Left on desktop) - Transparent to show particles */}
      <div className="hidden lg:flex relative h-full items-end justify-start p-6 pointer-events-none">
        {leftContent && (
          <div className="pointer-events-auto">
            {leftContent}
          </div>
        )}
      </div>

      {/* Panel Area (Right on desktop, Bottom on mobile) - Glass panels */}
      <div className="
        flex-1 lg:h-full flex flex-col justify-end lg:justify-center
        p-4 sm:p-6 lg:p-8 pointer-events-auto overflow-y-auto
        mt-auto
      ">
        {rightContent}
      </div>
    </div>
  );
};

export default TwoColumnLayout;
