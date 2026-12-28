import {
  HD_MODELS,
  computeEsrganInputSize,
  computeTargetDimensions,
  computeTileGrid,
  getFallbackModelChain,
  type HdModelTier,
  type HdResolutionTarget
} from '../utils/hdEnhance';

export interface HdUpscaleProgress {
  percent: number;
  label: string;
  detail: string;
  activeModel: HdModelTier;
  activeModelId: string;
  tileCurrent?: number;
  tileTotal?: number;
  fellBackFrom?: HdModelTier | null;
}

export interface HdUpscaleResult {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  modelUsed: HdModelTier;
  modelId: string;
  requestedModel: HdModelTier;
  fellBack: boolean;
  fallbackNotes: string[];
  elapsedMs: number;
}

interface UpscalerInstance {
  upscale: (
    image: HTMLCanvasElement | string,
    options?: {
      output?: 'base64' | 'tensor';
      patchSize?: number;
      padding?: number;
      signal?: AbortSignal;
      awaitNextFrame?: boolean;
      progress?: (amount: number) => void;
    }
  ) => Promise<string>;
  dispose: () => Promise<void>;
  abort: () => void;
}

async function loadEsrganModel(tier: HdModelTier, scale: 2 | 4) {
  if (tier === 'slim') {
    const mod = scale === 4
      ? await import('@upscalerjs/esrgan-slim/4x')
      : await import('@upscalerjs/esrgan-slim/2x');
    return mod.default;
  }
  if (tier === 'medium') {
    const mod = scale === 4
      ? await import('@upscalerjs/esrgan-medium/4x')
      : await import('@upscalerjs/esrgan-medium/2x');
    return mod.default;
  }
  const mod = scale === 4
    ? await import('@upscalerjs/esrgan-thick/4x')
    : await import('@upscalerjs/esrgan-thick/2x');
  return mod.default;
}

function loadImageFromDataUrl(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode upscaled image output.'));
    img.src = dataUrl;
  });
}

function drawResizedCanvas(
  source: HTMLCanvasElement | HTMLImageElement,
  targetWidth: number,
  targetHeight: number
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = targetWidth;
  out.height = targetHeight;
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error('Could not create canvas context for high-resolution output.');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, targetWidth, targetHeight);
  return out;
}

/**
 * Lazily loads UpscalerJS + the selected ESRGAN model ONLY when called.
 * Runs tile-by-tile with live progress, supports AbortSignal cancellation,
 * and falls back automatically to lighter ESRGAN models if a heavier tier fails.
 * Never touches or re-runs background removal models or mask processing.
 */
export async function runHdUpscale(params: {
  sourceCanvas: HTMLCanvasElement;
  tier: HdModelTier;
  target: HdResolutionTarget;
  signal: AbortSignal;
  onProgress: (progress: HdUpscaleProgress) => void;
}): Promise<HdUpscaleResult> {
  const { sourceCanvas, tier, target, signal, onProgress } = params;
  const startedAt = performance.now();

  if (signal.aborted) {
    throw new DOMException('Upscale cancelled', 'AbortError');
  }

  const outDims = computeTargetDimensions(sourceCanvas.width, sourceCanvas.height, target);
  const srcLong = Math.max(sourceCanvas.width, sourceCanvas.height);
  const scale: 2 | 4 = target === '4k' && srcLong <= 560 ? 4 : 2;
  const inputDims = computeEsrganInputSize(sourceCanvas.width, sourceCanvas.height, outDims.longSide, scale);
  const preparedInput = drawResizedCanvas(sourceCanvas, inputDims.width, inputDims.height);

  const chain = getFallbackModelChain(tier);
  const fallbackNotes: string[] = [];
  let lastError: unknown = null;

  for (let idx = 0; idx < chain.length; idx++) {
    if (signal.aborted) {
      throw new DOMException('Upscale cancelled', 'AbortError');
    }

    const activeTier = chain[idx];
    const meta = HD_MODELS[activeTier];
    const fellBackFrom = idx > 0 ? chain[0] : null;
    const tileGrid = computeTileGrid(preparedInput.width, preparedInput.height, meta.patchSize);

    onProgress({
      percent: 4,
      label: fellBackFrom
        ? `Falling back to ${meta.label} (${meta.modelId})...`
        : `Loading ${meta.label} (${meta.modelId})...`,
      detail: `${inputDims.width}×${inputDims.height} → ${outDims.width}×${outDims.height} (${tileGrid.total} tiles)`,
      activeModel: activeTier,
      activeModelId: meta.modelId,
      tileCurrent: 0,
      tileTotal: tileGrid.total,
      fellBackFrom
    });

    let upscaler: UpscalerInstance | null = null;
    const onAbort = () => {
      try {
        upscaler?.abort();
      } catch {
        /* ignore abort errors */
      }
    };

    try {
      const [{ default: Upscaler }, modelDef] = await Promise.all([
        import('upscaler'),
        loadEsrganModel(activeTier, scale)
      ]);

      if (signal.aborted) {
        throw new DOMException('Upscale cancelled', 'AbortError');
      }

      upscaler = new Upscaler({ model: modelDef }) as unknown as UpscalerInstance;
      signal.addEventListener('abort', onAbort, { once: true });

      const resultDataUrl = await upscaler.upscale(preparedInput, {
        output: 'base64',
        patchSize: meta.patchSize,
        padding: meta.padding,
        signal,
        awaitNextFrame: true,
        progress: (amount: number) => {
          const pct = Math.max(5, Math.min(96, Math.round(5 + amount * 91)));
          const tileCurrent = Math.min(tileGrid.total, Math.max(1, Math.ceil(amount * tileGrid.total)));
          onProgress({
            percent: pct,
            label: `Upscaling with ${meta.label} (${meta.modelId})`,
            detail: `Tile ${tileCurrent} / ${tileGrid.total} • ${inputDims.width}×${inputDims.height} → ${outDims.width}×${outDims.height}`,
            activeModel: activeTier,
            activeModelId: meta.modelId,
            tileCurrent,
            tileTotal: tileGrid.total,
            fellBackFrom
          });
        }
      });

      if (signal.aborted) {
        throw new DOMException('Upscale cancelled', 'AbortError');
      }

      onProgress({
        percent: 98,
        label: 'Finalizing resolution...',
        detail: `Scaling cleanly to ${outDims.width} × ${outDims.height} px`,
        activeModel: activeTier,
        activeModelId: meta.modelId,
        tileCurrent: tileGrid.total,
        tileTotal: tileGrid.total,
        fellBackFrom
      });

      const img = await loadImageFromDataUrl(resultDataUrl);
      const finalCanvas = drawResizedCanvas(img, outDims.width, outDims.height);

      return {
        canvas: finalCanvas,
        width: outDims.width,
        height: outDims.height,
        modelUsed: activeTier,
        modelId: meta.modelId,
        requestedModel: tier,
        fellBack: activeTier !== tier,
        fallbackNotes,
        elapsedMs: Math.round(performance.now() - startedAt)
      };
    } catch (err) {
      if (signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
        throw new DOMException('Upscale cancelled', 'AbortError');
      }
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      fallbackNotes.push(`${meta.modelId} failed: ${msg}`);
    } finally {
      signal.removeEventListener('abort', onAbort);
      if (upscaler) {
        try {
          await upscaler.dispose();
        } catch {
          /* ignore dispose failures */
        }
      }
    }
  }

  throw new Error(
    `All ESRGAN models failed. ${lastError instanceof Error ? lastError.message : String(lastError)}`
  );
}
