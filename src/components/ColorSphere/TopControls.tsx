import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Wallet, Sun, Moon, Settings } from 'lucide-react';
import { useTheme } from 'next-themes';

interface TopControlsProps {
  onSettingsClick: () => void;
}

const TopControls = ({ onSettingsClick }: TopControlsProps) => {
  const [walletConnected, setWalletConnected] = useState(false);
  const { theme, setTheme } = useTheme();

  const handleWalletClick = () => {
    if (!walletConnected) {
      setTimeout(() => {
        setWalletConnected(true);
        alert('Wallet connected! You can now mint Colorspheres.');
      }, 1000);
    } else {
      setWalletConnected(false);
    }
  };

  return (
    <div className="fixed top-8 right-8 flex gap-4 z-[100]">
      <Button
        onClick={handleWalletClick}
        className={`h-11 px-6 rounded-full flex items-center gap-2 text-sm transition-all backdrop-blur-3xl ${
          walletConnected
            ? 'bg-[hsl(var(--button-bg))] border border-border text-foreground hover:bg-[hsl(var(--button-bg))]'
            : 'gradient-primary text-white hover:scale-105 hover:shadow-lg hover:shadow-primary/30'
        }`}
      >
        {walletConnected ? (
          <>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
            </svg>
            <span className="hidden md:inline">0x742d...Bc9e</span>
          </>
        ) : (
          <>
            <Wallet className="w-4 h-4" />
            <span className="hidden md:inline">Connect</span>
          </>
        )}
      </Button>

      <Button
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        className="w-11 h-11 bg-[hsl(var(--button-bg))] border border-border rounded-full hover:bg-[hsl(var(--button-bg))] hover:scale-105 backdrop-blur-3xl"
        size="icon"
      >
        {theme === 'dark' ? (
          <Sun className="w-5 h-5 text-muted-foreground" />
        ) : (
          <Moon className="w-5 h-5 text-muted-foreground" />
        )}
      </Button>

      <Button
        onClick={onSettingsClick}
        className="w-11 h-11 bg-[hsl(var(--button-bg))] border border-border rounded-full hover:bg-[hsl(var(--button-bg))] hover:scale-105 backdrop-blur-3xl"
        size="icon"
      >
        <Settings className="w-5 h-5 text-muted-foreground" />
      </Button>
    </div>
  );
};

export default TopControls;
