import React from 'react';
import { FeatherColor, Accessory } from '../types';

interface ChickenAvatarProps {
  feathers?: FeatherColor;
  accessory?: Accessory;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  animate?: boolean;
}

const FEATHER_COLORS: Record<FeatherColor, { body: string; shadow: string; wing: string }> = {
  butter: { body: '#FFD152', shadow: '#E5B42C', wing: '#F3BE33' },
  snow: { body: '#FFFFFF', shadow: '#E4E7EB', wing: '#F0F2F5' },
  ginger: { body: '#E67E22', shadow: '#C0392B', wing: '#D35400' },
  cocoa: { body: '#795548', shadow: '#5D4037', wing: '#6D4C41' },
  slate: { body: '#8FA3B0', shadow: '#718797', wing: '#7F95A5' },
  blush: { body: '#F8B4BD', shadow: '#E797A2', wing: '#EDA2AC' },
};

const SIZES = {
  xs: 24,
  sm: 34,
  md: 46,
  lg: 64,
  xl: 88,
  '2xl': 120,
};

export const ChickenAvatar: React.FC<ChickenAvatarProps> = ({
  feathers = 'butter',
  accessory = 'none',
  size = 'md',
  className = '',
  animate = false,
}) => {
  const pixelSize = SIZES[size] || 46;
  const colors = FEATHER_COLORS[feathers] || FEATHER_COLORS.butter;

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className} ${
        animate ? 'hover:scale-105 transition-transform' : ''
      }`}
      style={{ width: pixelSize, height: pixelSize }}
      aria-label={`Chicken with ${feathers} feathers and ${accessory} accessory`}
    >
      <svg
        viewBox="0 0 100 100"
        width="100%"
        height="100%"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="overflow-visible"
      >
        {/* Tail feathers */}
        <path
          d="M26 62C18 58 13 62 10 68C14 74 22 73 28 68Z"
          fill={colors.shadow}
          stroke="#2B1E16"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M28 54C20 48 14 51 12 58C17 62 25 61 30 58Z"
          fill={colors.body}
          stroke="#2B1E16"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />

        {/* Feet */}
        <path
          d="M44 86L41 94M44 86L45 95M44 86L49 93"
          stroke="#E65100"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M60 86L57 94M60 86L61 95M60 86L65 93"
          stroke="#E65100"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Main Body */}
        <ellipse
          cx="52"
          cy="58"
          rx="34"
          ry="30"
          fill={colors.body}
          stroke="#2B1E16"
          strokeWidth="4"
        />

        {/* Belly Shadow/Texture */}
        <path
          d="M26 64C32 78 48 86 64 84C76 82 82 74 84 66C78 78 60 83 44 81C32 79 27 72 26 64Z"
          fill={colors.shadow}
          opacity="0.6"
        />

        {/* Wing */}
        <path
          d="M36 56C36 56 42 74 58 74C64 74 66 68 64 62C61 54 48 52 36 56Z"
          fill={colors.wing}
          stroke="#2B1E16"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />

        {/* Comb (Red crest on head) */}
        <path
          d="M48 30C46 22 52 16 57 20C62 14 70 17 71 24C77 20 83 25 81 33C75 33 58 31 48 30Z"
          fill="#DE3C4B"
          stroke="#2B1E16"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />

        {/* Wattle (red bit under beak) */}
        <path
          d="M74 58C77 64 82 65 83 60C84 55 79 53 74 58Z"
          fill="#DE3C4B"
          stroke="#2B1E16"
          strokeWidth="3"
        />

        {/* Eye */}
        <ellipse cx="67" cy="46" rx="6.5" ry="7.5" fill="#FFFFFF" stroke="#2B1E16" strokeWidth="3" />
        <circle cx="68" cy="46" r="3.8" fill="#2B1E16" />
        <circle cx="69.5" cy="44" r="1.5" fill="#FFFFFF" />

        {/* Blush cheek */}
        <circle cx="58" cy="56" r="4.5" fill="#FF8A80" opacity="0.45" />

        {/* Beak */}
        <path
          d="M76 46L88 51C86 54 82 56 76 57Z"
          fill="#FF9800"
          stroke="#2B1E16"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />

        {/* Accessories */}
        {accessory === 'crown' && (
          <g>
            {/* Royal Gold Crown */}
            <path
              d="M52 26L48 13L59 19L69 11L79 19L90 13L86 26Z"
              fill="#FFD700"
              stroke="#2B1E16"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            {/* Jewels */}
            <circle cx="59" cy="20" r="1.8" fill="#E91E63" />
            <circle cx="69" cy="18" r="2.2" fill="#2196F3" />
            <circle cx="79" cy="20" r="1.8" fill="#4CAF50" />
          </g>
        )}

        {accessory === 'shades' && (
          <g>
            {/* Cool Sunglasses */}
            <path
              d="M55 45L60 41L85 41L84 54L69 54L66 48L61 54L54 54Z"
              fill="#1E272E"
              stroke="#2B1E16"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            {/* Lens Glare */}
            <line x1="72" y1="44" x2="79" y2="51" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            <line x1="64" y1="45" x2="67" y2="48" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        )}

        {accessory === 'bow' && (
          <g>
            {/* Bowtie on neck */}
            <path
              d="M62 67L54 62V74L62 69L70 74V62L62 67Z"
              fill="#9C27B0"
              stroke="#2B1E16"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <circle cx="62" cy="68" r="3" fill="#BA68C8" stroke="#2B1E16" strokeWidth="2.5" />
          </g>
        )}

        {accessory === 'party' && (
          <g>
            {/* Party Cone Hat */}
            <path
              d="M52 27L68 2L80 28Z"
              fill="#00D2D3"
              stroke="#2B1E16"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            {/* Stripes */}
            <path d="M57 19L74 20" stroke="#FF6B6B" strokeWidth="3" />
            <path d="M62 10L71 11" stroke="#FECA57" strokeWidth="3" />
            {/* Pom-pom */}
            <circle cx="68" cy="2" r="4.5" fill="#FECA57" stroke="#2B1E16" strokeWidth="2.5" />
          </g>
        )}

        {accessory === 'flower' && (
          <g>
            {/* Tropical Pink Flower */}
            <circle cx="75" cy="26" r="3.5" fill="#FF6B81" stroke="#2B1E16" strokeWidth="2" />
            <circle cx="81" cy="29" r="3.5" fill="#FF6B81" stroke="#2B1E16" strokeWidth="2" />
            <circle cx="82" cy="36" r="3.5" fill="#FF6B81" stroke="#2B1E16" strokeWidth="2" />
            <circle cx="76" cy="38" r="3.5" fill="#FF6B81" stroke="#2B1E16" strokeWidth="2" />
            <circle cx="71" cy="32" r="3.5" fill="#FF6B81" stroke="#2B1E16" strokeWidth="2" />
            {/* Center */}
            <circle cx="77" cy="32" r="3" fill="#FFD32A" stroke="#2B1E16" strokeWidth="2" />
          </g>
        )}
      </svg>
    </div>
  );
};
