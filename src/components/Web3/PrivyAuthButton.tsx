import { usePrivy } from '@privy-io/react-auth';
import { Button } from '@/components/ui/button';

const PrivyAuthButton = () => {
  const { ready, authenticated, login, logout, user } = usePrivy();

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

  if (authenticated) {
    return (
      <Button
        onClick={logout}
        className="h-11 min-h-[44px] px-4 sm:px-6 rounded-full bg-[hsl(var(--button-bg))] border border-border backdrop-blur-3xl"
      >
        {user?.wallet?.address?.slice(0, 6)}...{user?.wallet?.address?.slice(-4)}
      </Button>
    );
  }

  return (
    <Button
      onClick={login}
      className="h-11 min-h-[44px] px-4 sm:px-6 rounded-full bg-[hsl(var(--button-bg))] border border-border backdrop-blur-3xl"
    >
      Connect
    </Button>
  );
};

export default PrivyAuthButton;
