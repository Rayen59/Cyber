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
  VoiceTrackMeta,
} from './types/broadcast';
import {
  CYBER_SHIELD_IMG_SRC,
  HACKER_MASK_IMG_SRC,
  formatTimecode,
  renderBroadcastFrame,
} from './utils/canvasCompositor';
import { scheduleCyberIntroAudio } from './utils/cyberAudioSynth';
import {
  Mp4ExportController,
  createMp4ExportController,
  probeWebCodecsMp4Support,
} from './utils/mp4ExportEngine';

const DEFAULT_CONFIG: StudioConfig = {
  videoGrade: 'cyber-noir',
  horizontalMode: 'cinema-16-9',
  cinematicIntroEnabled: true,
  cinematicIntroSeconds: 4,
  cinematicIntroTagline: 'TRANSMISSION CHIFFRÉE · ACCÈS INITIALISÉ',
  introAudioEnabled: true,
  shieldStyle: 'cyber-crest',
  shieldHeadline: 'ACCÈS NON AUTORISÉ MASQUÉ',
  shieldSubline: 'SIGNAL PROTÉGÉ EN DIRECT · CYBER.MK',
  showRecCorner: true,
  bottomTickerText: '',
  keepOriginalAudio: true,
  voiceMode: 'original',
  voiceReplaceOriginal: true,
  voiceCyberFilter: false,
  voiceVolume: 1,
  fx: {
    glitchPulse: true,
    edgeTelemetry: true,
    matrixSides: true,
    scanBeam: true,
    cinemaGrain: true,
  },
};

const STORAGE_CONFIG_KEY = 'cyber_mk_gallery_studio_v3';

function makeDistortionCurve(amount = 28): Float32Array<ArrayBuffer> {
  const n = 256;
  const buffer = new ArrayBuffer(n * 4);
  const curve = new Float32Array(buffer);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

function pickSupportedRecorderMime(hasAudio: boolean): { mimeType: string; extension: string } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: '', extension: 'webm' };
  }
  const candidates = hasAudio
    ? [
        { mimeType: 'video/mp4;codecs=avc1.4d002a,mp4a.40.2', extension: 'mp4' },
        { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: 'mp4' },
        { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', extension: 'mp4' },
        { mimeType: 'video/mp4', extension: 'mp4' },
        { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm' },
        { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' },
        { mimeType: 'video/webm', extension: 'webm' },
      ]
    : [
        { mimeType: 'video/mp4;codecs=avc1.4d002a', extension: 'mp4' },
        { mimeType: 'video/mp4;codecs=avc1.42E01E', extension: 'mp4' },
        { mimeType: 'video/mp4;codecs=avc1', extension: 'mp4' },
        { mimeType: 'video/mp4', extension: 'mp4' },
        { mimeType: 'video/webm;codecs=vp8', extension: 'webm' },
        { mimeType: 'video/webm;codecs=vp9', extension: 'webm' },
        { mimeType: 'video/webm', extension: 'webm' },
      ];

  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: '', extension: 'webm' };
}

function pickSupportedAudioMime(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
  for (const m of list) {
    if (MediaRecorder.isTypeSupported(m)) return m;
  }
  return '';
}

function waitForMediaMetadata(
  mediaEl: HTMLMediaElement,
  isVideo: boolean,
  timeoutMs = 4000
): Promise<void> {
  if (
    mediaEl.readyState >= 1 &&
    (!isVideo ||
      ((mediaEl as HTMLVideoElement).videoWidth > 0 &&
        (mediaEl as HTMLVideoElement).videoHeight > 0))
  ) {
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
      reject(new Error('Impossible de lire les métadonnées média.'));
    };
    const cleanup = () => {
      mediaEl.removeEventListener('loadedmetadata', onSuccess);
      mediaEl.removeEventListener('loadeddata', onSuccess);
      mediaEl.removeEventListener('error', onError);
    };
    mediaEl.addEventListener('loadedmetadata', onSuccess);
    mediaEl.addEventListener('loadeddata', onSuccess);
    mediaEl.addEventListener('error', onError);
    window.setTimeout(onSuccess, timeoutMs);
  });
}

