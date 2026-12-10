import React, { useMemo, useState } from 'react';
import { UploadedFile } from '../types';
import { formatFileSize, getFileCategory } from '../utils/coopLogic';
import { inspectFileSecurity } from '../utils/fileSecurity';
import { downloadFile } from '../utils/fileDownloader';
import { sounds } from '../utils/audio';
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Download,
  X,
  FileArchive,
  Check,
  FileWarning,
  Eye,
} from 'lucide-react';

interface FileInspectModalProps {
  file: UploadedFile;
  onClose: () => void;
}

export const FileInspectModal: React.FC<FileInspectModalProps> = ({ file, onClose }) => {
  const [downloaded, setDownloaded] = useState(false);
  const category = getFileCategory(file.type, file.name);
  const report = useMemo(() => inspectFileSecurity(file), [file]);

  const handleConfirmDownload = async () => {
    sounds.playEggPop();
    const ok = await downloadFile(file.dataUrl, file.name);
    if (ok) {
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 2500);
    }
  };

  const bannerTheme =
    report.threatLevel === 'danger'
      ? {
          bg: 'bg-[#DE3C4B] text-white',
          icon: <ShieldAlert className="w-6 h-6 shrink-0 animate-bounce" />,
        }
      : report.threatLevel === 'caution'
      ? {
          bg: 'bg-[#FFCE54] text-[#2B1E16]',
          icon: <AlertTriangle className="w-6 h-6 shrink-0" />,
        }
      : {
          bg: 'bg-[#2ECC71] text-white',
          icon: <ShieldCheck className="w-6 h-6 shrink-0" />,
        };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Inspect file ${file.name}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FFFDF7] rounded-3xl comic-border-thick comic-shadow-lg max-w-xl w-full flex flex-col max-h-[90vh] overflow-hidden text-[#2B1E16]"
      >
        {/* Top Modal Header */}
        <div className="px-5 py-3.5 bg-[#FFF3D6] border-b-[2.5px] border-[#2B1E16] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Eye className="w-5 h-5 text-[#DE3C4B] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-chewy text-xl leading-tight truncate">{file.name}</h3>
              <p className="text-[11px] font-nunito font-bold text-[#7A675B]">
                {formatFileSize(file.size)} · {category.toUpperCase()} · Pre-Download Security Check
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-black/10 cursor-pointer"
            aria-label="Close file inspector"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Security Verdict Banner */}
        <div className={`px-5 py-3 border-b-[2.5px] border-[#2B1E16] flex items-start gap-3 ${bannerTheme.bg}`}>
          {bannerTheme.icon}
          <div className="min-w-0">
            <div className="font-chewy text-lg leading-tight">{report.verdictTitle}</div>
            <ul className="mt-1 space-y-0.5 text-xs font-nunito font-black list-disc list-inside">
              {report.reasons.map((reason, idx) => (
                <li key={idx}>{reason}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Modal Body: Image preview, Text preview, or ZIP Contents Inspector */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {category === 'image' && file.dataUrl && (
            <div className="flex justify-center bg-[#FAF3E0] p-2 rounded-2xl comic-border">
              <img
                src={file.dataUrl}
                alt={file.name}
                className="max-h-64 object-contain rounded-xl"
                referrerPolicy="no-referrer"
              />
            </div>
          )}

          {report.isZip && (
            <div className="bg-white rounded-2xl comic-border p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2B1E16]/15 pb-2">
                <div className="flex items-center gap-2 font-chewy text-base">
                  <FileArchive className="w-4 h-4 text-[#DE3C4B]" />
                  <span>ZIP Archive Contents ({report.zipEntries.length} files)</span>
                </div>
                <span className="text-[11px] font-nunito font-black bg-[#FFF3D6] px-2.5 py-0.5 rounded-full comic-border">
                  Uncompressed: {formatFileSize(report.totalUncompressedSize)} ({Math.round(report.overallCompressionRatio)}:1)
                </span>
              </div>

              {report.zipEntries.length === 0 ? (
                <p className="text-xs font-nunito font-bold text-[#7A675B]">
                  No readable file table inside this archive.
                </p>
              ) : (
                <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                  {report.zipEntries.map((entry, idx) => (
                    <div
                      key={`${entry.name}_${idx}`}
                      className={`px-3 py-2 rounded-xl border-2 flex items-center justify-between gap-2 text-xs ${
                        entry.isDangerous
                          ? 'bg-[#FDEDEC] border-[#DE3C4B] text-[#922B21]'
                          : entry.warning
                          ? 'bg-[#FEF9E7] border-[#F39C12] text-[#7D6608]'
                          : 'bg-[#FFFDF7] border-[#2B1E16]/20 text-[#2B1E16]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {entry.isDangerous && <FileWarning className="w-4 h-4 text-[#DE3C4B] shrink-0" />}
                        <span className="font-nunito font-extrabold truncate">{entry.name}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 text-[11px] font-nunito font-bold">
                        {entry.warning && (
                          <span className="px-1.5 py-0.5 rounded bg-[#DE3C4B] text-white font-black text-[10px]">
                            {entry.warning}
                          </span>
                        )}
                        <span>{formatFileSize(entry.uncompressedSize)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {report.previewText && (
            <div className="bg-[#FAF4E6] rounded-2xl comic-border p-3">
              <div className="text-[11px] font-nunito font-black uppercase text-[#7A675B] mb-1">
                Safe Text / Code Preview (First 4 KB)
              </div>
              <pre className="text-xs font-mono whitespace-pre-wrap break-all max-h-40 overflow-y-auto text-[#2B1E16]">
                {report.previewText}
              </pre>
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="px-5 py-3.5 bg-[#FFFDF7] border-t-[2.5px] border-[#2B1E16] flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="comic-btn px-4 py-2 rounded-xl bg-white hover:bg-[#FFF3D6] comic-border font-nunito font-black text-xs cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmDownload}
            className={`comic-btn flex items-center gap-2 px-5 py-2 rounded-xl comic-border comic-shadow-sm font-chewy text-base cursor-pointer ${
              downloaded
                ? 'bg-[#2ECC71] text-white'
                : report.threatLevel === 'danger'
                ? 'bg-[#DE3C4B] hover:bg-[#C92A39] text-white'
                : 'bg-[#FFCE54] hover:bg-[#FFC024] text-[#2B1E16]'
            }`}
          >
            {downloaded ? (
              <>
                <Check className="w-4 h-4" /> Downloaded!
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />{' '}
                {report.threatLevel === 'danger' ? 'Download Anyway (Risky)' : 'Download File'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
