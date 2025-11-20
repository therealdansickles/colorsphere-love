import { useOutletContext } from 'react-router-dom';
import { useState, useEffect } from 'react';

type GlobalContext = {
  setText: (text: string) => void;
  setMode: (mode: 'sphere' | 'token' | 'mandala') => void;
  setRotationSpeed: (speed: number) => void;
};

export default function Smoke() {
  const { setText, setRotationSpeed } = useOutletContext<GlobalContext>();
  const [localText, setLocalText] = useState('Colorsphere');

  // Update global text when local changes
  useEffect(() => {
    setText(localText);
  }, [localText, setText]);

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col items-end justify-end pb-12">
      <div className="w-full max-w-2xl mx-auto space-y-4">

        {/* Spin Control */}
        <div className="glass-panel py-3 px-4 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-3">
            <span className="mono-label">SPIN</span>
            <input
              type="range"
              min="0"
              max="2.0"
              step="0.1"
              defaultValue="1.0"
              onChange={(e) => setRotationSpeed(parseFloat(e.target.value))}
              className="flex-1 cursor-pointer"
            />
          </div>
        </div>

        {/* Text Input */}
        <div className="glass-panel flex items-center gap-4 p-4">
          <div className="mono-label text-white/50">INPUT:</div>
          <input
            type="text"
            value={localText}
            onChange={(e) => setLocalText(e.target.value)}
            spellCheck={false}
            className="bg-transparent border-none outline-none text-white w-full font-mono text-lg placeholder-white/20"
            placeholder="Enter text..."
          />
          <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_10px_#22c55e]" />
        </div>

        <div className="text-center">
          <div className="mono-label opacity-30">V3.3 PARTICLE MORPHING ENGINE</div>
        </div>
      </div>
    </div>
  );
}