function seekMediaTo(mediaEl: HTMLMediaElement, targetSec: number): Promise<void> {
  return new Promise((resolve) => {
    if (Math.abs(mediaEl.currentTime - targetSec) < 0.04) {
      resolve();
      return;
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      mediaEl.removeEventListener('seeked', finish);
      resolve();
    };
    mediaEl.addEventListener('seeked', finish);
    mediaEl.currentTime = Math.max(0, targetSec);
    window.setTimeout(finish, 800);
  });
}

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('import');
  const [config, setConfig] = useState<StudioConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CONFIG_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_CONFIG,
          ...parsed,
          fx: { ...DEFAULT_CONFIG.fx, ...(parsed.fx || {}) },
        };
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_CONFIG;
  });

  const [sourceMeta, setSourceMeta] = useState<SourceVideoMeta | null>(null);
  const [voiceTrack, setVoiceTrack] = useState<VoiceTrackMeta | null>(null);
  const [isRecordingMic, setIsRecordingMic] = useState(false);
  const [micRecordSeconds, setMicRecordSeconds] = useState(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isPreviewingIntro, setIsPreviewingIntro] = useState(false);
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
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);

  const maskImgRef = useRef<HTMLImageElement | null>(null);
  const shieldImgRef = useRef<HTMLImageElement | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterMixRef = useRef<GainNode | null>(null);
  const videoGainRef = useRef<GainNode | null>(null);
  const voiceNormalGainRef = useRef<GainNode | null>(null);
  const voiceCyberGainRef = useRef<GainNode | null>(null);
  const voiceOutGainRef = useRef<GainNode | null>(null);
  const speakerGainRef = useRef<GainNode | null>(null);
  const exportDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);

  const micRecorderRef = useRef<MediaRecorder | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micChunksRef = useRef<Blob[]>([]);
  const micTimerRef = useRef<number | null>(null);
  const micStartMsRef = useRef<number>(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const mp4ControllerRef = useRef<Mp4ExportController | null>(null);
  const exportStartMsRef = useRef<number>(0);
  const recordedChunksRef = useRef<Blob[]>([]);
  const exportCancelledRef = useRef(false);
  const introTimerRef = useRef<number | null>(null);
  const stopIntroAudioRef = useRef<(() => void) | null>(null);

  const introPhaseRef = useRef<{ active: boolean; startedAt: number; durationMs: number }>({
    active: false,
    startedAt: 0,
    durationMs: 4000,
  });

  const configRef = useRef(config);
  const sourceMetaRef = useRef(sourceMeta);
  const voiceTrackRef = useRef(voiceTrack);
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
    const maskImg = new Image();
    maskImg.src = HACKER_MASK_IMG_SRC;
    maskImgRef.current = maskImg;

    const shieldImg = new Image();
    shieldImg.src = CYBER_SHIELD_IMG_SRC;
    shieldImgRef.current = shieldImg;
  }, []);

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
    voiceTrackRef.current = voiceTrack;
  }, [voiceTrack]);

  useEffect(() => {
    isExportingRef.current = isExporting;
  }, [isExporting]);

  useEffect(() => {
    manualShieldRef.current = manualShield;
  }, [manualShield]);

  useEffect(() => {
    segmentsRef.current = segments;
  }, [segments]);

  const applyAudioRoutingGains = useCallback((shieldNow: boolean) => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    const cfg = configRef.current;
    const now = ctx.currentTime;

    const isMutedAll = cfg.voiceMode === 'muted';
    const hasVoiceTrack = Boolean(voiceTrackRef.current);
    const playOriginal =
      !isMutedAll &&
      cfg.keepOriginalAudio &&
      !shieldNow &&
      !(cfg.voiceMode === 'voiceover' && hasVoiceTrack && cfg.voiceReplaceOriginal);

    const playVoiceover = !isMutedAll && cfg.voiceMode === 'voiceover' && hasVoiceTrack;

    if (videoGainRef.current) {
      videoGainRef.current.gain.setTargetAtTime(playOriginal ? 1 : 0, now, 0.015);
    }
    if (voiceOutGainRef.current) {
      voiceOutGainRef.current.gain.setTargetAtTime(playVoiceover ? cfg.voiceVolume : 0, now, 0.015);
    }
    if (voiceNormalGainRef.current && voiceCyberGainRef.current) {
      voiceNormalGainRef.current.gain.setTargetAtTime(cfg.voiceCyberFilter ? 0 : 1, now, 0.015);
      voiceCyberGainRef.current.gain.setTargetAtTime(cfg.voiceCyberFilter ? 1.55 : 0, now, 0.015);
    }
  }, []);

  const ensureAudioGraph = useCallback(async () => {
    const videoEl = sourceVideoRef.current;
    const voiceEl = voiceAudioRef.current;
    if (!videoEl || !voiceEl) return null;

    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      const ctx = new Ctx();

      const masterMix = ctx.createGain();
      const speakerGain = ctx.createGain();
      const exportDest = ctx.createMediaStreamDestination();

      masterMix.connect(speakerGain);
      speakerGain.connect(ctx.destination);
      masterMix.connect(exportDest);

      // Source Video branch
      const videoSource = ctx.createMediaElementSource(videoEl);
      const videoGain = ctx.createGain();
      videoSource.connect(videoGain);
      videoGain.connect(masterMix);

      // Voiceover branch (clean + cyber anonymous vocoder filter)
      const voiceSource = ctx.createMediaElementSource(voiceEl);
      const voiceNormalGain = ctx.createGain();
      const voiceCyberGain = ctx.createGain();
      const voiceOutGain = ctx.createGain();

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 920;
      bandpass.Q.value = 2.1;

      const shaper = ctx.createWaveShaper();
      shaper.curve = makeDistortionCurve(24);
      shaper.oversample = '2x';

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 2200;

      voiceSource.connect(voiceNormalGain);
      voiceNormalGain.connect(voiceOutGain);

      voiceSource.connect(bandpass);
      bandpass.connect(shaper);
      shaper.connect(lowpass);
      lowpass.connect(voiceCyberGain);
      voiceCyberGain.connect(voiceOutGain);

      voiceOutGain.connect(masterMix);

      audioCtxRef.current = ctx;
      masterMixRef.current = masterMix;
      videoGainRef.current = videoGain;
      voiceNormalGainRef.current = voiceNormalGain;
      voiceCyberGainRef.current = voiceCyberGain;
      voiceOutGainRef.current = voiceOutGain;
      speakerGainRef.current = speakerGain;
      exportDestRef.current = exportDest;
    }

    if (audioCtxRef.current.state === 'suspended') {
      await audioCtxRef.current.resume().catch(() => {});
    }

    applyAudioRoutingGains(manualShieldRef.current);
    return exportDestRef.current;
  }, [applyAudioRoutingGains]);

  useEffect(() => {
    applyAudioRoutingGains(isShieldActive);
  }, [config, voiceTrack, isShieldActive, applyAudioRoutingGains]);

  // Continuous 30fps horizontal 16:9 compositor loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let rafId = 0;
    let lastDraw = 0;

    const drawTick = () => {
      const now = performance.now();
      const videoEl = sourceVideoRef.current;
      const meta = sourceMetaRef.current;
      const cfg = configRef.current;
      const introState = introPhaseRef.current;

      let introProgress = 0;
      let displayTime = videoEl ? videoEl.currentTime : 0;

      if (introState.active) {
        const elapsedIntroMs = Math.max(0, now - introState.startedAt);
        introProgress = Math.min(1, elapsedIntroMs / Math.max(1000, introState.durationMs));
        displayTime = elapsedIntroMs / 1000;
      } else if (meta && cfg.cinematicIntroEnabled && isExportingRef.current) {
        displayTime = cfg.cinematicIntroSeconds + (videoEl ? videoEl.currentTime : 0);
      }

      const t = videoEl ? videoEl.currentTime : 0;
      const seg = segmentsRef.current.find((s) => t >= s.startSeconds && t <= s.endSeconds);
      const shieldNow = !introState.active && (manualShieldRef.current || Boolean(seg));

      if (lastShieldStateRef.current !== shieldNow) {
        transitionAlphaRef.current = 1;
        lastShieldStateRef.current = shieldNow;
        applyAudioRoutingGains(shieldNow);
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
        horizontalMode: cfg.horizontalMode,
        fx: cfg.fx,
        isExporting: isExportingRef.current,
        isIntroPhase: introState.active,
        introProgress,
        introTagline: cfg.cinematicIntroTagline,
        isShieldActive: shieldNow,
        shieldReason: reason,
        shieldStyle: cfg.shieldStyle,
        shieldHeadline: cfg.shieldHeadline,
        shieldSubline: cfg.shieldSubline,
        showRecCorner: cfg.showRecCorner,
        bottomTickerText: cfg.bottomTickerText,
        currentTimeSeconds: displayTime,
        tickMs: now,
        transitionAlpha: transitionAlphaRef.current,
        maskImage: maskImgRef.current,
        shieldImage: shieldImgRef.current,
      });

      if (isExportingRef.current && mp4ControllerRef.current) {
        mp4ControllerRef.current.pushVideoFrame(canvas, now - exportStartMsRef.current);
      }

      if (isExportingRef.current && meta) {
        const introSec = cfg.cinematicIntroEnabled ? cfg.cinematicIntroSeconds : 0;
        const totalSec = introSec + Math.max(0.1, meta.durationSeconds);
        const currentExportSec = introState.active
          ? Math.min(introSec, (now - introState.startedAt) / 1000)
          : introSec + (videoEl ? videoEl.currentTime : 0);
        setExportProgress(Math.min(99, (currentExportSec / totalSec) * 100));
      } else if (videoEl && meta && !introState.active) {
        setCurrentTime(videoEl.currentTime);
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
  }, [applyAudioRoutingGains]);

  const stopIntroPlayback = useCallback(() => {
    if (introTimerRef.current !== null) {
      window.clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
    }
    if (stopIntroAudioRef.current) {
      stopIntroAudioRef.current();
      stopIntroAudioRef.current = null;
    }
    introPhaseRef.current.active = false;
    setIsPreviewingIntro(false);
  }, []);

  const handleSelectFile = useCallback(
    async (file: File) => {
      setStudioError(null);
      stopIntroPlayback();
      const videoEl = sourceVideoRef.current;
      const voiceEl = voiceAudioRef.current;
      const canvas = canvasRef.current;
      if (!videoEl || !canvas) return;

      if (sourceMetaRef.current?.objectUrl) {
        URL.revokeObjectURL(sourceMetaRef.current.objectUrl);
      }

      const objectUrl = URL.createObjectURL(file);
      videoEl.pause();
      if (voiceEl) voiceEl.pause();
      videoEl.src = objectUrl;
      videoEl.muted = false;
      videoEl.load();

      try {
        await waitForMediaMetadata(videoEl, true);
        // Always output crisp 16:9 horizontal TV resolution
        const targetW = 1280;
        const targetH = 720;
        canvas.width = targetW;
        canvas.height = targetH;

        const durationSeconds = Number.isFinite(videoEl.duration) ? videoEl.duration : 0;
        await seekMediaTo(videoEl, Math.min(0.05, durationSeconds * 0.1));

        setSourceMeta({
          name: file.name,
          objectUrl,
          durationSeconds,
          width: targetW,
          height: targetH,
          sourceWidth: videoEl.videoWidth || targetW,
          sourceHeight: videoEl.videoHeight || targetH,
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
    },
    [stopIntroPlayback]
  );

  const loadVoiceFromBlob = useCallback(async (blob: Blob, name: string, source: 'mic' | 'file', fallbackSec = 0) => {
    const voiceEl = voiceAudioRef.current;
    if (!voiceEl) return;

    if (voiceTrackRef.current?.objectUrl) {
      URL.revokeObjectURL(voiceTrackRef.current.objectUrl);
    }

    const url = URL.createObjectURL(blob);
    voiceEl.pause();
    voiceEl.src = url;
    voiceEl.load();

    await waitForMediaMetadata(voiceEl, false, 2500).catch(() => {});
    const dur =
      Number.isFinite(voiceEl.duration) && voiceEl.duration > 0 ? voiceEl.duration : fallbackSec;

    setVoiceTrack({
      name,
      objectUrl: url,
      durationSeconds: dur,
      source,
    });
    setConfig((prev) => ({
      ...prev,
      voiceMode: 'voiceover',
      keepOriginalAudio: true,
    }));
  }, []);

  const handleSelectVoiceFile = useCallback(
    async (file: File) => {
      setStudioError(null);
      try {
        await loadVoiceFromBlob(file, file.name, 'file');
      } catch {
        setStudioError("Impossible de charger ce fichier audio. Utilisez MP3, WAV ou M4A.");
      }
    },
    [loadVoiceFromBlob]
  );

  const handleStartMicRecord = useCallback(async () => {
    setStudioError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setStudioError("Le micro n'est pas supporté sur ce navigateur. Importez un fichier audio à la place.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      micStreamRef.current = stream;
      micChunksRef.current = [];

      const mime = pickSupportedAudioMime();
      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      micRecorderRef.current = rec;
      micStartMsRef.current = Date.now();
      setMicRecordSeconds(0);
      setIsRecordingMic(true);

      rec.ondataavailable = (evt) => {
        if (evt.data && evt.data.size > 0) {
          micChunksRef.current.push(evt.data);
        }
      };

      rec.onstop = async () => {
        if (micTimerRef.current !== null) {
          window.clearInterval(micTimerRef.current);
          micTimerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        micStreamRef.current = null;
        setIsRecordingMic(false);

        const elapsed = Math.max(0.5, (Date.now() - micStartMsRef.current) / 1000);
        const type = micChunksRef.current[0]?.type || mime || 'audio/webm';
        const blob = new Blob(micChunksRef.current, { type });
        if (blob.size > 0) {
          await loadVoiceFromBlob(blob, `Ma voix (${formatTimecode(elapsed)})`, 'mic', elapsed);
        }
      };

      micTimerRef.current = window.setInterval(() => {
        setMicRecordSeconds(Math.floor((Date.now() - micStartMsRef.current) / 1000));
      }, 250);

      rec.start(250);
    } catch {
      setIsRecordingMic(false);
      setStudioError("Accès au micro refusé. Autorisez le microphone ou importez un fichier voix.");
    }
  }, [loadVoiceFromBlob]);

  const handleStopMicRecord = useCallback(() => {
    const rec = micRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    }
  }, []);

  const handleRemoveVoiceTrack = useCallback(() => {
    const voiceEl = voiceAudioRef.current;
    if (voiceEl) {
      voiceEl.pause();
      voiceEl.removeAttribute('src');
      voiceEl.load();
    }
    if (voiceTrackRef.current?.objectUrl) {
      URL.revokeObjectURL(voiceTrackRef.current.objectUrl);
    }
    setVoiceTrack(null);
    setConfig((prev) => ({
      ...prev,
      voiceMode: prev.voiceMode === 'voiceover' ? 'original' : prev.voiceMode,
    }));
  }, []);

  const syncVoicePlayback = useCallback(async (targetSec: number, shouldPlay: boolean) => {
    const voiceEl = voiceAudioRef.current;
    const track = voiceTrackRef.current;
    if (!voiceEl || !track) return;

    if (!shouldPlay || configRef.current.voiceMode !== 'voiceover') {
      voiceEl.pause();
      return;
    }

    if (track.durationSeconds > 0 && targetSec >= track.durationSeconds) {
      voiceEl.pause();
      return;
    }

    voiceEl.muted = false;
    await seekMediaTo(voiceEl, targetSec);
    await voiceEl.play().catch(() => {});
  }, []);

  const handlePreviewIntro = useCallback(async () => {
    if (isExportingRef.current) return;
    stopIntroPlayback();

    const videoEl = sourceVideoRef.current;
    const voiceEl = voiceAudioRef.current;
    if (videoEl) {
      videoEl.pause();
      setIsPlaying(false);
    }
    if (voiceEl) voiceEl.pause();

    const introDurationSec = Math.max(2, configRef.current.cinematicIntroSeconds);
    introPhaseRef.current = {
      active: true,
      startedAt: performance.now(),
      durationMs: introDurationSec * 1000,
    };
    setIsPreviewingIntro(true);
    setActiveSection('studio');

    if (configRef.current.introAudioEnabled && configRef.current.voiceMode !== 'muted') {
      try {
        await ensureAudioGraph();
        if (audioCtxRef.current && speakerGainRef.current) {
          speakerGainRef.current.gain.setValueAtTime(1, audioCtxRef.current.currentTime);
          stopIntroAudioRef.current = scheduleCyberIntroAudio(
            audioCtxRef.current,
            audioCtxRef.current.destination,
            introDurationSec
          );
        }
      } catch {
        // Ignore audio preview restrictions
      }
    }

    introTimerRef.current = window.setTimeout(async () => {
      introPhaseRef.current.active = false;
      setIsPreviewingIntro(false);
      stopIntroAudioRef.current = null;

      if (videoEl && sourceMetaRef.current) {
        await seekMediaTo(videoEl, 0);
        await videoEl.play().catch(() => {});
        await syncVoicePlayback(0, true);
        setIsPlaying(true);
      }
    }, introDurationSec * 1000);
  }, [ensureAudioGraph, stopIntroPlayback, syncVoicePlayback]);

  const handleTogglePlay = useCallback(async () => {
    const videoEl = sourceVideoRef.current;
    const voiceEl = voiceAudioRef.current;
    if (!videoEl || !sourceMeta) return;
    stopIntroPlayback();

    if (videoEl.paused) {
      await ensureAudioGraph().catch(() => {});
      if (speakerGainRef.current && audioCtxRef.current) {
        speakerGainRef.current.gain.setValueAtTime(
          configRef.current.voiceMode === 'muted' ? 0 : 1,
          audioCtxRef.current.currentTime
        );
      }
      if (videoEl.currentTime >= (sourceMeta.durationSeconds || 0) - 0.1) {
        videoEl.currentTime = 0;
      }
      videoEl.muted = configRef.current.voiceMode === 'muted';
      await videoEl.play().catch(() => {});
      await syncVoicePlayback(videoEl.currentTime, true);
      setIsPlaying(true);
    } else {
      videoEl.pause();
      if (voiceEl) voiceEl.pause();
      setIsPlaying(false);
    }
  }, [ensureAudioGraph, sourceMeta, stopIntroPlayback, syncVoicePlayback]);

  const handleSeek = useCallback(
    (sec: number) => {
      stopIntroPlayback();
      const videoEl = sourceVideoRef.current;
      const voiceEl = voiceAudioRef.current;
      if (!videoEl) return;
      videoEl.currentTime = sec;
      if (voiceEl && voiceTrackRef.current) {
        voiceEl.currentTime = Math.min(sec, voiceTrackRef.current.durationSeconds || sec);
      }
      setCurrentTime(sec);
    },
    [stopIntroPlayback]
  );

  useEffect(() => {
    const videoEl = sourceVideoRef.current;
    const voiceEl = voiceAudioRef.current;
    if (!videoEl) return;
    const onEnded = () => {
      if (!isExportingRef.current) {
        if (voiceEl) voiceEl.pause();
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
    const safeEnd =
      end - start < 0.5 ? Math.min(sourceMeta?.durationSeconds ?? start + 2, start + 2) : end;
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
    const voiceEl = voiceAudioRef.current;
    const canvas = canvasRef.current;
    const meta = sourceMetaRef.current;
    if (!videoEl || !canvas || !meta) return;

    setStudioError(null);
    stopIntroPlayback();
    exportCancelledRef.current = false;

    let keepAliveOsc: OscillatorNode | null = null;
    let keepAliveGain: GainNode | null = null;

    try {
      const cfg = configRef.current;
      const isMutedAll = cfg.voiceMode === 'muted';
      const wantsAudioInOutput =
        !isMutedAll &&
        (cfg.keepOriginalAudio ||
          (cfg.voiceMode === 'voiceover' && Boolean(voiceTrackRef.current)) ||
          (cfg.cinematicIntroEnabled && cfg.introAudioEnabled));

      // Always initialize Web Audio graph during export so AAC audio track & keep-alive work reliably
      await ensureAudioGraph().catch(() => null);

      // Synchronously unlock both <video> and <audio> elements inside click gesture for mobile autoplay policy
      try {
        videoEl.muted = true;
        await videoEl.play();
        videoEl.pause();
      } catch {
        // Ignore unlock probe failure
      }
      if (voiceEl && voiceTrackRef.current && cfg.voiceMode === 'voiceover') {
        try {
          voiceEl.muted = true;
          await voiceEl.play();
          voiceEl.pause();
        } catch {
          // Ignore unlock probe failure
        }
      }

      setIsPlaying(false);
      setIsExporting(true);
      setExportProgress(0);

      canvas.width = 1280;
      canvas.height = 720;

      await seekMediaTo(videoEl, 0);
      if (voiceEl && voiceTrackRef.current) {
        await seekMediaTo(voiceEl, 0);
      }

      if (speakerGainRef.current && audioCtxRef.current) {
        speakerGainRef.current.gain.setValueAtTime(0, audioCtxRef.current.currentTime);
      }
      applyAudioRoutingGains(false);

      const sampleRate = audioCtxRef.current?.sampleRate || 48000;
      const webCodecsCaps = await probeWebCodecsMp4Support(1280, 720, sampleRate);
      const canUseWebCodecsMp4 =
        webCodecsCaps.supported &&
        webCodecsCaps.videoConfig !== null &&
        (!wantsAudioInOutput || webCodecsCaps.audioConfig !== null);

      const totalExportSec =
        (cfg.cinematicIntroEnabled ? cfg.cinematicIntroSeconds : 0) + meta.durationSeconds;

      let exportFinalized = false;

      const saveCompletedBlob = (blob: Blob, mime: string, ext: string) => {
        if (blob.size > 0) {
          const blobUrl = URL.createObjectURL(blob);
          setExportsList((prev) => [
            {
              id: `exp-${Date.now()}`,
              title: `${meta.name.replace(/\.[^.]+$/, '')} · CYBER.MK`,
              blobUrl,
              blob,
              mimeType: mime,
              extension: ext,
              durationSeconds: totalExportSec,
              sizeBytes: blob.size,
              width: 1280,
              height: 720,
              createdAt: Date.now(),
              shieldSegmentsCount: segmentsRef.current.length,
              hasCinematicIntro: cfg.cinematicIntroEnabled,
              grade: cfg.videoGrade,
              voiceMode: cfg.voiceMode,
            },
            ...prev,
          ]);
          setExportProgress(100);
          setActiveSection('exports');
        } else {
          setStudioError(
            "Le fichier généré était vide. Essayez avec une autre vidéo MP4 ou activez le mode « Masquer voix »."
          );
        }
      };

      const cleanupKeepAlive = () => {
        if (keepAliveOsc) {
          try {
            keepAliveOsc.stop();
            keepAliveOsc.disconnect();
          } catch {
            // Ignore
          }
          keepAliveOsc = null;
        }
        if (keepAliveGain) {
          try {
            keepAliveGain.disconnect();
          } catch {
            // Ignore
          }
          keepAliveGain = null;
        }
      };

      const finishUiState = () => {
        videoEl.removeEventListener('ended', onVideoEnded);
        videoEl.removeEventListener('timeupdate', onVideoTimeUpdate);
        if (voiceEl) voiceEl.pause();
        cleanupKeepAlive();
        stopIntroPlayback();
        setIsExporting(false);
        setIsPlaying(false);
        if (speakerGainRef.current && audioCtxRef.current) {
          speakerGainRef.current.gain.setValueAtTime(
            configRef.current.voiceMode === 'muted' ? 0 : 1,
            audioCtxRef.current.currentTime
          );
        }
      };

      let triggerStop: () => void = () => {};

      const onVideoEnded = () => {
        triggerStop();
      };

      const onVideoTimeUpdate = () => {
        if (
          !introPhaseRef.current.active &&
          meta.durationSeconds > 0 &&
          videoEl.currentTime >= meta.durationSeconds - 0.04 &&
          videoEl.ended
        ) {
          triggerStop();
        }
      };

      if (canUseWebCodecsMp4 && webCodecsCaps.videoConfig) {
        const controller = createMp4ExportController(
          1280,
          720,
          webCodecsCaps.videoConfig,
          webCodecsCaps.audioConfig
        );
        mp4ControllerRef.current = controller;
        exportStartMsRef.current = performance.now();

        if (controller.hasAudio && audioCtxRef.current && masterMixRef.current) {
          controller.startAudioCapture(audioCtxRef.current, masterMixRef.current);
        }

        triggerStop = async () => {
          if (exportFinalized) return;
          exportFinalized = true;
          mp4ControllerRef.current = null;
          const mp4Blob = await controller.finalize();
          finishUiState();
          if (!exportCancelledRef.current) {
            saveCompletedBlob(mp4Blob, 'video/mp4', 'mp4');
          }
        };
      } else {
        const canvasStream = canvas.captureStream(30);
        let hasAudioTrack = false;

        if (wantsAudioInOutput && audioCtxRef.current && exportDestRef.current) {
          try {
            keepAliveOsc = audioCtxRef.current.createOscillator();
            keepAliveGain = audioCtxRef.current.createGain();
            keepAliveGain.gain.setValueAtTime(0.00001, audioCtxRef.current.currentTime);
            keepAliveOsc.connect(keepAliveGain);
            keepAliveGain.connect(exportDestRef.current);
            keepAliveOsc.start();

            exportDestRef.current.stream.getAudioTracks().forEach((track) => {
              canvasStream.addTrack(track);
              hasAudioTrack = true;
            });
          } catch {
            hasAudioTrack = false;
          }
        }

        const { mimeType, extension } = pickSupportedRecorderMime(hasAudioTrack);
        recordedChunksRef.current = [];

        let recorder: MediaRecorder;
        try {
          const opts: MediaRecorderOptions = { videoBitsPerSecond: 2_800_000 };
          if (mimeType) opts.mimeType = mimeType;
          recorder = new MediaRecorder(canvasStream, opts);
        } catch {
          recorder = new MediaRecorder(canvasStream);
        }

        const usedMime = recorder.mimeType || mimeType || 'video/mp4';
        const usedExt = usedMime.includes('mp4') ? 'mp4' : extension;

        recorder.ondataavailable = (evt) => {
          if (evt.data && evt.data.size > 0) {
            recordedChunksRef.current.push(evt.data);
          }
        };

        recorder.onstop = () => {
          finishUiState();
          if (exportCancelledRef.current) return;
          const blobType = recordedChunksRef.current[0]?.type || usedMime;
          const blob = new Blob(recordedChunksRef.current, { type: blobType });
          const ext = blobType.includes('mp4') ? 'mp4' : usedExt;
          saveCompletedBlob(blob, blobType, ext);
        };

        recorderRef.current = recorder;
        recorder.start(500);

        triggerStop = () => {
          if (exportFinalized) return;
          exportFinalized = true;
          if (recorder.state !== 'inactive') {
            try {
              recorder.requestData();
            } catch {
              // Ignore
            }
            recorder.stop();
          }
        };
      }

      videoEl.addEventListener('ended', onVideoEnded);
      videoEl.addEventListener('timeupdate', onVideoTimeUpdate);

      const startSourceVideoPlayback = async () => {
        if (exportCancelledRef.current) return;
        const muteVideo = configRef.current.voiceMode === 'muted';
        videoEl.muted = muteVideo;
        try {
          await videoEl.play();
        } catch {
          videoEl.muted = true;
          await videoEl.play().catch(() => {});
        }

        if (
          voiceEl &&
          voiceTrackRef.current &&
          configRef.current.voiceMode === 'voiceover'
        ) {
          voiceEl.muted = false;
          await seekMediaTo(voiceEl, 0);
          await voiceEl.play().catch(() => {});
        }
        setIsPlaying(true);
      };

      if (cfg.cinematicIntroEnabled) {
        const introSec = Math.max(2, cfg.cinematicIntroSeconds);
        introPhaseRef.current = {
          active: true,
          startedAt: performance.now(),
          durationMs: introSec * 1000,
        };

        if (
          !isMutedAll &&
          cfg.introAudioEnabled &&
          audioCtxRef.current &&
          masterMixRef.current
        ) {
          stopIntroAudioRef.current = scheduleCyberIntroAudio(
            audioCtxRef.current,
            masterMixRef.current,
            introSec
          );
        }

        introTimerRef.current = window.setTimeout(async () => {
          if (exportCancelledRef.current) return;
          introPhaseRef.current.active = false;
          stopIntroAudioRef.current = null;
          await startSourceVideoPlayback();
        }, introSec * 1000);
      } else {
        await startSourceVideoPlayback();
      }
    } catch {
      if (mp4ControllerRef.current) {
        mp4ControllerRef.current.abort();
        mp4ControllerRef.current = null;
      }
      stopIntroPlayback();
      setIsExporting(false);
      setIsPlaying(false);
      setStudioError("La transformation vidéo a échoué sur ce navigateur. Vérifiez le format du fichier.");
    }
  }, [applyAudioRoutingGains, ensureAudioGraph, stopIntroPlayback]);

  const handleCancelExport = () => {
    exportCancelledRef.current = true;
    stopIntroPlayback();
    const videoEl = sourceVideoRef.current;
    const voiceEl = voiceAudioRef.current;
    if (videoEl) videoEl.pause();
    if (voiceEl) voiceEl.pause();
    if (mp4ControllerRef.current) {
      mp4ControllerRef.current.abort();
      mp4ControllerRef.current = null;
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
    <div className="min-h-dvh pb-20 text-white md:pb-12">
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

      {/* Offscreen active media decoders */}
      <video
        ref={sourceVideoRef}
        playsInline
        preload="auto"
        className="pointer-events-none fixed left-0 top-0 -z-50 h-px w-px opacity-[0.001]"
      />
      <audio ref={voiceAudioRef} preload="auto" className="hidden" />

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
            voiceTrack={voiceTrack}
            isRecordingMic={isRecordingMic}
            micRecordSeconds={micRecordSeconds}
            isPlaying={isPlaying}
            isPreviewingIntro={isPreviewingIntro}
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
            onSelectVoiceFile={handleSelectVoiceFile}
            onStartMicRecord={handleStartMicRecord}
            onStopMicRecord={handleStopMicRecord}
            onRemoveVoiceTrack={handleRemoveVoiceTrack}
            onTogglePlay={handleTogglePlay}
            onPreviewIntro={handlePreviewIntro}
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
