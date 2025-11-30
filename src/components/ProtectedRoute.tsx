import { ReactNode, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import { useHasSoulbound } from '@/hooks/useSoulboundColorsphere';
import { useAutoConnectWallet } from '@/hooks/useAutoConnectWallet';

interface ProtectedRouteProps {
  children: ReactNode;
  requireSoulbound?: boolean;
}

/**
 * Route guard component that protects authenticated routes.
 *
 * - Auto-connects embedded wallets for email users
 * - Redirects unauthenticated users to /soulbound
 * - Optionally requires Soulbound token ownership
 * - Shows loading state while checking auth status
 */
export default function ProtectedRoute({
  children,
  requireSoulbound = false
}: ProtectedRouteProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { ready: privyReady, authenticated } = useSafePrivy();

  // Auto-connect embedded wallet for email users
  const { isReady: isWalletReady, isConnecting } = useAutoConnectWallet();

  const { hasSoulbound, isLoading: isCheckingSoulbound } = useHasSoulbound();

  // Redirect if not authenticated
  useEffect(() => {
    if (privyReady && !authenticated) {
      // Store intended destination for redirect after auth
      sessionStorage.setItem('authRedirect', location.pathname);
      navigate('/soulbound', { replace: true });
    }
  }, [privyReady, authenticated, navigate, location.pathname]);

  // Redirect if soulbound required but not owned
  useEffect(() => {
    if (requireSoulbound && privyReady && authenticated && !isCheckingSoulbound) {
      if (!hasSoulbound) {
        navigate('/soulbound', { replace: true });
      }
    }
  }, [requireSoulbound, privyReady, authenticated, isCheckingSoulbound, hasSoulbound, navigate]);

  // Show loading while checking auth
  if (!privyReady) {
    return (
      <div className="fixed inset-0 z-10 flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading...
        </div>
      </div>
    );
  }

  // Show loading while connecting wallet (for email users)
  if (authenticated && isConnecting) {
    return (
      <div className="fixed inset-0 z-10 flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          Connecting wallet...
        </div>
      </div>
    );
  }

  // Show loading while checking soulbound (if required)
  // Wait for wallet to be ready before checking soulbound
  if (requireSoulbound && (isCheckingSoulbound || !isWalletReady)) {
    return (
      <div className="fixed inset-0 z-10 flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          Checking access...
        </div>
      </div>
    );
  }

  // Not authenticated - will redirect via useEffect
  if (!authenticated) {
    return null;
  }

  // Soulbound required but not owned - will redirect via useEffect
  if (requireSoulbound && !hasSoulbound) {
    return null;
  }

  return <>{children}</>;
}
