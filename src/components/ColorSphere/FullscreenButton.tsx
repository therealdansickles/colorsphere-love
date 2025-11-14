import { useState, useEffect } from 'react';
import { Maximize, Minimize } from 'lucide-react';
import { Button } from '@/components/ui/button';

const FullscreenButton = () => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  return (
    <Button
      onClick={toggleFullscreen}
      className="fixed bottom-8 sm:bottom-12 right-4 sm:right-8 w-11 h-11 min-w-[44px] min-h-[44px] bg-[hsl(var(--button-bg))] border border-border rounded-full hover:bg-[hsl(var(--button-bg))] hover:scale-105 backdrop-blur-3xl z-10 touch-manipulation"
      size="icon"
    >
      {isFullscreen ? (
        <Minimize className="w-5 h-5 text-muted-foreground" />
      ) : (
        <Maximize className="w-5 h-5 text-muted-foreground" />
      )}
    </Button>
  );
};

export default FullscreenButton;
