import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Timer,
  Upload,
  X,
  ShieldCheck
} from 'lucide-react';
import type { CountryGuideLines } from '../utils/countryPages';
import { detectFacesInVideo, preloadVideoFaceLandmarker } from '../services/faceLandmarker';
import {
  analyzeFaceLightingAndBackground,
  DEFAULT_GUIDE_LINES,
  evaluateCameraCoachTips,
  type CameraCoachResult,
  type DetectedFaceData
} from '../utils/faceAnalysis';

const FACE_CHECK_INTERVAL_MS = 260; // Max ~3.8 checks/sec (strictly <= 4/sec)
const COACH_LOAD_DEADLINE_MS = 10000;

export interface LiveCameraCoachProps {
  onCapture: (blob: Blob) => void;
  onCancel: () => void;
  onUploadFallback?: () => void;
  guide?: CountryGuideLines | null;
  isModal?: boolean;
}

export const LiveCameraCoach: React.FC<LiveCameraCoachProps> = ({
  onCapture,
  onCancel,
  onUploadFallback,
  guide,
  isModal = false
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const sampleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const pollRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const lastVideoTimeRef = useRef<number>(-1);
  const busyRef = useRef(false);

  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [streamReady, setStreamReady] = useState(false);
  const [modelStatus, setModelStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [countdown, setCountdown] = useState<number | null>(null);
  const [coach, setCoach] = useState<CameraCoachResult>({
    primaryTip: { id: 'no_face', message: 'Coach loading...', tone: 'warn' },
    secondaryTips: [],
    readyToCapture: false
  });

  const activeGuide = guide ?? DEFAULT_GUIDE_LINES;

  const stopStream = useCallback(() => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setStreamReady(false);
  }, []);

  const startCamera = useCallback(
    async (mode: 'user' | 'environment') => {
      stopStream();
      setCameraError(null);
      setCountdown(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Camera API is not available in this browser. You can upload a photo instead.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 960 }
          },
          audio: false
        });
        if (!mountedRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
        setStreamReady(true);

        // Detect multiple cameras asynchronously without blocking preview display
        void navigator.mediaDevices.enumerateDevices()
          .then((devices) => {
            if (!mountedRef.current) return;
            setHasMultipleCameras(devices.filter((d) => d.kind === 'videoinput').length > 1);
          })
          .catch(() => {
            if (mountedRef.current) setHasMultipleCameras(false);
          });
      } catch (err) {
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraError(
            'Camera permission was denied. Allow camera access in your browser settings or upload a photo.'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setCameraError('No camera was found on this device. Upload a photo instead.');
        } else {
          setCameraError('Could not start the camera. Check permissions or upload a photo.');
        }
      }
    },
    [stopStream]
  );

  // Ask for camera permission ONLY when LiveCameraCoach mounts
  useEffect(() => {
    mountedRef.current = true;
    void startCamera(facingMode);
    return () => {
      mountedRef.current = false;
      stopStream();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facingMode]);

  // Load face coach model in the background AFTER video is live (strict 10s deadline)
  useEffect(() => {
    if (!streamReady || modelStatus !== 'loading') return;
    let cancelled = false;
    const timeoutId = window.setTimeout(() => {
      if (!cancelled) setModelStatus('unavailable');
    }, COACH_LOAD_DEADLINE_MS);

    void preloadVideoFaceLandmarker().then((ok) => {
      window.clearTimeout(timeoutId);
      if (cancelled) return;
      setModelStatus(ok ? 'ready' : 'unavailable');
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [streamReady, modelStatus]);

  // Poll video frames at max 4 checks/sec for face pose & lighting tips (on-device only)
  useEffect(() => {
    if (!streamReady) return;

    pollRef.current = window.setInterval(async () => {
      if (busyRef.current) return;
      const video = videoRef.current;
      if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
        return;
      }
      if (video.currentTime === lastVideoTimeRef.current) return;
      lastVideoTimeRef.current = video.currentTime;
      busyRef.current = true;

      try {
        // Compute lightweight brightness + left/right side shadow on a small 160x120 buffer
        let canvas = sampleCanvasRef.current;
        if (!canvas) {
          canvas = document.createElement('canvas');
          sampleCanvasRef.current = canvas;
        }
        const sw = 160;
        const sh = Math.max(90, Math.round((video.videoHeight / video.videoWidth) * sw));
        if (canvas.width !== sw || canvas.height !== sh) {
          canvas.width = sw;
          canvas.height = sh;
        }
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        let brightness = 135;
        let sideShadowDiff = 0;
        if (ctx) {
          ctx.drawImage(video, 0, 0, sw, sh);
          const data = ctx.getImageData(0, 0, sw, sh).data;
          const light = analyzeFaceLightingAndBackground(data, sw, sh, null);
          brightness = light.faceMeanLuma;
          sideShadowDiff = light.sideShadowDiff;
        }

        let faces: DetectedFaceData[] = [];
        let ready = false;

        if (modelStatus === 'ready') {
          const res = await detectFacesInVideo(video, performance.now());
          if (res.status === 'ok') {
            faces = res.faces;
            ready = true;
          } else {
            setModelStatus('unavailable');
          }
        }

        const nextCoach = evaluateCameraCoachTips({
          faces,
          brightness,
          sideShadowDiff,
          frameWidth: video.videoWidth,
          frameHeight: video.videoHeight,
          modelReady: ready
        });
        if (modelStatus === 'loading') {
          setCoach({
            ...nextCoach,
            primaryTip: { id: 'no_face', message: 'Coach loading...', tone: 'warn' }
          });
        } else {
          setCoach(nextCoach);
        }
      } finally {
        busyRef.current = false;
      }
    }, FACE_CHECK_INTERVAL_MS);

    return () => {
      if (pollRef.current !== null) {
        window.clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [streamReady, modelStatus]);

  const captureNow = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Mirror selfie capture so it matches what the user sees on screen
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (blob) {
          stopStream();
          onCapture(blob);
        }
      },
      'image/jpeg',
      0.95
    );
  }, [facingMode, onCapture, stopStream]);

  const startCountdown = () => {
    if (countdown !== null) {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setCountdown(null);
      return;
    }

    setCountdown(3);
    timerRef.current = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev === null || prev <= 1) {
          if (timerRef.current !== null) {
            window.clearInterval(timerRef.current);
            timerRef.current = null;
          }
          window.setTimeout(() => captureNow(), 0);
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const switchCamera = () => {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  };

  const handleClose = () => {
    stopStream();
    onCancel();
  };

  const tipBg =
    coach.primaryTip.tone === 'ok'
      ? 'bg-emerald-600/90 border-emerald-300/60 text-white'
      : coach.primaryTip.tone === 'bad'
      ? 'bg-red-600/90 border-red-300/60 text-white'
      : 'bg-amber-500/90 border-amber-200/70 text-slate-950';

  const card = (
    <div className="bg-slate-950 rounded-2xl overflow-hidden shadow-2xl border border-slate-700/80 relative w-full max-w-xl mx-auto">
      {/* Top Privacy & Close Bar */}
      <div className="px-3.5 py-2.5 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="text-[11px] font-semibold text-slate-200 truncate">
            Live Camera Coach · On-device only (nothing uploaded)
          </span>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close camera coach"
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Camera viewport */}
      <div className="relative bg-black aspect-[4/3] sm:h-[420px] sm:aspect-auto overflow-hidden">
        {cameraError ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center gap-3">
            <AlertTriangle className="w-9 h-9 text-amber-400" />
            <p className="text-sm font-semibold text-white">Camera unavailable</p>
            <p className="text-xs text-slate-300 max-w-sm leading-relaxed">{cameraError}</p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => void startCamera(facingMode)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Try again
              </button>
              {onUploadFallback && (
                <button
                  type="button"
                  onClick={() => {
                    stopStream();
                    onUploadFallback();
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" /> Upload photo instead
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
            />

            {/* Face outline & eye-line SVG guide */}
            <svg
              aria-hidden="true"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              <defs>
                <mask id="coach-oval-mask">
                  <rect width="100" height="100" fill="white" />
                  <ellipse
                    cx="50"
                    cy={activeGuide.ovalTopOffsetPct + activeGuide.ovalHeightPct / 2}
                    rx={activeGuide.ovalWidthPct / 2}
                    ry={activeGuide.ovalHeightPct / 2}
                    fill="black"
                  />
                </mask>
              </defs>
              <rect width="100" height="100" fill="rgba(2,6,23,0.42)" mask="url(#coach-oval-mask)" />
              <ellipse
                cx="50"
                cy={activeGuide.ovalTopOffsetPct + activeGuide.ovalHeightPct / 2}
                rx={activeGuide.ovalWidthPct / 2}
                ry={activeGuide.ovalHeightPct / 2}
                fill="none"
                stroke={coach.readyToCapture ? '#34D399' : '#FFFFFF'}
                strokeWidth="0.7"
                strokeDasharray="2.2 1.8"
                opacity="0.92"
              />
              <line
                x1="22"
                x2="78"
                y1={activeGuide.eyeLinePct}
                y2={activeGuide.eyeLinePct}
                stroke={coach.readyToCapture ? '#34D399' : '#38BDF8'}
                strokeWidth="0.45"
                strokeDasharray="1.8 1.8"
                opacity="0.8"
              />
            </svg>

            {/* Live coaching tip badge */}
            <div className="absolute top-3 inset-x-3 flex flex-col items-center gap-1.5 pointer-events-none">
              <div
                data-testid="camera-coach-tip"
                className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold shadow-lg inline-flex items-center gap-1.5 transition-colors duration-200 ${tipBg}`}
              >
                {coach.readyToCapture ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{coach.primaryTip.message}</span>
              </div>

              {coach.secondaryTips.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {coach.secondaryTips.map((t) => (
                    <span
                      key={t.id}
                      className="px-2 py-0.5 rounded-md bg-slate-900/80 border border-slate-700 text-[10px] font-medium text-slate-100"
                    >
                      {t.message}
                    </span>
                  ))}
                </div>
              )}

              {modelStatus === 'unavailable' && (
                <span className="px-2 py-0.5 rounded-md bg-slate-900/85 border border-slate-600 text-[10px] text-amber-200">
                  Pose model unavailable — light check & outline guide active
                </span>
              )}
            </div>

            {/* 3-second countdown overlay */}
            {countdown !== null && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/25 pointer-events-none">
                <span
                  data-testid="camera-countdown"
                  className="w-24 h-24 rounded-full bg-slate-950/75 border-4 border-white text-white text-5xl font-black flex items-center justify-center shadow-2xl"
                >
                  {countdown}
                </span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Controls bar */}
      <div className="px-4 py-3.5 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          disabled={!streamReady}
          onClick={captureNow}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs sm:text-sm font-bold shadow-lg inline-flex items-center gap-2 transition-colors"
        >
          <Camera className="w-4 h-4" />
          Capture
        </button>

        <button
          type="button"
          disabled={!streamReady}
          onClick={startCountdown}
          className={`px-4 py-2.5 rounded-xl disabled:opacity-40 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 border transition-colors ${
            countdown !== null
              ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 border-amber-400'
              : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
          }`}
        >
          <Timer className="w-4 h-4" />
          {countdown !== null ? `Cancel (${countdown}s)` : '3s Timer'}
        </button>

        <button
          type="button"
          disabled={!streamReady && !hasMultipleCameras}
          onClick={switchCamera}
          title={hasMultipleCameras ? 'Switch front/back camera' : 'Toggle camera facing mode'}
          className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Switch
        </button>

        <button
          type="button"
          onClick={handleClose}
          className="px-3.5 py-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );

  if (!isModal) return card;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Live Camera Coach"
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      {card}
    </div>
  );
};
