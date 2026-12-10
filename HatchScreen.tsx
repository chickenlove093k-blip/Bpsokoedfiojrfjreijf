import React, { useState } from 'react';
import { FeatherColor, Accessory, ChickenProfile } from '../types';
import { ChickenAvatar } from './ChickenAvatar';
import { FullscreenButton } from './FullscreenButton';
import { generateChickenName, getFeatherDescription } from '../utils/coopLogic';
import { sounds } from '../utils/audio';

interface HatchScreenProps {
  onHatch: (profile: ChickenProfile) => void;
  initialProfile?: ChickenProfile | null;
  onBack?: () => void;
}

const FEATHER_SWATCHES: { id: FeatherColor; label: string; colorHex: string }[] = [
  { id: 'butter', label: 'Butter', colorHex: '#FFCE54' },
  { id: 'snow', label: 'Snow', colorHex: '#FFFFFF' },
  { id: 'ginger', label: 'Ginger', colorHex: '#E67E22' },
  { id: 'cocoa', label: 'Cocoa', colorHex: '#795548' },
  { id: 'slate', label: 'Slate', colorHex: '#8FA3B0' },
  { id: 'blush', label: 'Blush', colorHex: '#F8B4BD' },
];

const ACCESSORY_LIST: { id: Accessory; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'crown', label: 'Crown' },
  { id: 'shades', label: 'Shades' },
  { id: 'bow', label: 'Bow' },
  { id: 'party', label: 'Party' },
  { id: 'flower', label: 'Flower' },
];

