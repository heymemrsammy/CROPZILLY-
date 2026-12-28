import jsPDF from 'jspdf';

export interface ZipEntryInput {
  filename: string;
  data: Uint8Array;
}

export interface SaudiChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

export const SAUDI_CHECKLIST_STORAGE_KEY = 'stampsizephoto_saudi_checklist_v1';

export const DEFAULT_SAUDI_CHECKLIST: SaudiChecklistItem[] = [
  { id: 'passport-valid', text: 'Passport bio-page scan (minimum 6 months validity recommended)', checked: false },
  { id: 'portrait-photo', text: 'Personal portrait sized for portal (eVisa, Nusuk, Iqama, or Study)', checked: false },
  { id: 'vaccine-cert', text: 'Vaccination / medical record if requested by your category', checked: false },
  { id: 'sponsor-uni', text: 'Invitation letter, visa block, or university admission PDF', checked: false },
  { id: 'flight-hotel', text: 'Travel itinerary & accommodation booking summary', checked: false }
];

const DEFAULT_SAUDI_CHECKLIST_AR: SaudiChecklistItem[] = [
  { id: 'passport-valid', text: 'صورة صفحة الجواز الرئيسية (صلاحية لا تقل عن 6 أشهر غالباً)', checked: false },
  { id: 'portrait-photo', text: 'صورة شخصية بالمقاس المطلوب (تأشيرة إلكترونية أو نسك أو إقامة أو دراسة)', checked: false },
  { id: 'vaccine-cert', text: 'شهادة التطعيمات أو السجل الصحي إذا طُلبت لفئتك', checked: false },
  { id: 'sponsor-uni', text: 'خطاب الدعوة أو القبول الجامعي بصيغة PDF', checked: false },
  { id: 'flight-hotel', text: 'ملخص تذكرة السفر وحجز الإقامة', checked: false }
];

export function getDefaultSaudiChecklist(lang: 'en' | 'ar'): SaudiChecklistItem[] {
  const src = lang === 'ar' ? DEFAULT_SAUDI_CHECKLIST_AR : DEFAULT_SAUDI_CHECKLIST;
  return src.map((item) => ({ ...item }));
}

export function loadSaudiChecklist(): SaudiChecklistItem[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SAUDI_CHECKLIST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed
      .filter((x) => x && typeof x.id === 'string' && typeof x.text === 'string')
      .map((x) => ({ id: x.id, text: x.text, checked: Boolean(x.checked) }));
  } catch {
    return null;
  }
}

export function saveSaudiChecklist(items: SaudiChecklistItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAUDI_CHECKLIST_STORAGE_KEY, JSON.stringify(items));
  } catch {
    /* ignore storage quota failures */
  }
}

export function sanitizeArchiveFilename(rawName: string, fallback: string = 'pilgrim'): string {
  const cleaned = rawName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

export function dataUrlToBytes(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binStr = atob(base64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return bytes;
}

// Pure CRC32 for zero-dependency on-device ZIP archive generation (STORE method)
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function createZipArchive(entries: ZipEntryInput[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.filename);
    const data = entry.data;
    const checksum = crc32(data);

    // Local file header (30 bytes + filename length)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // Version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // Compression method 0 (STORE)
    lv.setUint16(10, 0, true); // Mod time
    lv.setUint16(12, 0x5421, true); // Mod date
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, data.length, true); // Compressed size
    lv.setUint32(22, data.length, true); // Uncompressed size
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true); // Extra field len
    localHeader.set(nameBytes, 30);

    // Central directory header (46 bytes + filename length)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    localParts.push(localHeader, data);
    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + centralSize + eocd.length;
  const output = new Uint8Array(totalLen);
  let cursor = 0;
  for (const part of localParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  output.set(eocd, cursor);
  return output;
}

export async function resizeScanOnDevice(
  imgEl: HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
  targetMaxKb: number
): Promise<{
  dataUrl: string;
  sizeBytes: number;
  width: number;
  height: number;
}> {
  const safeW = Math.max(100, Math.min(4000, Math.round(targetWidth)));
  const safeH = Math.max(100, Math.min(4000, Math.round(targetHeight)));
  const canvas = document.createElement('canvas');
  canvas.width = safeW;
  canvas.height = safeH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, safeW, safeH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(imgEl, 0, 0, safeW, safeH);

  const maxBytes = Math.max(10, targetMaxKb) * 1024;
  let quality = 0.92;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  let sizeBytes = dataUrlToBytes(dataUrl).length;

  while (sizeBytes > maxBytes && quality > 0.35) {
    quality = Math.max(0.35, Number((quality - 0.08).toFixed(2)));
    dataUrl = canvas.toDataURL('image/jpeg', quality);
    sizeBytes = dataUrlToBytes(dataUrl).length;
  }

  return { dataUrl, sizeBytes, width: safeW, height: safeH };
}

export interface BundleDocumentItem {
  id: string;
  label: string;
  width: number;
  height: number;
  dataUrl: string;
}

export function buildCombinedDocumentsPdf(
  items: BundleDocumentItem[],
  filename: string = 'saudi-application-bundle.pdf'
): void {
  if (items.length === 0) return;
  const first = items[0];
  const pdf = new jsPDF({
    orientation: first.width > first.height ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  items.forEach((doc, idx) => {
    const orient = doc.width > doc.height ? 'landscape' : 'portrait';
    if (idx > 0) {
      pdf.addPage('a4', orient);
    }
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 12;
    const availW = pageW - margin * 2;
    const availH = pageH - margin * 2 - 10;

    const scale = Math.min(availW / Math.max(1, doc.width), availH / Math.max(1, doc.height));
    const drawW = doc.width * scale;
    const drawH = doc.height * scale;
    const drawX = (pageW - drawW) / 2;
    const drawY = margin + 8 + (availH - drawH) / 2;

    pdf.setFontSize(10);
    pdf.setTextColor(60, 75, 95);
    pdf.text(doc.label, margin, margin + 2);
    pdf.addImage(doc.dataUrl, 'JPEG', drawX, drawY, drawW, drawH);
  });

  pdf.save(filename);
}
