import { Link, useLocation } from 'react-router-dom';
import { usePrivy } from '@privy-io/react-auth';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';
import { Button } from '@/components/ui/button';
import { Layers } from 'lucide-react';

interface MainNavProps {
  variant?: 'light' | 'dark';
}

export function MainNav({ variant = 'dark' }: MainNavProps) {
  const { authenticated } = usePrivy();
  const location = useLocation();

  const textColor = variant === 'light' 
    ? 'text-foreground/70 hover:text-foreground' 
    : 'text-foreground/70 hover:text-foreground';

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-xl border-b border-border/10">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo/Brand */}
        <Link to="/" className="flex items-center gap-2 group">
          <span className="font-display text-xl font-bold gradient-canonical-text">
            Colorsphere
          </span>
        </Link>

        {/* Nav Links + Auth */}
        <div className="flex items-center gap-4">
          <Link to="/explore">
            <Button 
              variant="ghost" 
              className={`${textColor} font-medium`}
            >
              Explore
            </Button>
          </Link>

          <Link to="/mint">
            <Button 
              variant="ghost" 
              className={`${textColor} font-medium`}
            >
              Mint
            </Button>
          </Link>

          {authenticated && (
            <Link to="/my-phrases">
              <Button 
                variant="ghost" 
                className={`${textColor} font-medium flex items-center gap-2`}
              >
                <Layers className="w-4 h-4" />
                My Ciphers
              </Button>
            </Link>
          )}

          <PrivyAuthButton />
        </div>
      </div>
    </nav>
  );
}
