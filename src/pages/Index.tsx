import { useNavigate } from 'react-router-dom';
import { useHasSoulbound } from '@/hooks/useSoulboundColorsphere';

export default function Index() {
  const navigate = useNavigate();
  const { hasSoulbound } = useHasSoulbound();

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col items-center justify-center">
      <div className="text-center max-w-2xl space-y-8 slide-up">

        {/* Hero Text */}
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

        {/* Enter Button - V3.3 White Pill Style */}
        <div className="pt-4">
          <button
            onClick={() => navigate(hasSoulbound ? '/colorlab' : '/soulbound')}
            className="px-8 py-4 bg-white text-black font-bold rounded-full hover:scale-105 transition-all"
          >
            Enter
          </button>
        </div>
      </div>
    </div>
  );
}
