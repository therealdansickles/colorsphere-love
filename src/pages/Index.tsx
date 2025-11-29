import { useNavigate } from 'react-router-dom';
import { useHasSoulbound } from '@/hooks/useSoulboundColorsphere';
import ModeSwitcher from '@/components/UI/ModeSwitcher';

export default function Index() {
  const navigate = useNavigate();
  const { hasSoulbound } = useHasSoulbound();

  return (
    <div className="fixed inset-0 z-10 pointer-events-none">
      {/* Mode Switcher - Bottom Left */}
      <div className="absolute bottom-6 left-6 pointer-events-auto">
        <ModeSwitcher />
      </div>

      {/* Enter Button - Bottom Center */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 pointer-events-auto">
        <button
          onClick={() => navigate(hasSoulbound ? '/colorlab' : '/soulbound')}
          className="px-8 py-4 bg-white text-black font-bold rounded-full hover:scale-105 transition-all shadow-[0_0_30px_rgba(255,255,255,0.3)]"
        >
          Enter
        </button>
      </div>
    </div>
  );
}