export const HatchScreen: React.FC<HatchScreenProps> = ({ onHatch, initialProfile, onBack }) => {
  const [name, setName] = useState<string>(initialProfile?.name || generateChickenName());
  const [feathers, setFeathers] = useState<FeatherColor>(initialProfile?.feathers || 'butter');
  const [accessory, setAccessory] = useState<Accessory>(initialProfile?.accessory || 'none');

  const handleReRoll = () => {
    sounds.playCluck();
    setName(generateChickenName(name));
  };

  const handleSelectFeathers = (f: FeatherColor) => {
    sounds.playPeck();
    setFeathers(f);
  };

  const handleSelectAccessory = (a: Accessory) => {
    sounds.playPeck();
    setAccessory(a);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    sounds.playEggPop();
    setTimeout(() => {
      sounds.playBawk();
    }, 150);

    const profile: ChickenProfile = {
      id: initialProfile?.id || `chicken_${Date.now()}`,
      name: name.trim(),
      feathers,
      accessory,
      isUser: true,
      isOnline: true,
      eggs: initialProfile?.eggs || 0,
      lastActive: Date.now(),
    };

    onHatch(profile);
  };

  return (
    <div className="h-full w-full flex flex-col lg:flex-row bg-[#FDF8EB] overflow-y-auto select-none">
      {/* Left Banner: Vibrant Sunburst and Bawk Club Emblem */}
      <div className="lg:w-1/2 relative bg-[#F6A523] flex flex-col items-center justify-center p-6 md:p-12 overflow-hidden min-h-[300px] lg:h-full">
        {/* Sunburst Rays Pattern */}
        <div className="absolute inset-0 pointer-events-none opacity-40">
          <svg className="w-full h-full" viewBox="0 0 800 800" preserveAspectRatio="xMidYMid slice">
            <g transform="translate(400, 400)">
              {Array.from({ length: 18 }).map((_, i) => (
                <polygon
                  key={i}
                  points="0,0 2000,-175 2000,175"
                  fill="#FFCC4D"
                  transform={`rotate(${i * 20})`}
                />
              ))}
            </g>
          </svg>
        </div>

        {/* Center Emblem: Crimson Red Disc with Bawk Club Title */}
        <div className="relative z-10 flex flex-col items-center">
          <div className="w-56 h-56 md:w-80 md:h-80 rounded-full bg-[#DE3C4B] comic-border-thick comic-shadow-lg flex flex-col items-center justify-center p-4 text-center transform transition-transform hover:scale-102">
            <h1 className="text-4xl md:text-6xl font-chewy text-white tracking-wider drop-shadow-[0_4px_0_#2B1E16] leading-none mb-1">
              BAWK
              <br />
              CLUB
            </h1>
            <span className="text-xs md:text-sm font-fredoka font-bold text-[#FFD152] tracking-widest mt-1">
              EST. THIS MORNING
            </span>
            <div className="mt-2 bg-[#FFCE54] px-3 py-0.5 rounded-full comic-border text-[11px] font-nunito font-black text-[#2B1E16]">
              Made by Jesse Belk
            </div>
          </div>
        </div>

        {/* Peeking Chickens at Bottom (Screenshot 1 Match) */}
        <div className="absolute bottom-0 left-0 right-0 flex justify-center items-end gap-3 md:gap-6 z-10 pointer-events-none overflow-hidden">
          <div className="translate-y-4">
            <ChickenAvatar feathers="butter" accessory="none" size="lg" />
          </div>
          <div className="translate-y-4">
            <ChickenAvatar feathers="cocoa" accessory="party" size="lg" />
          </div>
          <div className="translate-y-4">
            <ChickenAvatar feathers="snow" accessory="crown" size="lg" />
          </div>
          <div className="translate-y-4">
            <ChickenAvatar feathers="ginger" accessory="shades" size="lg" />
          </div>
        </div>
      </div>

      {/* Right Pane: Hatch Identity Card */}
      <div className="lg:w-1/2 flex items-center justify-center p-4 sm:p-8 md:p-12 overflow-y-auto">
        <div className="w-full max-w-lg bg-[#FFFDF7] rounded-3xl comic-border-thick comic-shadow-lg p-6 sm:p-8 md:p-10 my-auto">
          {/* Header */}
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-3xl sm:text-4xl font-chewy text-[#2B1E16] tracking-wide mb-1">
                Join the flock!
              </h2>
              <p className="text-sm font-nunito font-semibold text-[#7A675B]">
                Hatch your chicken identity, then jump into the coop chat.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <FullscreenButton />
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="comic-btn bg-[#F4EFE6] hover:bg-[#EBE4D5] rounded-xl comic-border px-3 py-1.5 text-xs font-nunito font-black text-[#2B1E16] shrink-0 cursor-pointer"
                >
                  ← Title
                </button>
              )}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Live Chicken Identity Preview Card */}
            <div className="bg-[#FFCE54] rounded-2xl comic-border comic-shadow-sm p-4 flex items-center gap-4 transition-all">
              <div className="p-1.5 bg-[#FFF9EE] rounded-xl comic-border flex items-center justify-center">
                <ChickenAvatar feathers={feathers} accessory={accessory} size="lg" animate />
              </div>
              <div className="overflow-hidden">
                <h3 className="text-xl sm:text-2xl font-chewy text-[#2B1E16] tracking-wide truncate">
                  {name || 'Mysterious Hatchling'}
                </h3>
                <p className="text-xs sm:text-sm font-nunito font-bold text-[#6D4C41]">
                  {getFeatherDescription(feathers)}
                </p>
              </div>
            </div>

            {/* Chicken Name Input + Re-roll Button */}
            <div>
              <label
                htmlFor="chicken-name-input"
                className="block text-xs font-nunito font-black text-[#5A4537] tracking-wider uppercase mb-1.5"
              >
                YOUR CHICKEN NAME
              </label>
              <div className="flex gap-2">
                <input
                  id="chicken-name-input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={30}
                  required
                  placeholder="Enter chicken name..."
                  className="flex-1 bg-white rounded-xl comic-border px-4 py-3 text-base font-nunito font-bold text-[#2B1E16] placeholder:text-[#B39E8F] focus:outline-none focus:ring-2 focus:ring-[#FFCE54]"
                />
                <button
                  type="button"
                  onClick={handleReRoll}
                  className="comic-btn bg-[#F4EFE6] hover:bg-[#EBE4D5] rounded-xl comic-border px-4 py-3 text-sm font-nunito font-black text-[#2B1E16] flex items-center gap-1.5 shrink-0"
                  aria-label="Re-roll chicken name"
                >
                  <span aria-hidden="true">🎲</span> Re-roll
                </button>
              </div>
            </div>

            {/* Feathers Selection */}
            <div>
              <label className="block text-xs font-nunito font-black text-[#5A4537] tracking-wider uppercase mb-2">
                FEATHERS
              </label>
              <div className="flex items-center justify-between gap-2">
                {FEATHER_SWATCHES.map((swatch) => {
                  const isSelected = feathers === swatch.id;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      onClick={() => handleSelectFeathers(swatch.id)}
                      className={`relative w-10 h-10 sm:w-12 sm:h-12 rounded-full comic-border transition-transform ${
                        isSelected
                          ? 'scale-110 ring-3 ring-[#2B1E16] ring-offset-2'
                          : 'hover:scale-105 opacity-90'
                      }`}
                      style={{ backgroundColor: swatch.colorHex }}
                      aria-label={`Select ${swatch.label} feathers`}
                      title={swatch.label}
                    >
                      {isSelected && (
                        <span className="sr-only">Selected</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Accessory Selection */}
            <div>
              <label className="block text-xs font-nunito font-black text-[#5A4537] tracking-wider uppercase mb-2">
                ACCESSORY
              </label>
              <div className="grid grid-cols-6 gap-2">
                {ACCESSORY_LIST.map((acc) => {
                  const isSelected = accessory === acc.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => handleSelectAccessory(acc.id)}
                      className={`comic-btn flex flex-col items-center justify-center p-1.5 rounded-xl comic-border transition-colors ${
                        isSelected
                          ? 'bg-[#FFCE54] comic-shadow-sm font-black'
                          : 'bg-white hover:bg-[#FAF4E6]'
                      }`}
                      aria-label={`Select accessory: ${acc.label}`}
                    >
                      {acc.id === 'none' ? (
                        <span className="text-xs sm:text-sm font-chewy text-[#2B1E16] py-2">
                          None
                        </span>
                      ) : (
                        <div className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center">
                          <ChickenAvatar feathers={feathers} accessory={acc.id} size="sm" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Submit CTA Button */}
            <button
              type="submit"
              className="comic-btn w-full bg-[#DE3C4B] hover:bg-[#C92A39] text-white py-4 rounded-2xl comic-border-thick comic-shadow-lg text-lg sm:text-xl font-chewy tracking-wider text-center cursor-pointer mt-4"
            >
              Hatch & enter the coop
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
