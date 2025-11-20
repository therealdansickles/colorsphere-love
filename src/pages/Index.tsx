import { useNavigate } from 'react-router-dom';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';
import ImmersiveBackground from '@/components/ColorSphere/ImmersiveBackground';
import { useHasSoulbound } from '@/hooks/useSoulboundColorsphere';
import { useAccount } from 'wagmi';

export default function Index() {
  const navigate = useNavigate();
  const { ready: privyReady, authenticated } = useSafePrivy();
  const { address } = useAccount();
  const { hasSoulbound } = useHasSoulbound();

  // Generate seed for sphere based on wallet
  const sphereSeed = address || 'colorsphere';

  return (
    <div className="h-screen w-screen relative overflow-hidden bg-[#050505]">

      {/* Full-screen 3D Background */}
      <ImmersiveBackground seed={sphereSeed} shape="sphere" />

      {/* Header */}
      <header className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center z-20">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 border border-white/30 rounded-full flex items-center justify-center">
            <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
          </div>
          <h1 className="text-lg font-bold tracking-widest uppercase">
            Colorsphere
          </h1>
        </div>

        {/* Wallet Connect / Status */}
        {!privyReady ? (
          <div className="w-32" />
        ) : !authenticated ? (
          <button
            onClick={() => {
              const btn = document.querySelector('[data-privy-button]') as HTMLButtonElement;
              btn?.click();
            }}
            className="font-mono text-xs border border-white/20 hover:bg-white hover:text-black transition-colors px-6 py-2 rounded-full uppercase tracking-wide"
          >
            [ Connect Wallet ]
          </button>
        ) : address ? (
          <div className="font-mono text-xs px-4 py-2 bg-white/5 rounded-full border border-white/10">
            <span className="text-green-400">●</span> {address.slice(0, 4)}...{address.slice(-4)}
          </div>
        ) : (
          <div className="w-32" />
        )}

        {/* Hidden Privy button for programmatic click */}
        <div className="hidden">
          <PrivyAuthButton />
        </div>
      </header>

      {/* Main Content - Centered over sphere */}
      <main className="relative z-10 h-full flex flex-col items-center justify-center px-6">
        <div className="text-center max-w-2xl space-y-8 slide-up">

          {/* Hero Text - overlaid on sphere */}
          <h2 className="text-5xl md:text-7xl font-light tracking-tighter">
            Mint Your <br/>
            <span className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-white">
              Reality
            </span>
          </h2>
          <p className="text-gray-400 max-w-md mx-auto text-sm leading-relaxed">
            Your Soulbound Identity is the key.<br />
            Lease words. Mint Artist Cyphers.<br />
            Build your eternal library.
          </p>

          {/* Enter Button */}
          <div className="pt-4">
            <button
              onClick={() => navigate(hasSoulbound ? '/colorlab' : '/soulbound')}
              className="group relative px-8 py-4 bg-white text-black font-bold rounded-full overflow-hidden transition-all hover:scale-105"
            >
              <span className="relative z-10 flex items-center gap-2">
                Enter
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-purple-400 transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-300" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
