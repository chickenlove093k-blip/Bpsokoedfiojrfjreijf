export interface TextSegment {
  type: 'text' | 'link';
  value: string;
  href?: string;
}

const URL_REGEX =
  /(https?:\/\/[^\s<>"']+|(?:[a-zA-Z0-9-]+\.)+(?:com|org|net|edu|gov|io|co|app|dev|ai|gg|tv|me|xyz|info|uk|ca|au)(?:\/[^\s<>"']*)?)/gi;

export function normalizeWebsiteHref(raw: string): string {
  const cleaned = raw.replace(/[.,!?;:)]+$/, '');
  if (/^https?:\/\//i.test(cleaned)) {
    return cleaned;
  }
  return `https://${cleaned}`;
}

export function tokenizeWebsiteLinks(content: string): TextSegment[] {
  if (!content) return [];
  const segments: TextSegment[] = [];
  let lastIndex = 0;
  const regex = new RegExp(URL_REGEX.source, 'gi');
  let match: RegExpExecArray | null;

  while ((match = regex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        value: content.slice(lastIndex, match.index),
      });
    }
    let rawUrl = match[0];
    const trailingPunctMatch = rawUrl.match(/([.,!?;:)]+)$/);
    let trailingPunct = '';
    if (trailingPunctMatch) {
      trailingPunct = trailingPunctMatch[1];
      rawUrl = rawUrl.slice(0, -trailingPunct.length);
    }

    segments.push({
      type: 'link',
      value: rawUrl,
      href: normalizeWebsiteHref(rawUrl),
    });

    if (trailingPunct) {
      segments.push({ type: 'text', value: trailingPunct });
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    segments.push({
      type: 'text',
      value: content.slice(lastIndex),
    });
  }

  return segments;
}

export interface ZipEntryInfo {
  name: string;
  compressedSize: number;
  uncompressedSize: number;
  compressionRatio: number;
  isDirectory: boolean;
  isDangerous: boolean;
  warning?: string;
}

export type ThreatLevel = 'safe' | 'caution' | 'danger';

export interface FileSecurityReport {
  threatLevel: ThreatLevel;
  verdictTitle: string;
  reasons: string[];
  isZip: boolean;
  zipEntries: ZipEntryInfo[];
  totalUncompressedSize: number;
  overallCompressionRatio: number;
  previewText?: string;
}

export const DANGEROUS_EXTENSIONS = [
  'exe',
  'bat',
  'cmd',
  'com',
  'scr',
  'msi',
  'vbs',
  'vbe',
  'js',
  'jse',
  'ps1',
  'psm1',
  'sh',
  'app',
  'dmg',
  'pkg',
  'dll',
  'sys',
  'hta',
  'jar',
  'apk',
  'iso',
  'lnk',
  'reg',
  'pif',
  'wsf',
];

export const CAUTION_EXTENSIONS = ['docm', 'xlsm', 'pptm', 'html', 'htm', 'svg', 'zip', 'rar', '7z'];

export function getFileExtension(filename: string): string {
  const base = filename.split('/').pop()?.split('\\').pop() || filename;
  const parts = base.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
}

export function hasDoubleExtensionTrap(filename: string): boolean {
  const base = (filename.split('/').pop()?.split('\\').pop() || filename).toLowerCase();
  const parts = base.split('.');
  if (parts.length < 3) return false;
  const finalExt = parts[parts.length - 1];
  const prevExt = parts[parts.length - 2];
  const baitExts = ['jpg', 'jpeg', 'png', 'gif', 'pdf', 'txt', 'doc', 'docx', 'mp3', 'mp4', 'wav'];
  return DANGEROUS_EXTENSIONS.includes(finalExt) && baitExts.includes(prevExt);
}

export function decodeDataUrlToBytes(dataUrl: string): Uint8Array | null {
  try {
    if (!dataUrl.startsWith('data:')) return null;
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) return null;
    const header = dataUrl.slice(0, commaIdx);
    const body = dataUrl.slice(commaIdx + 1);
    if (header.includes(';base64')) {
      const bin = atob(body);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      return bytes;
    }
    const decoded = decodeURIComponent(body);
    return new TextEncoder().encode(decoded);
  } catch {
    return null;
  }
}

/**
 * Pure zero-decompression ZIP Central Directory reader.
 * Reads entry metadata directly from Central Directory headers (0x02014b50) without inflating payloads,
 * keeping the browser 100% safe against zip bombs.
 */
