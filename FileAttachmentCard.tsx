import React, { useMemo, useState } from 'react';
import { UploadedFile } from '../types';
import { formatFileSize, getFileCategory } from '../utils/coopLogic';
import { inspectFileSecurity } from '../utils/fileSecurity';
import {
  FileText,
  Music,
  Image as ImageIcon,
  Download,
  Play,
  Pause,
  ExternalLink,
  ShieldAlert,
  AlertTriangle,
  FileArchive,
  Eye,
} from 'lucide-react';
import { sounds } from '../utils/audio';

interface FileAttachmentCardProps {
  file: UploadedFile;
  onInspectFile?: (file: UploadedFile) => void;
  onPreviewImage?: (url: string, name: string) => void;
}

export const FileAttachmentCard: React.FC<FileAttachmentCardProps> = ({
  file,
  onInspectFile,
  onPreviewImage,
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);

  const category = getFileCategory(file.type, file.name);
  const security = useMemo(() => inspectFileSecurity(file), [file]);

  const handleOpenInspector = (e: React.MouseEvent) => {
    e.stopPropagation();
    sounds.playPeck();
    if (onInspectFile) {
      onInspectFile(file);
    } else if (category === 'image' && onPreviewImage) {
      onPreviewImage(file.dataUrl, file.name);
    }
  };

  const handleToggleAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    sounds.playCluck();

    if (!audioElement) {
      const audio = new Audio(file.dataUrl);
      audio.onended = () => setIsPlaying(false);
      audio.onpause = () => setIsPlaying(false);
      audio.play().catch((err) => console.warn('Audio play error:', err));
      setAudioElement(audio);
      setIsPlaying(true);
    } else {
      if (isPlaying) {
        audioElement.pause();
        setIsPlaying(false);
      } else {
        audioElement.play().catch((err) => console.warn('Audio play error:', err));
        setIsPlaying(true);
      }
    }
  };

  return (
    <div
      onClick={handleOpenInspector}
      className={`comic-btn rounded-2xl comic-border comic-shadow-sm p-3 max-w-xs sm:max-w-sm cursor-pointer transition-all flex flex-col gap-2 group ${
        security.threatLevel === 'danger'
          ? 'bg-[#FDEDEC] hover:bg-[#FADBD8]'
          : security.threatLevel === 'caution'
          ? 'bg-[#FEF9E7] hover:bg-[#FCF3CF]'
          : 'bg-white hover:bg-[#FFFDF9]'
      }`}
      role="button"
      tabIndex={0}
      aria-label={`Inspect and download file: ${file.name}, size ${formatFileSize(file.size)}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          onInspectFile?.(file);
        }
      }}
    >
      {/* Inline Virus / Zip-Bomb Suspicion Banner on the Card */}
      {security.threatLevel !== 'safe' && (
        <div
          className={`px-2.5 py-1 rounded-xl border-2 border-[#2B1E16] text-[10px] font-nunito font-black flex items-center gap-1.5 ${
            security.threatLevel === 'danger'
              ? 'bg-[#DE3C4B] text-white'
              : 'bg-[#FFCE54] text-[#2B1E16]'
          }`}
        >
          {security.threatLevel === 'danger' ? (
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          )}
          <span className="truncate">{security.verdictTitle}</span>
        </div>
      )}

      {/* If Image: Render Thumbnail */}
      {category === 'image' && file.dataUrl && (
        <div className="relative w-full h-36 sm:h-44 rounded-xl overflow-hidden bg-[#FAF3E0] comic-border mb-1">
          <img
            src={file.dataUrl}
            alt={file.name}
            className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-200"
            referrerPolicy="no-referrer"
          />
          <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
            <ExternalLink className="w-3 h-3" /> Tap to inspect & download
          </div>
        </div>
      )}

      {/* Main File Header Row */}
      <div className="flex items-center gap-2.5">
        <div className="w-10 h-10 rounded-xl bg-[#FFF3D6] comic-border flex items-center justify-center shrink-0 text-[#2B1E16]">
          {category === 'audio' ? (
            <Music className="w-5 h-5 text-[#E65100]" />
          ) : category === 'image' ? (
            <ImageIcon className="w-5 h-5 text-[#2E7D32]" />
          ) : security.isZip ? (
            <FileArchive className="w-5 h-5 text-[#8E44AD]" />
          ) : (
            <FileText className="w-5 h-5 text-[#1565C0]" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="font-nunito font-extrabold text-sm sm:text-base text-[#2B1E16] truncate group-hover:text-[#DE3C4B] transition-colors">
            {file.name}
          </div>
          <div className="text-[11px] font-nunito font-bold text-[#8D7B68] flex items-center gap-1.5">
            <span>{formatFileSize(file.size)}</span>
            <span>·</span>
            <span className="capitalize">
              {security.isZip ? `ZIP (${security.zipEntries.length} files)` : category}
            </span>
          </div>
        </div>

        {/* Action buttons: ALWAYS open Inspect & Download pop-up modal */}
        <div className="flex items-center gap-1.5 shrink-0">
          {category === 'audio' && (
            <button
              type="button"
              onClick={handleToggleAudio}
              className="w-8 h-8 rounded-full bg-[#FFCE54] hover:bg-[#FFC024] comic-border flex items-center justify-center text-[#2B1E16] hover:scale-105 shrink-0 cursor-pointer"
              aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenInspector}
            className="w-8 h-8 rounded-full bg-[#F4EFE6] hover:bg-[#FFCE54] comic-border flex items-center justify-center text-[#2B1E16] hover:scale-105 shrink-0 cursor-pointer transition-colors"
            aria-label={`Inspect and download ${file.name}`}
            title="Inspect contents & download"
          >
            {security.isZip ? <Eye className="w-4 h-4" /> : <Download className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};
