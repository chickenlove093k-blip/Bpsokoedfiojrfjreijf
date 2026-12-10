/**
 * Safe cross-browser file download utility
 * Converts data URLs, blob URLs, and remote URLs to Blob and triggers same-origin download.
 */
export async function downloadFile(url: string, filename: string): Promise<boolean> {
  try {
    let blob: Blob;

    if (url.startsWith('data:')) {
      // Data URL to Blob
      const parts = url.split(',');
      const mime = parts[0].match(/:(.*?);/)?.[1] || 'application/octet-stream';
      const binaryStr = atob(parts[1]);
      const len = binaryStr.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }
      blob = new Blob([bytes], { type: mime });
    } else if (url.startsWith('blob:')) {
      // Blob URL: fetch local blob
      const res = await fetch(url);
      blob = await res.blob();
    } else {
      // Remote URL: fetch as blob to avoid cross-origin download blockage
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
      blob = await res.blob();
    }

    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.style.display = 'none';
    link.href = blobUrl;
    link.download = filename || 'download';
    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    }, 1500);

    return true;
  } catch (error) {
    console.warn('Blob download fallback triggered:', error);
    // Direct anchor fallback
    try {
      const link = document.createElement('a');
      link.style.display = 'none';
      link.href = url;
      link.download = filename || 'download';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      setTimeout(() => document.body.removeChild(link), 1000);
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Creates a cheerful 8-bit chicken melody as a valid WAV Data URL for seeded Music.mp3
 */
export function generateMelodyWavDataUrl(): string {
  const sampleRate = 11025;
  const duration = 2.0;
  const totalSamples = Math.floor(sampleRate * duration);
  const bufferLength = 44 + totalSamples * 2;
  const arrayBuffer = new ArrayBuffer(bufferLength);
  const view = new DataView(arrayBuffer);

  // RIFF header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + totalSamples * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // SubChunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 = PCM)
  view.setUint16(22, 1, true); // NumChannels (1 = mono)
  view.setUint32(24, sampleRate, true); // SampleRate
  view.setUint32(28, sampleRate * 2, true); // ByteRate (SampleRate * NumChannels * BitsPerSample/8)
  view.setUint16(32, 2, true); // BlockAlign (NumChannels * BitsPerSample/8)
  view.setUint16(34, 16, true); // BitsPerSample (16 bits)
  writeString(view, 36, 'data');
  view.setUint32(40, totalSamples * 2, true); // SubChunk2Size

  // Notes: C5 (523Hz), E5 (659Hz), G5 (784Hz), C6 (1046Hz)
  const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
  const noteDuration = duration / notes.length;

  let offset = 44;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const noteIdx = Math.min(notes.length - 1, Math.floor(t / noteDuration));
    const freq = notes[noteIdx];
    const noteT = t % noteDuration;

    // Triangle/sine blend with decay
    const decay = Math.max(0, 1 - (noteT / noteDuration) * 0.9);
    const sample = Math.sin(2 * Math.PI * freq * t) * 0.4 * decay;

    const intSample = Math.max(-32768, Math.min(32767, Math.floor(sample * 32767)));
    view.setInt16(offset, intSample, true);
    offset += 2;
  }

  let binary = '';
  const bytes = new Uint8Array(arrayBuffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }

  return 'data:audio/wav;base64,' + btoa(binary);
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}