export function parseZipCentralDirectory(bytes: Uint8Array): ZipEntryInfo[] {
  if (bytes.length < 22) return [];
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  // Locate End of Central Directory (0x06054b50) near end of file
  let eocdOffset = -1;
  const minOffset = Math.max(0, bytes.length - 65558);
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  let cdOffset = 0;
  let totalEntries = 0;
  if (eocdOffset >= 0) {
    totalEntries = view.getUint16(eocdOffset + 10, true);
    cdOffset = view.getUint32(eocdOffset + 16, true);
  } else {
    // Scan fallback for local file headers (0x04034b50) if truncated
    return scanLocalZipHeadersFallback(bytes, view);
  }

  const entries: ZipEntryInfo[] = [];
  let ptr = cdOffset;
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const maxInspect = Math.min(totalEntries || 2000, 2000);

  for (let i = 0; i < maxInspect && ptr + 46 <= bytes.length; i++) {
    const sig = view.getUint32(ptr, true);
    if (sig !== 0x02014b50) break;

    const compressedSize = view.getUint32(ptr + 20, true);
    const uncompressedSize = view.getUint32(ptr + 24, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commentLen = view.getUint16(ptr + 32, true);

    if (ptr + 46 + nameLen > bytes.length) break;
    const name = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
    entries.push(classifyZipEntry(name, compressedSize, uncompressedSize));

    ptr += 46 + nameLen + extraLen + commentLen;
  }

  return entries.length > 0 ? entries : scanLocalZipHeadersFallback(bytes, view);
}

function scanLocalZipHeadersFallback(bytes: Uint8Array, view: DataView): ZipEntryInfo[] {
  const entries: ZipEntryInfo[] = [];
  const decoder = new TextDecoder('utf-8', { fatal: false });
  let ptr = 0;
  while (ptr + 30 <= bytes.length && entries.length < 500) {
    if (view.getUint32(ptr, true) !== 0x04034b50) break;
    const compressedSize = view.getUint32(ptr + 18, true);
    const uncompressedSize = view.getUint32(ptr + 22, true);
    const nameLen = view.getUint16(ptr + 26, true);
    const extraLen = view.getUint16(ptr + 28, true);
    if (ptr + 30 + nameLen > bytes.length) break;
    const name = decoder.decode(bytes.subarray(ptr + 30, ptr + 30 + nameLen));
    entries.push(classifyZipEntry(name, compressedSize, uncompressedSize));
    const step = 30 + nameLen + extraLen + compressedSize;
    if (step <= 0) break;
    ptr += step;
  }
  return entries;
}

function classifyZipEntry(
  name: string,
  compressedSize: number,
  uncompressedSize: number
): ZipEntryInfo {
  const isDirectory = name.endsWith('/');
  const ext = getFileExtension(name);
  const ratio = compressedSize > 0 ? uncompressedSize / compressedSize : uncompressedSize > 0 ? 999 : 1;

  let warning: string | undefined;
  let isDangerous = false;

  if (hasDoubleExtensionTrap(name)) {
    isDangerous = true;
    warning = `Double-extension disguise (.${ext})!`;
  } else if (DANGEROUS_EXTENSIONS.includes(ext)) {
    isDangerous = true;
    warning = `Executable / script (.${ext})`;
  } else if (ratio >= 50 && uncompressedSize > 1024 * 1024) {
    isDangerous = true;
    warning = `Extreme compression (${Math.round(ratio)}:1) — possible zip bomb`;
  } else if (['zip', 'rar', '7z', 'cab'].includes(ext)) {
    warning = 'Nested archive (.zip inside zip)';
  }

  return {
    name,
    compressedSize,
    uncompressedSize,
    compressionRatio: ratio,
    isDirectory,
    isDangerous,
    warning,
  };
}

export function inspectFileSecurity(file: {
  name: string;
  size: number;
  type: string;
  dataUrl: string;
  securityReport?: FileSecurityReport;
}): FileSecurityReport {
  if (file.securityReport) {
    return file.securityReport;
  }
  const bytes = decodeDataUrlToBytes(file.dataUrl);
  return inspectFileBytes(file, bytes);
}

export function inspectFileBytes(
  file: {
    name: string;
    size: number;
    type: string;
  },
  bytes: Uint8Array | null
): FileSecurityReport {
  const ext = getFileExtension(file.name);
  const isZip = ext === 'zip' || file.type.includes('zip');
  const reasons: string[] = [];
  let threatLevel: ThreatLevel = 'safe';

  const upgradeThreat = (curr: ThreatLevel, level: ThreatLevel): ThreatLevel => {
    if (level === 'danger' || curr === 'danger') return 'danger';
    if (level === 'caution' || curr === 'caution') return 'caution';
    return 'safe';
  };

  if (hasDoubleExtensionTrap(file.name)) {
    threatLevel = upgradeThreat(threatLevel, 'danger');
    reasons.push(`Disguised double file extension detected ("${file.name}") — common malware trick!`);
  } else if (DANGEROUS_EXTENSIONS.includes(ext)) {
    threatLevel = upgradeThreat(threatLevel, 'danger');
    reasons.push(`Contains executable/script file (.${ext}) that can run code on your computer.`);
  } else if (CAUTION_EXTENSIONS.includes(ext) && !isZip) {
    threatLevel = upgradeThreat(threatLevel, 'caution');
    reasons.push(`File type (.${ext}) can contain embedded scripts or macros.`);
  }

  let zipEntries: ZipEntryInfo[] = [];
  let totalUncompressedSize = file.size;
  let overallCompressionRatio = 1;

  if (isZip && bytes) {
    zipEntries = parseZipCentralDirectory(bytes);
    if (zipEntries.length === 0) {
      threatLevel = upgradeThreat(threatLevel, 'caution');
      reasons.push('Could not read ZIP directory index — verify source before extracting.');
    } else {
      totalUncompressedSize = zipEntries.reduce((sum, e) => sum + e.uncompressedSize, 0);
      const totalCompressed = Math.max(1, file.size);
      overallCompressionRatio = totalUncompressedSize / totalCompressed;

      const dangerousEntries = zipEntries.filter((e) => e.isDangerous);
      const nestedArchives = zipEntries.filter((e) =>
        ['zip', 'rar', '7z'].includes(getFileExtension(e.name))
      );

      if (dangerousEntries.length > 0) {
        threatLevel = upgradeThreat(threatLevel, 'danger');
        reasons.push(
          `ZIP contains ${dangerousEntries.length} risky executable/script file(s): ${dangerousEntries
            .slice(0, 3)
            .map((e) => e.name)
            .join(', ')}${dangerousEntries.length > 3 ? '...' : ''}`
        );
      }

      if (zipEntries.length >= 250 || overallCompressionRatio >= 50 || totalUncompressedSize > 200 * 1024 * 1024) {
        threatLevel = upgradeThreat(threatLevel, 'danger');
        reasons.push(
          `ZIP BOMB SUSPICION: ${zipEntries.length} files expanding to ${Math.round(
            totalUncompressedSize / (1024 * 1024)
          )} MB (${Math.round(overallCompressionRatio)}:1 ratio)!`
        );
      } else if (zipEntries.length >= 50) {
        threatLevel = upgradeThreat(threatLevel, 'caution');
        reasons.push(`High file count inside archive (${zipEntries.length} files). Inspect before extracting.`);
      }

      if (nestedArchives.length > 0) {
        threatLevel = upgradeThreat(threatLevel, 'caution');
        reasons.push(
          `Contains ${nestedArchives.length} nested archive(s) inside — common multi-layer zip-bomb pattern.`
        );
      }
    }
  }

  // Inspect small text/script contents for suspicious payloads
  let previewText: string | undefined;
  if (
    bytes &&
    !isZip &&
    (file.type.startsWith('text/') ||
      ['txt', 'md', 'json', 'csv', 'html', 'htm', 'js', 'bat', 'ps1', 'vbs', 'svg'].includes(ext))
  ) {
    const sample = new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(0, 4096));
    previewText = sample;
    if (/(<script|powershell\s+-e|cmd\.exe|wscript\.shell|eval\(|activexobject)/i.test(sample)) {
      threatLevel = upgradeThreat(threatLevel, 'danger');
      reasons.push('Suspicious executable script commands detected inside file contents!');
    }
  }

  const verdictTitle =
    threatLevel === 'danger'
      ? 'HIGH VIRUS / ZIP-BOMB SUSPICION!'
      : threatLevel === 'caution'
      ? 'Caution: Inspect Before Opening'
      : 'Safe File Verified';

  if (reasons.length === 0) {
    reasons.push('No executable binaries, suspicious scripts, or zip-bomb patterns detected.');
  }

  return {
    threatLevel,
    verdictTitle,
    reasons,
    isZip,
    zipEntries,
    totalUncompressedSize,
    overallCompressionRatio,
    previewText,
  };
}
