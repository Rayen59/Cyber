import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Film, Sliders, Upload } from 'lucide-react';
import { ExportsArchive } from './components/ExportsArchive';
import { GalleryUploadPanel } from './components/GalleryUploadPanel';
import { ActiveSection, TopBar } from './components/TopBar';
import { VideoStudioMonitor } from './components/VideoStudioMonitor';
import {
  ExportedVideo,
  ShieldSegment,
  SourceVideoMeta,
  StudioConfig,
} from './types/broadcast';
import { formatTimecode, renderBroadcastFrame } from './utils/canvasCompositor';

const DEFAULT_CONFIG: StudioConfig = {
  videoGrade: 'bw-contrast',
  shieldStyle: 'cyber-crest',
  shieldHeadline: 'ACCÈS NON AUTORISÉ MASQUÉ',
  shieldSubline: 'SIGNAL PROTÉGÉ EN DIRECT · CYBER.MK',
  showRecCorner: true,
  bottomTickerText: '',
  keepOriginalAudio: true,
};

const STORAGE_CONFIG_KEY = 'cyber_mk_gallery_studio_v1';

function alignDimension16(value: number, min = 480): number {
  return Math.max(min, Math.round(value / 16) * 16);
}

function pickSupportedRecorderMime(hasAudio: boolean): { mimeType: string; extension: string } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: '', extension: 'webm' };
  }
  const candidates = hasAudio
    ? [
        { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm' },
        { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' },
        { mimeType: 'video/webm', extension: 'webm' },
        { mimeType: 'video/mp4', extension: 'mp4' },
      ]
    : [
        { mimeType: 'video/webm;codecs=vp8', extension: 'webm' },
        { mimeType: 'video/webm;codecs=vp9', extension: 'webm' },
        { mimeType: 'video/webm', extension: 'webm' },
        { mimeType: 'video/mp4;codecs=avc1', extension: 'mp4' },
        { mimeType: 'video/mp4', extension: 'mp4' },
      ];

  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: '', extension: 'webm' };
}

function waitForVideoMetadata(videoEl: HTMLVideoElement, timeoutMs = 4000): Promise<void> {
  if (videoEl.readyState >= 1 && videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    const onSuccess = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    };
    const onError = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('Impossible de lire les métadonnées vidéo.'));
    };
    const cleanup = () => {
      videoEl.removeEventListener('loadedmetadata', onSuccess);
      videoEl.removeEventListener('loadeddata', onSuccess);
      videoEl.removeEventListener('error', onError);
    };
    videoEl.addEventListener('loadedmetadata', onSuccess);
    videoEl.addEventListener('loadeddata', onSuccess);
    videoEl.addEventListener('error', onError);
    window.setTimeout(onSuccess, timeoutMs);
  });
}

