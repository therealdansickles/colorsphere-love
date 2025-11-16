import { Button } from '@/components/ui/button';
import { Settings } from 'lucide-react';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';

interface TopControlsProps {
  onSettingsClick: () => void;
}

const TopControls = ({ onSettingsClick }: TopControlsProps) => {
  return (
    <div className="fixed top-4 sm:top-6 right-4 sm:right-8 flex gap-2 sm:gap-4 z-[100]">
      <Button
        onClick={onSettingsClick}
        className="w-11 h-11 min-h-[44px] min-w-[44px] bg-[hsl(var(--button-bg))] border border-border rounded-full hover:bg-[hsl(var(--button-bg))] hover:scale-105 backdrop-blur-3xl touch-manipulation"
        size="icon"
      >
        <Settings className="w-5 h-5 text-muted-foreground" />
      </Button>

      <PrivyAuthButton />
    </div>
  );
};

export default TopControls;
