import type { DetectedFaceData, FaceBlendshapeItem } from '../utils/faceAnalysis';

const MEDIAPIPE_VERSION = '1.5.0';
const WASM_BASE_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`;
const FACE_LANDMARKER_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const MODEL_LOAD_TIMEOUT_MS = 15000;

function withTimeout<T>(promise: Promise<T>, ms: number, msg: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const id = window.setTimeout(() => reject(new Error(msg)), ms);
    promise.then(
      (val) => {
        window.clearTimeout(id);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(id);
        reject(err);
      }
    );
  });
}

export type FaceDetectionResult =
  | { status: 'ok'; faces: DetectedFaceData[] }
  | { status: 'unavailable'; reason: string };

interface LandmarkerLike {
  detect: (input: HTMLImageElement | HTMLCanvasElement | ImageBitmap) => {
    faceLandmarks?: Array<Array<{ x: number; y: number; z?: number }>>;
    faceBlendshapes?: Array<{ categories?: FaceBlendshapeItem[] }>;
  };
  detectForVideo: (
    video: HTMLVideoElement,
    timestampMs: number
  ) => {
    faceLandmarks?: Array<Array<{ x: number; y: number; z?: number }>>;
    faceBlendshapes?: Array<{ categories?: FaceBlendshapeItem[] }>;
  };
  close: () => void;
}

let imageLandmarkerPromise: Promise<LandmarkerLike> | null = null;
let videoLandmarkerPromise: Promise<LandmarkerLike> | null = null;
let unavailableReason: string | null = null;

function mapResult(res: {
  faceLandmarks?: Array<Array<{ x: number; y: number; z?: number }>>;
  faceBlendshapes?: Array<{ categories?: FaceBlendshapeItem[] }>;
}): DetectedFaceData[] {
  const lms = res.faceLandmarks ?? [];
  const bs = res.faceBlendshapes ?? [];
  return lms.map((landmarks, idx) => ({
    landmarks,
    blendshapes: bs[idx]?.categories?.map((c) => ({
      categoryName: c.categoryName,
      score: c.score
    }))
  }));
}

async function createLandmarker(runningMode: 'IMAGE' | 'VIDEO'): Promise<LandmarkerLike> {
  if (typeof window === 'undefined') {
    throw new Error('Browser environment required');
  }
  if (unavailableReason) {
    throw new Error(unavailableReason);
  }
  const vision = await withTimeout(
    import('@mediapipe/tasks-vision'),
    MODEL_LOAD_TIMEOUT_MS,
    'Timed out loading face detection library.'
  );
  const filesetResolver = await withTimeout(
    vision.FilesetResolver.forVisionTasks(WASM_BASE_URL),
    MODEL_LOAD_TIMEOUT_MS,
    'Timed out loading face detection runtime.'
  );

  try {
    return (await withTimeout(
      vision.FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath: FACE_LANDMARKER_MODEL_URL,
          delegate: 'GPU'
        },
        runningMode,
        numFaces: 3,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: false
      }),
      MODEL_LOAD_TIMEOUT_MS,
      'Timed out loading face model.'
    )) as unknown as LandmarkerLike;
  } catch {
    // Fallback to CPU delegate if WebGL/GPU initialization fails
    return (await withTimeout(
      vision.FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath: FACE_LANDMARKER_MODEL_URL,
          delegate: 'CPU'
        },
        runningMode,
        numFaces: 3,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: false
      }),
      MODEL_LOAD_TIMEOUT_MS,
      'Timed out initializing face model.'
    )) as unknown as LandmarkerLike;
  }
}

const VIDEO_MODEL_TIMEOUT_MS = 10000;

async function getImageLandmarker(): Promise<LandmarkerLike> {
  if (!imageLandmarkerPromise) {
    imageLandmarkerPromise = createLandmarker('IMAGE').catch((err) => {
      unavailableReason =
        err instanceof Error
          ? err.message
          : 'On-device face model could not load.';
      imageLandmarkerPromise = null;
      throw err;
    });
  }
  return imageLandmarkerPromise;
}

async function getVideoLandmarker(): Promise<LandmarkerLike> {
  if (!videoLandmarkerPromise) {
    videoLandmarkerPromise = withTimeout(
      createLandmarker('VIDEO'),
      VIDEO_MODEL_TIMEOUT_MS,
      'Camera coach model took longer than 10s to load.'
    ).catch((err) => {
      unavailableReason =
        err instanceof Error
          ? err.message
          : 'On-device face model could not load.';
      videoLandmarkerPromise = null;
      throw err;
    });
  }
  return videoLandmarkerPromise;
}

/**
 * Load the video face coach model in the background with a strict 10s cap.
 * Returns true if ready, false if unavailable or timed out.
 */
export async function preloadVideoFaceLandmarker(): Promise<boolean> {
  try {
    await getVideoLandmarker();
    return true;
  } catch {
    return false;
  }
}

/**
 * Lazy-load MediaPipe Face Landmarker on device and analyze a static image/canvas.
 * Never throws: returns `{ status: 'unavailable', reason }` if WASM/model fails.
 */
export async function detectFacesInImage(
  input: HTMLImageElement | HTMLCanvasElement | ImageBitmap
): Promise<FaceDetectionResult> {
  try {
    const w = 'naturalWidth' in input ? input.naturalWidth : input.width;
    const h = 'naturalHeight' in input ? input.naturalHeight : input.height;
    if (!w || !h) {
      return { status: 'ok', faces: [] };
    }
    const landmarker = await getImageLandmarker();
    const res = landmarker.detect(input);
    return { status: 'ok', faces: mapResult(res) };
  } catch (err) {
    return {
      status: 'unavailable',
      reason:
        err instanceof Error
          ? err.message
          : 'Face detection unavailable. Manual framing and lighting tools still work.'
    };
  }
}

/**
 * Lazy-load MediaPipe Face Landmarker on device for real-time video coach frames.
 * Never throws: returns `{ status: 'unavailable', reason }` on failure.
 */
export async function detectFacesInVideo(
  video: HTMLVideoElement,
  timestampMs: number
): Promise<FaceDetectionResult> {
  try {
    if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      return { status: 'ok', faces: [] };
    }
    const landmarker = await getVideoLandmarker();
    const res = landmarker.detectForVideo(video, timestampMs);
    return { status: 'ok', faces: mapResult(res) };
  } catch (err) {
    return {
      status: 'unavailable',
      reason:
        err instanceof Error
          ? err.message
          : 'Live face model unavailable. Outline guide and light meter still work.'
    };
  }
}

/**
 * Allows manual retry after a transient network error.
 */
export function resetFaceLandmarkerAvailability(): void {
  unavailableReason = null;
}
