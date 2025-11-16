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
        variant="ghost"
        className="w-11 h-11 min-h-[44px] min-w-[44px] glass-panel-subtle hover:glass-panel hover:scale-110 transition-all duration-300 touch-manipulation"
        size="icon"
      >
        <Settings className="w-5 h-5 text-muted-foreground" />
      </Button>

      <PrivyAuthButton />
    </div>
  );
};

export default TopControls;
