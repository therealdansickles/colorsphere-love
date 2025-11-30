import { useEffect, useState } from 'react';
import { useWallets } from '@privy-io/react-auth';
import { useSetActiveWallet } from '@privy-io/wagmi';
import { useAccount } from 'wagmi';

/**
 * Hook that automatically connects the Privy embedded wallet to wagmi
 * when a user logs in via email (which creates an embedded wallet)
 *
 * This solves the issue where email login authenticates via Privy but
 * wagmi's useAccount hook doesn't see the embedded wallet until it's
 * explicitly set as the active wallet.
 */
export function useAutoConnectWallet() {
  const { wallets, ready: walletsReady } = useWallets();
  const { setActiveWallet } = useSetActiveWallet();
  const { address: wagmiAddress, isConnected } = useAccount();
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionAttempted, setConnectionAttempted] = useState(false);

  useEffect(() => {
    // Only attempt to connect once per session
    if (connectionAttempted) return;

    // Wait for wallets to be ready
    if (!walletsReady) return;

    // If wagmi already has an address, we're good
    if (isConnected && wagmiAddress) return;

    // Look for the embedded wallet (created for email users)
    const embeddedWallet = wallets.find(
      (wallet) => wallet.walletClientType === 'privy'
    );

    // Also check for any wallet with an address if no embedded wallet
    const anyWallet = embeddedWallet || wallets[0];

    if (anyWallet && !isConnected) {
      setIsConnecting(true);
      setConnectionAttempted(true);

      // Set the wallet as active for wagmi
      setActiveWallet(anyWallet)
        .then(() => {
          console.log('Auto-connected wallet:', anyWallet.address);
        })
        .catch((err) => {
          console.error('Failed to auto-connect wallet:', err);
        })
        .finally(() => {
          setIsConnecting(false);
        });
    }
  }, [wallets, walletsReady, isConnected, wagmiAddress, setActiveWallet, connectionAttempted]);

  // Reset connection attempt when user disconnects
  useEffect(() => {
    if (!walletsReady || wallets.length === 0) {
      setConnectionAttempted(false);
    }
  }, [walletsReady, wallets.length]);

  return {
    isConnecting,
    // Provide the effective address (from wagmi or directly from Privy)
    effectiveAddress: wagmiAddress || wallets?.[0]?.address,
    isReady: walletsReady && (isConnected || wallets.length > 0),
  };
}
