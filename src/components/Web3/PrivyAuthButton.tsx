import { Button } from '@/components/ui/button';

// Temporary stub while Privy is isolated. Safe to load without PrivyProvider.
const PrivyAuthButton = () => {
  return (
    <Button
      className="h-11 min-h-[44px] px-4 sm:px-6 rounded-full bg-[hsl(var(--button-bg))] border border-border backdrop-blur-3xl"
      onClick={() => console.warn('[Privy] Temporarily disabled for debugging')}
    >
      Connect
    </Button>
  );
};

export default PrivyAuthButton;
