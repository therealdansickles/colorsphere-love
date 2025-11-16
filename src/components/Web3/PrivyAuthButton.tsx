import { usePrivy, useWallets } from '@privy-io/react-auth';
import { Button } from '@/components/ui/button';
import { Wallet, LogOut } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const PrivyAuthButton = () => {
  const { ready, authenticated, login, logout, user } = usePrivy();
  const { wallets } = useWallets();

  const activeWallet = wallets[0];
  const address = activeWallet?.address;

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  if (!ready) {
    return (
      <Button
        disabled
        className="h-11 min-h-[44px] px-4 sm:px-6 rounded-full bg-[hsl(var(--button-bg))] border border-border backdrop-blur-3xl"
      >
        Loading...
      </Button>
    );
  }

  if (!authenticated) {
    return (
      <Button
        onClick={login}
        className="h-11 min-h-[44px] px-4 sm:px-6 rounded-full flex items-center gap-2 text-sm gradient-primary text-white hover:scale-105 hover:shadow-lg hover:shadow-primary/30 transition-all backdrop-blur-3xl touch-manipulation"
      >
        <Wallet className="w-4 h-4" />
        <span className="hidden md:inline">Connect</span>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="h-11 min-h-[44px] px-4 sm:px-6 rounded-full flex items-center gap-2 text-sm bg-[hsl(var(--button-bg))] border border-border text-foreground hover:bg-[hsl(var(--button-bg))] transition-all backdrop-blur-3xl touch-manipulation">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
          </svg>
          <span className="hidden md:inline">
            {address ? formatAddress(address) : user?.email?.address || 'Connected'}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {address && (
          <DropdownMenuItem disabled className="text-xs text-muted-foreground">
            {address}
          </DropdownMenuItem>
        )}
        {user?.email?.address && (
          <DropdownMenuItem disabled className="text-xs text-muted-foreground">
            {user.email.address}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={logout} className="text-destructive cursor-pointer">
          <LogOut className="w-4 h-4 mr-2" />
          Disconnect
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default PrivyAuthButton;