function seekVideoTo(videoEl: HTMLVideoElement, targetSec: number): Promise<void> {
  return new Promise((resolve) => {
    if (Math.abs(videoEl.currentTime - targetSec) < 0.04) {
      resolve();
      return;
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      videoEl.removeEventListener('seeked', finish);
      resolve();
    };
    videoEl.addEventListener('seeked', finish);
    videoEl.currentTime = targetSec;
    window.setTimeout(finish, 800);
  });
}

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('import');
  const [config, setConfig] = useState<StudioConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CONFIG_KEY);
      if (saved) return { ...DEFAULT_CONFIG, ...JSON.parse(saved) };
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_CONFIG;
  });

  const [sourceMeta, setSourceMeta] = useState<SourceVideoMeta | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [manualShield, setManualShield] = useState(false);
  const [pendingStartSeconds, setPendingStartSeconds] = useState<number | null>(null);
  const [segments, setSegments] = useState<ShieldSegment[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [studioError, setStudioError] = useState<string | null>(null);
  const [exportsList, setExportsList] = useState<ExportedVideo[]>([]);

  const quickUploadRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceVideoRef = useRef<HTMLVideoElement | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const mediaSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const speakerGainRef = useRef<GainNode | null>(null);
  const exportDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const exportCancelledRef = useRef(false);

  const configRef = useRef(config);
  const sourceMetaRef = useRef(sourceMeta);
  const isExportingRef = useRef(isExporting);
  const manualShieldRef = useRef(manualShield);
  const segmentsRef = useRef(segments);
  const transitionAlphaRef = useRef(0);
  const lastShieldStateRef = useRef(false);

  const activeSegment = segments.find(
    (s) => currentTime >= s.startSeconds && currentTime <= s.endSeconds
  );
  const isShieldActive = manualShield || Boolean(activeSegment);
  const shieldReason = manualShield
    ? 'BOUCLIER ACTIF EN APERÇU'
    : activeSegment
      ? `PASSAGE MASQUÉ : ${activeSegment.label.toUpperCase()}`
      : '';

  useEffect(() => {
    configRef.current = config;
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage errors
    }
  }, [config]);

  useEffect(() => {
    sourceMetaRef.current = sourceMeta;
  }, [sourceMeta]);

  useEffect(() => {
    isExportingRef.current = isExporting;
  }, [isExporting]);

  useEffect(() => {
    manualShieldRef.current = manualShield;
  }, [manualShield]);

  useEffect(() => {
    segmentsRef.current = segments;
  }, [segments]);

  const ensureAudioGraph = useCallback(async () => {
    const videoEl = sourceVideoRef.current;
    if (!videoEl) return null;

    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      const ctx = new Ctx();
      const source = ctx.createMediaElementSource(videoEl);
      const speakerGain = ctx.createGain();
      const exportDest = ctx.createMediaStreamDestination();

      source.connect(speakerGain);
      speakerGain.connect(ctx.destination);
      source.connect(exportDest);

      audioCtxRef.current = ctx;
      mediaSourceRef.current = source;
      speakerGainRef.current = speakerGain;
      exportDestRef.current = exportDest;
    }

    if (audioCtxRef.current.state === 'suspended') {
      await audioCtxRef.current.resume().catch(() => {});
    }
    return exportDestRef.current;
  }, []);

  // Continuous 30fps compositor loop for preview + export
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!sourceMetaRef.current) {
      canvas.width = 1280;
      canvas.height = 720;
    }
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let rafId = 0;
    let lastDraw = 0;

    const drawTick = () => {
      const now = performance.now();
      const videoEl = sourceVideoRef.current;
      const meta = sourceMetaRef.current;
      const cfg = configRef.current;
      const t = videoEl ? videoEl.currentTime : 0;

      const seg = segmentsRef.current.find((s) => t >= s.startSeconds && t <= s.endSeconds);
      const shieldNow = manualShieldRef.current || Boolean(seg);
      if (lastShieldStateRef.current !== shieldNow) {
        transitionAlphaRef.current = 1;
        lastShieldStateRef.current = shieldNow;
      }
      if (transitionAlphaRef.current > 0) {
        transitionAlphaRef.current = Math.max(0, transitionAlphaRef.current - 0.08);
      }

      const reason = manualShieldRef.current
        ? 'BOUCLIER ACTIF EN APERÇU'
        : seg
          ? `PASSAGE MASQUÉ : ${seg.label.toUpperCase()}`
          : '';

      renderBroadcastFrame({
        ctx,
        width: canvas.width,
        height: canvas.height,
        video: videoEl,
        hasVideo: Boolean(meta),
        videoGrade: cfg.videoGrade,
        isExporting: isExportingRef.current,
        isShieldActive: shieldNow,
        shieldReason: reason,
        shieldStyle: cfg.shieldStyle,
        shieldHeadline: cfg.shieldHeadline,
        shieldSubline: cfg.shieldSubline,
        showRecCorner: cfg.showRecCorner,
        bottomTickerText: cfg.bottomTickerText,
        currentTimeSeconds: t,
        tickMs: now,
        transitionAlpha: transitionAlphaRef.current,
      });

      if (videoEl && meta) {
        setCurrentTime(videoEl.currentTime);
        if (isExportingRef.current && meta.durationSeconds > 0) {
          setExportProgress((videoEl.currentTime / meta.durationSeconds) * 100);
        }
      }
      lastDraw = now;
    };

    const rafLoop = () => {
      if (!document.hidden) {
        drawTick();
      }
      rafId = window.requestAnimationFrame(rafLoop);
    };

    const bgInterval = window.setInterval(() => {
      if (document.hidden || performance.now() - lastDraw > 45) {
        drawTick();
      }
    }, 33);

    rafId = window.requestAnimationFrame(rafLoop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(bgInterval);
    };
  }, []);

  const handleSelectFile = useCallback(async (file: File) => {
    setStudioError(null);
    const videoEl = sourceVideoRef.current;
    const canvas = canvasRef.current;
    if (!videoEl || !canvas) return;

    if (sourceMetaRef.current?.objectUrl) {
      URL.revokeObjectURL(sourceMetaRef.current.objectUrl);
    }

    const objectUrl = URL.createObjectURL(file);
    videoEl.pause();
    videoEl.src = objectUrl;
    videoEl.muted = false;
    videoEl.load();

    try {
      await waitForVideoMetadata(videoEl);
      const rawW = videoEl.videoWidth || 1280;
      const rawH = videoEl.videoHeight || 720;
      const scale = Math.min(1, 1280 / Math.max(rawW, rawH));
      const targetW = alignDimension16(rawW * scale);
      const targetH = alignDimension16(rawH * scale);

      canvas.width = targetW;
      canvas.height = targetH;

      const durationSeconds = Number.isFinite(videoEl.duration) ? videoEl.duration : 0;

      // Draw frame 0 immediately
      await seekVideoTo(videoEl, Math.min(0.05, durationSeconds * 0.1));

      setSourceMeta({
        name: file.name,
        objectUrl,
        durationSeconds,
        width: targetW,
        height: targetH,
        sizeBytes: file.size,
      });
      setSegments([]);
      setPendingStartSeconds(null);
      setManualShield(false);
      setCurrentTime(0);
      setIsPlaying(false);
      setActiveSection('studio');
    } catch {
      URL.revokeObjectURL(objectUrl);
      setStudioError(
        "Impossible d'ouvrir cette vidéo. Essayez un fichier MP4, MOV ou WEBM depuis votre galerie."
      );
    }
  }, []);

  const handleTogglePlay = useCallback(async () => {
    const videoEl = sourceVideoRef.current;
    if (!videoEl || !sourceMeta) return;
    if (videoEl.paused) {
      await ensureAudioGraph().catch(() => {});
      if (speakerGainRef.current && audioCtxRef.current) {
        speakerGainRef.current.gain.setValueAtTime(
          configRef.current.keepOriginalAudio ? 1 : 0,
          audioCtxRef.current.currentTime
        );
      }
      if (videoEl.currentTime >= (sourceMeta.durationSeconds || 0) - 0.1) {
        videoEl.currentTime = 0;
      }
      await videoEl.play().catch(() => {});
      setIsPlaying(true);
    } else {
      videoEl.pause();
      setIsPlaying(false);
    }
  }, [ensureAudioGraph, sourceMeta]);

  const handleSeek = useCallback((sec: number) => {
    const videoEl = sourceVideoRef.current;
    if (!videoEl) return;
    videoEl.currentTime = sec;
    setCurrentTime(sec);
  }, []);

  // Sync play/pause state when preview ends
  useEffect(() => {
    const videoEl = sourceVideoRef.current;
    if (!videoEl) return;
    const onEnded = () => {
      if (!isExportingRef.current) {
        setIsPlaying(false);
      }
    };
    videoEl.addEventListener('ended', onEnded);
    return () => videoEl.removeEventListener('ended', onEnded);
  }, []);

  const handleMarkSegmentStart = () => {
    setPendingStartSeconds(currentTime);
  };

  const handleMarkSegmentEnd = () => {
    if (pendingStartSeconds === null) return;
    const start = Math.min(pendingStartSeconds, currentTime);
    const end = Math.max(pendingStartSeconds, currentTime);
    const safeEnd = end - start < 0.5 ? Math.min(sourceMeta?.durationSeconds ?? start + 2, start + 2) : end;
    setSegments((prev) => [
      ...prev,
      {
        id: `seg-${Date.now()}`,
        startSeconds: start,
        endSeconds: safeEnd,
        label: `Zone masquée #${prev.length + 1}`,
      },
    ]);
    setPendingStartSeconds(null);
  };

  const handleQuickAddShield5s = () => {
    if (!sourceMeta) return;
    const start = currentTime;
    const end = Math.min(sourceMeta.durationSeconds || start + 5, start + 5);
    setSegments((prev) => [
      ...prev,
      {
        id: `seg-${Date.now()}`,
        startSeconds: start,
        endSeconds: Math.max(start + 1, end),
        label: `Zone masquée #${prev.length + 1}`,
      },
    ]);
  };

  const handleStartExport = useCallback(async () => {
    const videoEl = sourceVideoRef.current;
    const canvas = canvasRef.current;
    const meta = sourceMetaRef.current;
    if (!videoEl || !canvas || !meta) return;

    setStudioError(null);
    exportCancelledRef.current = false;

    try {
      videoEl.pause();
      setIsPlaying(false);
      setIsExporting(true);
      setExportProgress(0);

      // Lock dimensions before captureStream
      canvas.width = meta.width;
      canvas.height = meta.height;

      await seekVideoTo(videoEl, 0);

      const canvasStream = canvas.captureStream(30);
      let hasAudioTrack = false;

      if (configRef.current.keepOriginalAudio) {
        try {
          const exportDest = await ensureAudioGraph();
          if (exportDest) {
            // Mute speaker output during export while feeding full audio to MediaRecorder
            if (speakerGainRef.current && audioCtxRef.current) {
              speakerGainRef.current.gain.setValueAtTime(0, audioCtxRef.current.currentTime);
            }
            exportDest.stream.getAudioTracks().forEach((track) => {
              canvasStream.addTrack(track);
              hasAudioTrack = true;
            });
          }
        } catch {
          hasAudioTrack = false;
        }
      }

      const { mimeType, extension } = pickSupportedRecorderMime(hasAudioTrack);
      recordedChunksRef.current = [];

      let recorder: MediaRecorder;
      try {
        const opts: MediaRecorderOptions = { videoBitsPerSecond: 4_000_000 };
        if (mimeType) opts.mimeType = mimeType;
        recorder = new MediaRecorder(canvasStream, opts);
      } catch {
        recorder = new MediaRecorder(canvasStream);
      }

      const usedMime = recorder.mimeType || mimeType || 'video/webm';
      const usedExt = usedMime.includes('mp4') ? 'mp4' : extension;

      recorder.ondataavailable = (evt) => {
        if (evt.data && evt.data.size > 0) {
          recordedChunksRef.current.push(evt.data);
        }
      };

      const finishExport = () => {
        videoEl.removeEventListener('ended', onVideoEnded);
        setIsExporting(false);
        setIsPlaying(false);
        if (speakerGainRef.current && audioCtxRef.current) {
          speakerGainRef.current.gain.setValueAtTime(
            configRef.current.keepOriginalAudio ? 1 : 0,
            audioCtxRef.current.currentTime
          );
        }
      };

      recorder.onstop = () => {
        finishExport();
        if (exportCancelledRef.current) return;

        const blobType = recordedChunksRef.current[0]?.type || usedMime;
        const blob = new Blob(recordedChunksRef.current, { type: blobType });
        if (blob.size > 0) {
          const blobUrl = URL.createObjectURL(blob);
          const ext = blobType.includes('mp4') ? 'mp4' : usedExt;
          setExportsList((prev) => [
            {
              id: `exp-${Date.now()}`,
              title: `${meta.name.replace(/\.[^.]+$/, '')} · CYBER.MK`,
              blobUrl,
              blob,
              mimeType: blobType,
              extension: ext,
              durationSeconds: meta.durationSeconds,
              sizeBytes: blob.size,
              width: meta.width,
              height: meta.height,
              createdAt: Date.now(),
              shieldSegmentsCount: segmentsRef.current.length,
              grade: configRef.current.videoGrade,
            },
            ...prev,
          ]);
          setExportProgress(100);
          setActiveSection('exports');
        } else {
          setStudioError(
            "Le fichier généré était vide. Essayez avec une autre vidéo MP4 ou désactivez le son d'origine."
          );
        }
      };

      const onVideoEnded = () => {
        if (recorder.state !== 'inactive') {
          try {
            recorder.requestData();
          } catch {
            // Ignore
          }
          recorder.stop();
        }
      };

      videoEl.addEventListener('ended', onVideoEnded);
      recorderRef.current = recorder;
      recorder.start(500);
      await videoEl.play();
      setIsPlaying(true);
    } catch {
      setIsExporting(false);
      setIsPlaying(false);
      setStudioError("La transformation vidéo a échoué sur ce navigateur. Vérifiez le format du fichier.");
    }
  }, [ensureAudioGraph]);

  const handleCancelExport = () => {
    exportCancelledRef.current = true;
    const videoEl = sourceVideoRef.current;
    if (videoEl) {
      videoEl.pause();
    }
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
    setIsExporting(false);
    setIsPlaying(false);
    setExportProgress(0);
  };

  const handleDeleteExport = (id: string) => {
    setExportsList((prev) => {
      const target = prev.find((r) => r.id === id);
      if (target) URL.revokeObjectURL(target.blobUrl);
      return prev.filter((r) => r.id !== id);
    });
  };

  const handlePrimaryHeaderAction = () => {
    if (!sourceMeta) {
      quickUploadRef.current?.click();
      return;
    }
    if (!isExporting) {
      setActiveSection('studio');
      handleStartExport();
    }
  };

  return (
    <div className="min-h-dvh bg-[#050505] pb-20 text-white md:pb-12">
      <input
        ref={quickUploadRef}
        type="file"
        accept="video/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleSelectFile(file);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Offscreen active video decoder (not display:none so mobile browsers decode every frame) */}
      <video
        ref={sourceVideoRef}
        playsInline
        preload="auto"
        className="pointer-events-none fixed left-0 top-0 -z-50 h-px w-px opacity-[0.001]"
      />

      <TopBar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        hasVideo={Boolean(sourceMeta)}
        isExporting={isExporting}
        exportsCount={exportsList.length}
        onPrimaryAction={handlePrimaryHeaderAction}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {activeSection === 'import' && (
          <GalleryUploadPanel
            sourceMeta={sourceMeta}
            config={config}
            onSelectFile={handleSelectFile}
            onUpdateConfig={(patch) => setConfig((prev) => ({ ...prev, ...patch }))}
            onOpenStudio={() => setActiveSection('studio')}
          />
        )}

        {/* Keep Studio Monitor mounted so canvas never loses state */}
        <div
          className={
            activeSection === 'studio'
              ? 'block'
              : 'pointer-events-none fixed left-0 top-0 -z-50 h-px w-px overflow-hidden opacity-[0.001]'
          }
          aria-hidden={activeSection !== 'studio'}
        >
          <VideoStudioMonitor
            canvasRef={canvasRef}
            sourceMeta={sourceMeta}
            isPlaying={isPlaying}
            isExporting={isExporting}
            exportProgress={exportProgress}
            currentTime={currentTime}
            duration={sourceMeta?.durationSeconds ?? 0}
            manualShield={manualShield}
            isShieldActive={isShieldActive}
            shieldReason={
              shieldReason ||
              (pendingStartSeconds !== null
                ? `DÉBUT SÉLECTIONNÉ À ${formatTimecode(pendingStartSeconds)}`
                : '')
            }
            pendingStartSeconds={pendingStartSeconds}
            segments={segments}
            config={config}
            studioError={studioError}
            onSelectFile={handleSelectFile}
            onTogglePlay={handleTogglePlay}
            onSeek={handleSeek}
            onToggleManualShield={() => setManualShield((prev) => !prev)}
            onMarkSegmentStart={handleMarkSegmentStart}
            onMarkSegmentEnd={handleMarkSegmentEnd}
            onQuickAddShield5s={handleQuickAddShield5s}
            onRemoveSegment={(id) => setSegments((prev) => prev.filter((s) => s.id !== id))}
            onStartExport={handleStartExport}
            onCancelExport={handleCancelExport}
            onUpdateConfig={(patch) => setConfig((prev) => ({ ...prev, ...patch }))}
          />
        </div>

        {activeSection === 'exports' && (
          <ExportsArchive
            exportsList={exportsList}
            onDeleteExport={handleDeleteExport}
            onGoToStudio={() => setActiveSection('studio')}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigation mobile"
        className="fixed bottom-0 left-0 right-0 z-30 grid h-14 grid-cols-3 border-t border-white/20 bg-[#050505]/95 backdrop-blur-md md:hidden"
      >
        <button
          type="button"
          onClick={() => setActiveSection('import')}
          className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 text-[11px] font-black transition-colors ${
            activeSection === 'import' ? 'bg-white text-black' : 'text-neutral-400'
          }`}
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>Galerie</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSection('studio')}
          className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 text-[11px] font-black transition-colors ${
            activeSection === 'studio' ? 'bg-white text-black' : 'text-neutral-400'
          }`}
        >
          <Sliders className="h-4 w-4" aria-hidden="true" />
          <span>Studio TV</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSection('exports')}
          className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 text-[11px] font-black transition-colors ${
            activeSection === 'exports' ? 'bg-white text-black' : 'text-neutral-400'
          }`}
        >
          <Film className="h-4 w-4" aria-hidden="true" />
          <span>{exportsList.length > 0 ? `Export (${exportsList.length})` : 'Export'}</span>
        </button>
      </nav>
    </div>
  );
}
