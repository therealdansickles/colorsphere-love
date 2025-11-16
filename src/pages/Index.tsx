import { Link } from 'react-router-dom';
import { MainNav } from '@/components/Navigation/MainNav';

export default function Index() {
  return (
    <>
      <MainNav variant="light" />
      
      <main className="min-h-screen flex items-center justify-center px-4 py-12 relative overflow-hidden">
        {/* Subtle background texture */}
        <div className="absolute inset-0 opacity-[0.015] pointer-events-none">
          <div className="absolute inset-0" style={{ 
            backgroundImage: 'radial-gradient(circle at 2px 2px, hsl(var(--foreground)) 1px, transparent 1px)',
            backgroundSize: '32px 32px'
          }} />
        </div>

        {/* Main content */}
        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-12">
          {/* Hero section */}
          <div className="space-y-6">
            <h1 className="font-display font-bold text-6xl sm:text-7xl md:text-8xl tracking-[0.12em] uppercase gradient-canonical-text">
              Colorsphere
            </h1>
            
            <div className="space-y-3 max-w-2xl mx-auto">
              <p className="text-xl sm:text-2xl font-medium text-foreground/90">
                A Language of Color Encoded from Text
              </p>
              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
                A scientific instrument made by artists. Transform your words into unique, 
                on-chain color visualizations—a canvas for creators and a gallery for collectors.
              </p>
            </div>
          </div>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link 
              to="/mint"
              className="group relative inline-flex items-center justify-center px-8 py-4 rounded-full font-medium text-base overflow-hidden transition-all duration-300 hover:scale-105"
            >
              <div className="absolute inset-0 gradient-canonical animate-gradient-drift" />
              <span className="relative z-10 text-white">Encode Your Cipher</span>
            </Link>
            
            <Link 
              to="/smoke"
              className="group inline-flex items-center justify-center px-8 py-4 rounded-full font-medium text-base border-2 transition-all duration-300 hover:scale-105 glass-panel"
              style={{ borderImage: 'linear-gradient(90deg, hsl(var(--gradient-magenta)), hsl(var(--gradient-cyan))) 1' }}
            >
              <span className="gradient-canonical-text">Explore the Canvas</span>
            </Link>
          </div>

        {/* Feature hints */}
        <div className="grid sm:grid-cols-3 gap-6 max-w-3xl mx-auto pt-12">
          <div className="space-y-2 p-6 rounded-2xl glass-panel-subtle">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[hsl(var(--gradient-magenta))] to-[hsl(var(--gradient-orange))] mx-auto opacity-80" />
            <h3 className="font-display font-semibold text-sm uppercase tracking-wider">Text → Color</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Every phrase generates a unique color signature through cipher encoding
            </p>
          </div>
          
          <div className="space-y-2 p-6 rounded-2xl glass-panel-subtle">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[hsl(var(--gradient-cyan))] to-[hsl(var(--gradient-blue))] mx-auto opacity-80" />
            <h3 className="font-display font-semibold text-sm uppercase tracking-wider">On-Chain Art</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Mint your color language as a permanent, collectible artwork
            </p>
          </div>
          
          <div className="space-y-2 p-6 rounded-2xl glass-panel-subtle">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[hsl(var(--gradient-yellow))] to-[hsl(var(--gradient-green))] mx-auto opacity-80" />
            <h3 className="font-display font-semibold text-sm uppercase tracking-wider">Artist Canvas</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              A platform where artists define ciphers and collectors explore
            </p>
          </div>
        </div>
      </div>
    </main>
    </>
  );
}

