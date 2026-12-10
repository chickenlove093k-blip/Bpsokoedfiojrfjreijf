import React, { useEffect } from 'react';
import { ChickenProfile } from '../types';
import { ChickenAvatar } from './ChickenAvatar';
import { FullscreenButton } from './FullscreenButton';
import { getFeatherDescription } from '../utils/coopLogic';
import { sounds } from '../utils/audio';
import {
  MessageSquare,
  Gamepad2,
  Palette,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface TitleScreenProps {
  user: ChickenProfile;
  onEnterCoop: () => void;
  onChangeAvatar: () => void;
  onOpenMinigames: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  user,
  onEnterCoop,
  onChangeAvatar,
  onOpenMinigames,
}) => {
  const [isMuted, setIsMuted] = React.useState<boolean>(sounds.getMuted());

  useEffect(() => {
    document.body.dataset.state = 'title';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const activeTag = document.activeElement?.tagName.toLowerCase();
        if (activeTag !== 'button' && activeTag !== 'input') {
          e.preventDefault();
          sounds.playBawk();
          onEnterCoop();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onEnterCoop]);

  const handleToggleMute = () => {
    const next = sounds.toggleMute();
    setIsMuted(next);
  };

  return (
    <div className="h-full w-full flex flex-col lg:flex-row bg-[#FDF8EB] overflow-y-auto select-none">
      {/* LEFT BANNER: Exact Match to Original Bawk Club Sunburst + Crimson Circle + Peeking Chickens */}
      <div className="lg:w-1/2 relative bg-[#F59F22] flex flex-col items-center justify-center p-6 md:p-12 overflow-hidden min-h-[300px] lg:h-full">
        {/* Sunburst Rays Pattern */}
        <div className="absolute inset-0 pointer-events-none opacity-45">
          <svg className="w-full h-full" viewBox="0 0 800 800" preserveAspectRatio="xMidYMid slice">
            <g transform="translate(400, 400)">
              {Array.from({ length: 16 }).map((_, i) => (
                <polygon
                  key={i}
                  points="0,0 2000,-160 2000,160"
                  fill="#FFBE3B"
                  transform={`rotate(${i * 22.5})`}
                />
              ))}
            </g>
          </svg>
        </div>

        {/* Center Emblem: Golden Halo Ring + Crimson Red Disc */}
        <div className="relative z-10 flex items-center justify-center">
          <div className="w-64 h-64 sm:w-80 sm:h-80 md:w-[420px] md:h-[420px] rounded-full bg-[#FFBE3B] flex items-center justify-center p-6 sm:p-8">
            <div className="w-full h-full rounded-full bg-[#DE3C4B] flex flex-col items-center justify-center p-4 text-center">
              <h1 className="text-5xl sm:text-6xl md:text-7xl font-chewy text-white tracking-wider drop-shadow-[0_4px_0_rgba(43,30,22,0.22)] leading-[0.95] mb-1">
                BAWK
                <br />
                CLUB
              </h1>
              <span className="text-xs sm:text-sm md:text-base font-fredoka font-bold text-[#FFD152] tracking-[0.18em] mt-2 uppercase">
                EST. THIS MORNING
              </span>
            </div>
          </div>
        </div>

        {/* Peeking Chickens at Bottom Edge (Original Screenshot 1 Layout) */}
        <div className="absolute bottom-0 left-0 right-0 flex justify-center items-end gap-4 md:gap-8 z-10 pointer-events-none overflow-hidden">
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
            <ChickenAvatar feathers="ginger" accessory="none" size="lg" />
          </div>
        </div>
      </div>

      {/* RIGHT PANE: Clean Cream Background with Original White Comic Card */}
      <div className="lg:w-1/2 relative flex flex-col items-center justify-center p-4 sm:p-8 md:p-12 overflow-y-auto">
        {/* Top Utility Row */}
        <div className="w-full max-w-lg flex items-center justify-between mb-4">
          <span className="text-xs sm:text-sm font-nunito font-black text-[#7A675B]">
            Made by <strong className="text-[#DE3C4B]">Jesse Belk</strong>
          </span>

          <div className="flex items-center gap-2">
            <FullscreenButton showLabel />
            <button
              type="button"
              onClick={handleToggleMute}
              className="comic-btn w-9 h-9 rounded-xl bg-[#FFFDF7] comic-border comic-shadow-sm flex items-center justify-center text-[#2B1E16] cursor-pointer"
              aria-label={isMuted ? 'Unmute sounds' : 'Mute sounds'}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-[#DE3C4B]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#2ECC71]" />
              )}
            </button>
          </div>
        </div>

        {/* Main Card */}
        <div className="w-full max-w-lg bg-[#FFFDF7] rounded-3xl comic-border-thick comic-shadow-lg p-6 sm:p-8 md:p-10">
          <div className="mb-5">
            <h2 className="text-3xl sm:text-4xl font-chewy text-[#2B1E16] tracking-wide mb-1">
              Join the flock!
            </h2>
            <p className="text-sm font-nunito font-semibold text-[#7A675B]">
              Jump into the online coop chat, play up to 24-player minigames, or customize your chicken.
            </p>
          </div>

          {/* Current Chicken Identity Preview Card (Matches Original Butter Banner) */}
          <div className="bg-[#FFCE54] rounded-2xl comic-border comic-shadow-sm p-4 flex items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="p-1.5 bg-[#FFF9EE] rounded-xl comic-border flex items-center justify-center shrink-0">
                <ChickenAvatar feathers={user.feathers} accessory={user.accessory} size="lg" animate />
              </div>
              <div className="overflow-hidden">
                <h3 className="text-xl sm:text-2xl font-chewy text-[#2B1E16] tracking-wide truncate">
                  {user.name}
                </h3>
                <p className="text-xs sm:text-sm font-nunito font-bold text-[#6D4C41] truncate">
                  {getFeatherDescription(user.feathers)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                sounds.playPop();
                onChangeAvatar();
              }}
              className="comic-btn bg-[#FFFDF7] hover:bg-[#FAF4E6] rounded-xl comic-border px-3 py-2 text-xs font-nunito font-black text-[#2B1E16] flex items-center gap-1 shrink-0 cursor-pointer"
              aria-label="Edit chicken avatar"
            >
              <Palette className="w-3.5 h-3.5 text-[#DE3C4B]" />
              <span>Edit</span>
            </button>
          </div>

          {/* Primary CTA: Enter the Coop */}
          <div className="space-y-3">
            <button
              type="button"
              data-start="true"
              onClick={() => {
                sounds.playBawk();
                onEnterCoop();
              }}
              className="comic-btn w-full bg-[#DE3C4B] hover:bg-[#C92A39] text-white py-4 rounded-2xl comic-border-thick comic-shadow-lg text-xl font-chewy tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              <MessageSquare className="w-5 h-5" />
              <span>Join Coop Chat</span>
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  sounds.playPop();
                  onChangeAvatar();
                }}
                className="comic-btn bg-white hover:bg-[#FAF4E6] text-[#2B1E16] py-3 px-4 rounded-2xl comic-border comic-shadow-sm font-nunito font-black text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Palette className="w-4 h-4 text-[#DE3C4B]" />
                <span>Change Avatar</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sounds.playEggPop();
                  onOpenMinigames();
                }}
                className="comic-btn bg-[#FFCE54] hover:bg-[#FFC024] text-[#2B1E16] py-3 px-4 rounded-2xl comic-border comic-shadow-sm font-nunito font-black text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Gamepad2 className="w-4 h-4 text-[#DE3C4B]" />
                <span>100+ Minigames</span>
              </button>
            </div>
          </div>

          {/* Clean Attribution Footer */}
          <div className="mt-6 pt-3.5 border-t border-[#2B1E16]/10 flex items-center justify-between text-xs font-nunito font-extrabold text-[#8D7B68]">
            <span>Online 2–24P Games · Voice · File Share</span>
            <span className="text-[#DE3C4B] font-black">Made by Jesse Belk</span>
          </div>
        </div>
      </div>
    </div>
  );
};
