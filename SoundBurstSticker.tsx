import React from 'react';
import { SoundBurstType } from '../types';
import { getSoundBurstTheme } from '../utils/coopLogic';

interface SoundBurstStickerProps {
  burst: SoundBurstType;
  className?: string;
  onClick?: () => void;
}

export const SoundBurstSticker: React.FC<SoundBurstStickerProps> = ({
  burst,
  className = '',
  onClick,
}) => {
  const theme = getSoundBurstTheme(burst);

  return (
    <div
      onClick={onClick}
      className={`relative inline-block cursor-pointer select-none transition-transform hover:scale-105 active:scale-95 ${theme.rotation} ${className}`}
      aria-label={`Sound sticker: ${burst}`}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onClick?.();
        }
      }}
    >
      <svg
        viewBox="0 0 240 100"
        className="w-44 sm:w-56 h-auto drop-shadow-[3px_4px_0_#2B1E16] overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Comic Starburst Polygon */}
        <polygon
          points="
            15,50 35,28 30,12 65,22 80,5 110,20 135,2 155,18 190,6 195,25 225,20 215,42 
            238,55 218,68 230,85 198,78 185,96 160,82 140,98 115,80 85,95 75,76 40,88 45,68 15,50
          "
          fill={theme.bg}
          stroke="#2B1E16"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Inner Highlight Layer */}
        <polygon
          points="
            22,50 38,32 35,20 64,28 78,14 105,26 128,12 146,24 176,14 182,28 206,25 198,42 
            218,54 200,64 210,77 184,72 172,86 150,75 132,87 111,73 87,84 78,70 50,79 53,64 22,50
          "
          fill="#FFFFFF"
          opacity="0.15"
        />
      </svg>
      {/* Centered Comic Text */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none px-4">
        <span
          className="font-chewy text-2xl sm:text-3xl tracking-wider text-center leading-none text-white drop-shadow-[0_2px_0_#2B1E16]"
          style={{ color: theme.text }}
        >
          {burst}
        </span>
      </div>
    </div>
  );
};
