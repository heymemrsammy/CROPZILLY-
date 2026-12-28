import jsPDF from 'jspdf';

export interface BundleDocumentItem {
  id: string;
  label: string;
  typeTag: 'Passport Scan' | 'CNIC Front' | 'CNIC Back' | 'Portrait Photo' | 'Certificate / Record';
  dataUrl: string;
  width: number;
  height: number;
}

export function cleanSignatureImage(
  sourceCanvas: HTMLCanvasElement | HTMLImageElement,
  threshold: number = 180
): HTMLCanvasElement {
  const w = sourceCanvas instanceof HTMLImageElement ? sourceCanvas.naturalWidth || sourceCanvas.width : sourceCanvas.width;
  const h = sourceCanvas instanceof HTMLImageElement ? sourceCanvas.naturalHeight || sourceCanvas.height : sourceCanvas.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(sourceCanvas, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    if (luma > threshold) {
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
    } else {
      // Darken ink slightly for contrast
      const ink = Math.floor(luma * 0.7);
      data[i] = ink;
      data[i + 1] = ink;
      data[i + 2] = ink;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

export function generateCnicA4Canvas(
  frontCanvas: HTMLCanvasElement | HTMLImageElement | null,
  backCanvas: HTMLCanvasElement | HTMLImageElement | null
): HTMLCanvasElement {
  // A4 at 300 DPI = 2480 x 3508 px
  const a4W = 2480;
  const a4H = 3508;
  const canvas = document.createElement('canvas');
  canvas.width = a4W;
  canvas.height = a4H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, a4W, a4H);

  // Title header
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 56px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CNIC Front & Back Verification Sheet (Pakistan)', a4W / 2, 220);

  ctx.fillStyle = '#475569';
  ctx.font = '500 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('Generated locally on-device • 300 DPI A4 print standard', a4W / 2, 280);

  const boxW = 1900;
  const boxH = 1200;
  const startX = (a4W - boxW) / 2;

  // Front card box
  ctx.save();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(startX, 380, boxW, boxH);
  ctx.strokeRect(startX, 380, boxW, boxH);

  ctx.fillStyle = '#1E293B';
  ctx.font = '700 36px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CNIC Front Side', startX + 50, 440);

  if (frontCanvas) {
    const sw = frontCanvas instanceof HTMLImageElement ? frontCanvas.naturalWidth || frontCanvas.width : frontCanvas.width;
    const sh = frontCanvas instanceof HTMLImageElement ? frontCanvas.naturalHeight || frontCanvas.height : frontCanvas.height;
    const fitW = boxW - 100;
    const fitH = boxH - 120;
    const scale = Math.min(fitW / sw, fitH / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    const dx = startX + (boxW - dw) / 2;
    const dy = 380 + 80 + (fitH - dh) / 2;
    ctx.drawImage(frontCanvas, 0, 0, sw, sh, dx, dy, dw, dh);
  } else {
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 32px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No front image provided (placeholder)', a4W / 2, 380 + boxH / 2);
  }
  ctx.restore();

  // Back card box
  const backY = 1700;
  ctx.save();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(startX, backY, boxW, boxH);
  ctx.strokeRect(startX, backY, boxW, boxH);

  ctx.fillStyle = '#1E293B';
  ctx.font = '700 36px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CNIC Back Side', startX + 50, backY + 60);

  if (backCanvas) {
    const sw = backCanvas instanceof HTMLImageElement ? backCanvas.naturalWidth || backCanvas.width : backCanvas.width;
    const sh = backCanvas instanceof HTMLImageElement ? backCanvas.naturalHeight || backCanvas.height : backCanvas.height;
    const fitW = boxW - 100;
    const fitH = boxH - 120;
    const scale = Math.min(fitW / sw, fitH / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    const dx = startX + (boxW - dw) / 2;
    const dy = backY + 80 + (fitH - dh) / 2;
    ctx.drawImage(backCanvas, 0, 0, sw, sh, dx, dy, dw, dh);
  } else {
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 32px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No back image provided (placeholder)', a4W / 2, backY + boxH / 2);
  }
  ctx.restore();

  return canvas;
}

export function buildPakistanCombinedPdf(items: BundleDocumentItem[], titleText: string = 'Pakistan Application Document Bundle'): void {
  if (items.length === 0) return;
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const a4W = 210;
  const a4H = 297;

  items.forEach((item, idx) => {
    if (idx > 0) pdf.addPage('a4', 'portrait');

    // Header banner
    pdf.setFillColor(15, 23, 42);
    pdf.rect(0, 0, a4W, 20, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.text(`${titleText} — Page ${idx + 1} of ${items.length} (${item.typeTag}: ${item.label})`, 10, 13);

    // Image fit in A4
    const margin = 15;
    const maxW = a4W - margin * 2;
    const maxH = a4H - 35 - margin;

    const imgW = item.width || 1200;
    const imgH = item.height || 1600;
    const ratio = imgW / imgH;

    let dw = maxW;
    let dh = dw / ratio;
    if (dh > maxH) {
      dh = maxH;
      dw = dh * ratio;
    }

    const dx = margin + (maxW - dw) / 2;
    const dy = 25 + (maxH - dh) / 2;

    pdf.addImage(item.dataUrl, 'JPEG', dx, dy, dw, dh);
  });

  pdf.save(`pakistan-document-bundle-${Date.now()}.pdf`);
}
