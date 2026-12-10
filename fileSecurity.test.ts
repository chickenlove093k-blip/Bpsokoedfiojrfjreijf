import test from 'node:test';
import assert from 'node:assert/strict';
import {
  tokenizeWebsiteLinks,
  normalizeWebsiteHref,
  inspectFileSecurity,
  hasDoubleExtensionTrap,
} from './fileSecurity';

// Helper to build a valid minimal stored ZIP archive in memory for testing
function buildTestZipBase64(entries: { name: string; content: string; fakeUncompressedSize?: number }[]): string {
  const localParts: Uint8Array[] = [];
  const cdParts: Uint8Array[] = [];
  let offset = 0;
  const enc = new TextEncoder();

  for (const entry of entries) {
    const nameBytes = enc.encode(entry.name);
    const dataBytes = enc.encode(entry.content);
    const uncomp = entry.fakeUncompressedSize ?? dataBytes.length;

    const local = new Uint8Array(30 + nameBytes.length + dataBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, uncomp, true);
    lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);
    local.set(dataBytes, 30 + nameBytes.length);
    localParts.push(local);

    const cd = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, uncomp, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    cd.set(nameBytes, 46);
    cdParts.push(cd);

    offset += local.length;
  }

  const cdSize = cdParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);

  const total = new Uint8Array(offset + cdSize + 22);
  let ptr = 0;
  for (const p of localParts) {
    total.set(p, ptr);
    ptr += p.length;
  }
  for (const p of cdParts) {
    total.set(p, ptr);
    ptr += p.length;
  }
  total.set(eocd, ptr);

  return 'data:application/zip;base64,' + Buffer.from(total).toString('base64');
}

test('tokenizeWebsiteLinks detects google.com and https URLs accurately', () => {
  const tokens = tokenizeWebsiteLinks('Check out google.com and https://example.org/docs!');
  assert.deepEqual(tokens, [
    { type: 'text', value: 'Check out ' },
    { type: 'link', value: 'google.com', href: 'https://google.com' },
    { type: 'text', value: ' and ' },
    { type: 'link', value: 'https://example.org/docs', href: 'https://example.org/docs' },
    { type: 'text', value: '!' },
  ]);
  assert.equal(normalizeWebsiteHref('google.com'), 'https://google.com');
});

test('hasDoubleExtensionTrap catches disguised malware names', () => {
  assert.equal(hasDoubleExtensionTrap('cute_chick.jpg.exe'), true);
  assert.equal(hasDoubleExtensionTrap('notes.txt'), false);
});

test('inspectFileSecurity flags .exe files inside zip and zip bombs with many files', () => {
  const exeZipUrl = buildTestZipBase64([
    { name: 'readme.txt', content: 'hello' },
    { name: 'virus_installer.exe', content: 'MZfake' },
  ]);
  const exeReport = inspectFileSecurity({
    name: 'pack.zip',
    size: 400,
    type: 'application/zip',
    dataUrl: exeZipUrl,
  });
  assert.equal(exeReport.isZip, true);
  assert.equal(exeReport.threatLevel, 'danger');
  assert.equal(exeReport.zipEntries.length, 2);
  assert.equal(exeReport.zipEntries[1].isDangerous, true);

  // Zip bomb with 260 tiny entries
  const bombEntries = Array.from({ length: 260 }, (_, i) => ({
    name: `layer_${i}.txt`,
    content: 'a',
    fakeUncompressedSize: 5 * 1024 * 1024,
  }));
  const bombUrl = buildTestZipBase64(bombEntries);
  const bombReport = inspectFileSecurity({
    name: '42_bomb.zip',
    size: 12000,
    type: 'application/zip',
    dataUrl: bombUrl,
  });
  assert.equal(bombReport.threatLevel, 'danger');
  assert.ok(bombReport.reasons.some((r) => r.includes('ZIP BOMB SUSPICION')));
});
