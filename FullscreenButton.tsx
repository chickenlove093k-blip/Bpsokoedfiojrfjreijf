import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { fullscreenManager } from '../utils/fullscreen';

interface FullscreenButtonProps {
  showLabel?: boolean;
  className?: string;
}

export const FullscreenButton: React.FC<FullscreenButtonProps> = ({
  showLabel = false,
  className = '',
}) => {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    fullscreenManager.isFullscreen()
  );

  useEffect(() => {
    setIsFullscreen(fullscreenManager.isFullscreen());
    return fullscreenManager.subscribe((active) => setIsFullscreen(active));
  }, []);

  const handleToggle = () => {
    void fullscreenManager.toggle();
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={isFullscreen}
      aria-label={isFullscreen ? 'Exit full screen' : 'Full screen view'}
      title={isFullscreen ? 'Exit full screen' : 'Full screen view'}
      className={`comic-btn rounded-xl bg-[#FFF3D6] hover:bg-[#FFE8B3] comic-border comic-shadow-sm flex items-center justify-center gap-1.5 text-[#2B1E16] cursor-pointer shrink-0 ${
        showLabel ? 'px-3 py-1.5 font-chewy text-xs sm:text-sm' : 'w-7 h-7 sm:w-9 sm:h-9'
      } ${className}`}
    >
      {isFullscreen ? (
        <Minimize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#DE3C4B]" />
      ) : (
        <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#2B1E16]" />
      )}
      {showLabel && <span>{isFullscreen ? 'Exit Full' : 'Full Screen'}</span>}
    </button>
  );
};
