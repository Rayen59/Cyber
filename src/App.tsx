import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppWindow, Check, Film, MonitorPlay, Tv, X } from 'lucide-react';
import { AppSelectorPanel } from './components/AppSelectorPanel';
import { BroadcastMonitor } from './components/BroadcastMonitor';
import { RecordingsArchive } from './components/RecordingsArchive';
import { ActiveSection, TopBar } from './components/TopBar';
import {
  AuthorizedApp,
  BroadcastConfig,
  GuardEvent,
  RecordingClip,
} from './types/broadcast';
import { renderBroadcastFrame } from './utils/canvasCompositor';

const DEFAULT_APPS: AuthorizedApp[] = [
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    category: 'social',
    keywords: ['whatsapp'],
    enabled: true,
  },
  {
    id: 'youtube',
    name: 'YouTube',
    category: 'media',
    keywords: ['youtube'],
    enabled: true,
  },
  {
    id: 'instagram',
    name: 'Instagram',
    category: 'social',
    keywords: ['instagram'],
    enabled: false,
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    category: 'social',
    keywords: ['tiktok'],
    enabled: false,
  },
  {
    id: 'terminal',
    name: 'Terminal',
    category: 'dev',
    keywords: ['terminal', 'bash', 'zsh', 'powershell', 'cmd', 'console'],
    enabled: true,
  },
  {
    id: 'code',
    name: 'Éditeur de Code',
    category: 'dev',
    keywords: ['vscode', 'visual studio', 'code', 'cursor', 'neovim'],
    enabled: true,
  },
  {
    id: 'notes',
    name: 'Notes & Documents',
    category: 'system',
    keywords: ['notes', 'notion', 'docs', 'word', 'bloc-notes'],
    enabled: false,
  },
  {
    id: 'discord',
    name: 'Discord',
    category: 'social',
    keywords: ['discord'],
    enabled: false,
  },
  {
    id: 'games',
    name: 'Jeux & Streaming',
    category: 'media',
    keywords: ['game', 'jeu', 'twitch', 'kick'],
    enabled: false,
  },
];

const DEFAULT_CONFIG: BroadcastConfig = {
  shieldStyle: 'cyber-crest',
  shieldHeadline: 'ACCÈS NON AUTORISÉ MASQUÉ',
  shieldSubline: 'SIGNAL PROTÉGÉ EN DIRECT · DIFFUSION CONTINUE',
  showRecCorner: true,
  autoShieldOnTabLeave: false,
  autoShieldOnWindowMismatch: true,
  includeMicAudio: false,
};

const STORAGE_APPS_KEY = 'cyber_mk_authorized_apps_v1';
const STORAGE_CONFIG_KEY = 'cyber_mk_config_v1';

const GENERIC_SCREEN_LABELS = [
  'screen',
  'entire screen',
  'écran',
  'ecran',
  'display',
  'monitor',
  'window:',
  'screen:',
  'tab:',
  'browser',
];

function pickSupportedRecorderMime(): { mimeType: string; extension: string } {
  const candidates = [
    { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', extension: 'mp4' },
    { mimeType: 'video/mp4', extension: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm' },
    { mimeType: 'video/webm', extension: 'webm' },
  ];
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: '', extension: 'webm' };
  }
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: '', extension: 'webm' };
}

function isGenericScreenLabel(label: string): boolean {
  const lower = label.trim().toLowerCase();
  if (!lower) return true;
  if (/^(screen|window|display)[:\s-]*\d*/i.test(lower)) return true;
  return GENERIC_SCREEN_LABELS.some((g) => lower === g || lower.startsWith(`${g} `));
}

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('monitor');

  const [apps, setApps] = useState<AuthorizedApp[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_APPS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_APPS;
  });

  const [config, setConfig] = useState<BroadcastConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CONFIG_KEY);
      if (saved) {
        return { ...DEFAULT_CONFIG, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_CONFIG;
  });

  const [isPreShareModalOpen, setIsPreShareModalOpen] = useState(false);
  const [hasConfirmedAppsInSession, setHasConfirmedAppsInSession] = useState(false);

  const [isLive, setIsLive] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [manualShield, setManualShield] = useState(false);
  const [autoShieldReason, setAutoShieldReason] = useState<string>('');
  const [activeTrackLabel, setActiveTrackLabel] = useState<string>('');
  const [resolution, setResolution] = useState<{ width: number; height: number }>({
    width: 1280,
    height: 720,
  });
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [guardEvents, setGuardEvents] = useState<GuardEvent[]>([]);
  const [recordings, setRecordings] = useState<RecordingClip[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceVideoRef = useRef<HTMLVideoElement | null>(null);
  const pipVideoRef = useRef<HTMLVideoElement | null>(null);

  const displayStreamRef = useRef<MediaStream | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const isLiveRef = useRef(isLive);
  const isRecordingRef = useRef(isRecording);
  const isPausedRef = useRef(isPaused);
  const shieldActiveRef = useRef(false);
  const shieldReasonRef = useRef('');
  const configRef = useRef(config);
  const elapsedRef = useRef(elapsedSeconds);
  const transitionAlphaRef = useRef(0);
  const shieldCountRef = useRef(0);
  const recordingMetaRef = useRef<{
    width: number;
    height: number;
    mimeType: string;
    extension: string;
    appsCount: number;
  }>({
    width: 1280,
    height: 720,
    mimeType: 'video/webm',
    extension: 'webm',
    appsCount: 0,
  });

  const isShieldActive = manualShield || autoShieldReason.length > 0;
  const activeShieldReason = manualShield
    ? 'BOUCLIER MANUEL ACTIVÉ · CONTENU PRIVÉ MASQUÉ'
    : autoShieldReason;

  useEffect(() => {
    isLiveRef.current = isLive;
  }, [isLive]);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    if (shieldActiveRef.current !== isShieldActive) {
      transitionAlphaRef.current = 1;
      if (isLiveRef.current && isShieldActive) {
        shieldCountRef.current += 1;
      }
    }
    shieldActiveRef.current = isShieldActive;
    shieldReasonRef.current = activeShieldReason;
  }, [isShieldActive, activeShieldReason]);

  useEffect(() => {
    configRef.current = config;
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage errors
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_APPS_KEY, JSON.stringify(apps));
    } catch {
      // Ignore storage errors
    }
  }, [apps]);

  useEffect(() => {
    elapsedRef.current = elapsedSeconds;
  }, [elapsedSeconds]);

  const appendGuardEvent = useCallback(
    (type: GuardEvent['type'], reason: string) => {
      setGuardEvents((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: Date.now(),
          elapsedSeconds: elapsedRef.current,
          type,
          reason,
        },
        ...prev,
      ]);
    },
    []
  );

  // Elapsed continuous recording timer
  useEffect(() => {
    if (!isLive || isPaused) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isLive, isPaused]);

  // Continuous 30fps compositor loop (uses rAF when active + interval fallback when backgrounded)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = resolution.width;
    canvas.height = resolution.height;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let rafId = 0;
    let lastDraw = 0;

    const drawTick = () => {
      const now = performance.now();
      if (transitionAlphaRef.current > 0) {
        transitionAlphaRef.current = Math.max(0, transitionAlphaRef.current - 0.08);
      }

      const cfg = configRef.current;
      renderBroadcastFrame({
        ctx,
        width: canvas.width,
        height: canvas.height,
        video: sourceVideoRef.current,
        isLive: isLiveRef.current,
        isRecording: isRecordingRef.current && !isPausedRef.current,
        isShieldActive: shieldActiveRef.current,
        shieldReason: shieldReasonRef.current,
        shieldStyle: cfg.shieldStyle,
        shieldHeadline: cfg.shieldHeadline,
        shieldSubline: cfg.shieldSubline,
        showRecCorner: cfg.showRecCorner,
        elapsedSeconds: elapsedRef.current,
        tickMs: now,
        transitionAlpha: transitionAlphaRef.current,
      });
      lastDraw = now;
    };

    const rafLoop = () => {
      if (!document.hidden) {
        drawTick();
      }
      rafId = window.requestAnimationFrame(rafLoop);
    };

    // Background heartbeat ensures continuous video stream even when user switches apps on phone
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
  }, [resolution]);

  // Auto-Shield: Tab / App Focus Leave Detection
  useEffect(() => {
    if (!isLive || !config.autoShieldOnTabLeave) {
      setAutoShieldReason((prev) =>
        prev.includes('ONGLET') ? '' : prev
      );
      return;
    }

    const handleVisibility = () => {
      if (document.hidden) {
        setAutoShieldReason('CHANGEMENT D\'ONGLET DÉTECTÉ · ÉCRAN MASQUÉ');
        appendGuardEvent('shield_engaged', 'Bouclier auto : sortie du panneau');
      } else {
        setAutoShieldReason('');
        appendGuardEvent('shield_released', 'Reprise : retour au panneau');
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [isLive, config.autoShieldOnTabLeave, appendGuardEvent]);

  // Auto-Shield: Check captured track label against authorized app list
  useEffect(() => {
    if (!isLive || !config.autoShieldOnWindowMismatch) {
      setAutoShieldReason((prev) =>
        prev.includes('NON AUTORISÉ') ? '' : prev
      );
      return;
    }

    const checkTrackLabel = () => {
      const videoTrack = displayStreamRef.current?.getVideoTracks()[0];
      if (!videoTrack) return;
      const label = videoTrack.label || '';
      setActiveTrackLabel(label);

      if (isGenericScreenLabel(label)) {
        setAutoShieldReason((prev) => (prev.includes('NON AUTORISÉ') ? '' : prev));
        return;
      }

      const enabledApps = apps.filter((a) => a.enabled);
      if (enabledApps.length === 0) {
        setAutoShieldReason('AUCUNE APPLICATION AUTORISÉE · ÉCRAN PROTÉGÉ');
        return;
      }

      const lowerLabel = label.toLowerCase();
      const isAllowed = enabledApps.some(
        (app) =>
          lowerLabel.includes(app.name.toLowerCase()) ||
          app.keywords.some((kw) => kw && lowerLabel.includes(kw.toLowerCase()))
      );

      if (!isAllowed) {
        setAutoShieldReason(`SITE OU APP NON AUTORISÉ : ${label.toUpperCase()}`);
      } else {
        setAutoShieldReason((prev) => (prev.includes('NON AUTORISÉ') ? '' : prev));
      }
    };

    checkTrackLabel();
    const interval = window.setInterval(checkTrackLabel, 700);
    return () => window.clearInterval(interval);
  }, [isLive, config.autoShieldOnWindowMismatch, apps]);

  // Keyboard shortcut: Spacebar to toggle Privacy Shield while on Monitor
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space' && isLive) {
        e.preventDefault();
        setManualShield((prev) => {
          const next = !prev;
          appendGuardEvent(
            next ? 'shield_engaged' : 'shield_released',
            next ? 'Bouclier activé (clavier)' : 'Bouclier désactivé (clavier)'
          );
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLive, appendGuardEvent]);

  const stopBroadcast = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      setIsRecording(false);
    }

    if (displayStreamRef.current) {
      displayStreamRef.current.getTracks().forEach((t) => t.stop());
      displayStreamRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    if (sourceVideoRef.current) {
      sourceVideoRef.current.srcObject = null;
    }
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture().catch(() => {});
    }

    setIsLive(false);
    setIsPaused(false);
    setManualShield(false);
    setAutoShieldReason('');
    setActiveTrackLabel('');
    appendGuardEvent('stopped', 'Fin de la diffusion & sauvegarde vidéo');
  }, [appendGuardEvent]);

  const startScreenShare = useCallback(async () => {
    setCaptureError(null);
    setIsPreShareModalOpen(false);
    setHasConfirmedAppsInSession(true);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      setCaptureError(
        "Le partage d'écran (getDisplayMedia) n'est pas pris en charge par ce navigateur. Utilisez Google Chrome sur Android ou un navigateur PC récent."
      );
      setActiveSection('monitor');
      return;
    }

    try {
      let displayStream: MediaStream;
      try {
        displayStream = await navigator.mediaDevices.getDisplayMedia({
          video: {
            frameRate: { ideal: 30, max: 30 },
          },
          audio: true,
        });
      } catch {
        // Fallback when mobile OS denies system audio alongside screen capture
        displayStream = await navigator.mediaDevices.getDisplayMedia({
          video: {
            frameRate: { ideal: 30, max: 30 },
          },
          audio: false,
        });
      }

      const videoTrack = displayStream.getVideoTracks()[0];
      if (!videoTrack) {
        throw new Error('Aucun flux vidéo détecté.');
      }

      const settings = videoTrack.getSettings();
      const srcW = settings.width || 1280;
      const srcH = settings.height || 720;
      // Normalize resolution (preserve portrait phone or landscape aspect, cap max side at 1280px for smooth mobile recording)
      const scale = Math.min(1, 1280 / Math.max(srcW, srcH));
      const targetW = Math.max(480, Math.round((srcW * scale) / 2) * 2);
      const targetH = Math.max(480, Math.round((srcH * scale) / 2) * 2);

      setResolution({ width: targetW, height: targetH });
      setActiveTrackLabel(videoTrack.label || '');

      const videoEl = sourceVideoRef.current;
      if (videoEl) {
        videoEl.srcObject = displayStream;
        await videoEl.play().catch(() => {});
      }

      displayStreamRef.current = displayStream;

      // Optional Microphone Audio Capture & Mixing
      let micStream: MediaStream | null = null;
      if (configRef.current.includeMicAudio && navigator.mediaDevices.getUserMedia) {
        try {
          micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          micStreamRef.current = micStream;
        } catch {
          micStream = null;
        }
      }

      // Prepare canvas stream + continuous MediaRecorder
      const canvas = canvasRef.current;
      if (!canvas) {
        throw new Error('Moniteur vidéo introuvable.');
      }
      canvas.width = targetW;
      canvas.height = targetH;

      const canvasStream = canvas.captureStream(30);
      const hasDisplayAudio = displayStream.getAudioTracks().length > 0;
      const hasMicAudio = (micStream?.getAudioTracks().length ?? 0) > 0;

      if (hasDisplayAudio || hasMicAudio) {
        const audioCtx = new AudioContext();
        await audioCtx.resume().catch(() => {});
        const destination = audioCtx.createMediaStreamDestination();

        if (hasDisplayAudio) {
          const sysSource = audioCtx.createMediaStreamSource(
            new MediaStream(displayStream.getAudioTracks())
          );
          sysSource.connect(destination);
        }
        if (hasMicAudio && micStream) {
          const micSource = audioCtx.createMediaStreamSource(micStream);
          micSource.connect(destination);
        }

        destination.stream.getAudioTracks().forEach((track) => {
          canvasStream.addTrack(track);
        });
        audioContextRef.current = audioCtx;
      }

      const { mimeType, extension } = pickSupportedRecorderMime();
      recordedChunksRef.current = [];
      shieldCountRef.current = 0;

      recordingMetaRef.current = {
        width: targetW,
        height: targetH,
        mimeType: mimeType || 'video/webm',
        extension,
        appsCount: apps.filter((a) => a.enabled).length,
      };

      const recorderOptions: MediaRecorderOptions = {
        videoBitsPerSecond: 4_500_000,
      };
      if (mimeType) {
        recorderOptions.mimeType = mimeType;
      }

      const recorder = new MediaRecorder(canvasStream, recorderOptions);
      recorder.ondataavailable = (evt) => {
        if (evt.data && evt.data.size > 0) {
          recordedChunksRef.current.push(evt.data);
        }
      };

      recorder.onstop = () => {
        const meta = recordingMetaRef.current;
        const blob = new Blob(recordedChunksRef.current, { type: meta.mimeType });
        if (blob.size > 0) {
          const blobUrl = URL.createObjectURL(blob);
          setRecordings((prev) => {
            const clip: RecordingClip = {
              id: `clip-${Date.now()}`,
              title: `CYBER.MK Live #${prev.length + 1}`,
              blobUrl,
              blob,
              mimeType: meta.mimeType,
              extension: meta.extension,
              durationSeconds: Math.max(1, elapsedRef.current),
              sizeBytes: blob.size,
              width: meta.width,
              height: meta.height,
              createdAt: Date.now(),
              shieldCount: shieldCountRef.current,
              authorizedAppsCount: meta.appsCount,
            };
            return [clip, ...prev];
          });
          setActiveSection('recordings');
        }
        setIsRecording(false);
      };

      recorder.start(1000);
      mediaRecorderRef.current = recorder;

      // Stop gracefully if user stops share from native phone/OS notification bar
      videoTrack.addEventListener('ended', () => {
        stopBroadcast();
      });

      setElapsedSeconds(0);
      setIsLive(true);
      setIsRecording(true);
      setIsPaused(false);
      setActiveSection('monitor');
      appendGuardEvent(
        'started',
        `Direct lancé · ${apps.filter((a) => a.enabled).length} app(s) autorisée(s)`
      );
    } catch (err) {
      const msg =
        err instanceof Error && err.name === 'NotAllowedError'
          ? "Autorisation de partage d'écran refusée ou annulée."
          : "Impossible de démarrer le partage d'écran. Vérifiez les permissions de votre appareil.";
      setCaptureError(msg);
      setActiveSection('monitor');
    }
  }, [apps, appendGuardEvent, stopBroadcast]);

  const handlePrimaryShareClick = () => {
    if (isLive) {
      stopBroadcast();
      return;
    }
    if (!hasConfirmedAppsInSession) {
      setIsPreShareModalOpen(true);
      return;
    }
    startScreenShare();
  };

  const handleTogglePause = () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;
    if (recorder.state === 'recording') {
      recorder.pause();
      setIsPaused(true);
    } else if (recorder.state === 'paused') {
      recorder.resume();
      setIsPaused(false);
    }
  };

  const handleToggleShield = () => {
    setManualShield((prev) => {
      const next = !prev;
      if (isLive) {
        appendGuardEvent(
          next ? 'shield_engaged' : 'shield_released',
          next ? 'Bouclier activé manuellement' : 'Bouclier désactivé manuellement'
        );
      }
      return next;
    });
  };

  const handleOpenPip = async () => {
    const canvas = canvasRef.current;
    const pipVideo = pipVideoRef.current;
    if (!canvas || !pipVideo) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        return;
      }
      const stream = canvas.captureStream(30);
      pipVideo.srcObject = stream;
      await pipVideo.play();
      if (pipVideo.requestPictureInPicture) {
        await pipVideo.requestPictureInPicture();
      }
    } catch {
      setCaptureError(
        "La fenêtre flottante (Picture-in-Picture) n'est pas prise en charge sur cet appareil."
      );
    }
  };

  const handleToggleApp = (id: string) => {
    setApps((prev) =>
      prev.map((app) => (app.id === id ? { ...app, enabled: !app.enabled } : app))
    );
  };

  const handleAddCustomApp = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    const keyword = clean.toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
    setApps((prev) => [
      {
        id: `custom-${Date.now()}`,
        name: clean,
        category: 'custom',
        keywords: [keyword],
        enabled: true,
      },
      ...prev,
    ]);
  };

  const handleRemoveCustomApp = (id: string) => {
    setApps((prev) => prev.filter((a) => a.id !== id));
  };

  const handleDeleteRecording = (id: string) => {
    setRecordings((prev) => {
      const target = prev.find((r) => r.id === id);
      if (target) {
        URL.revokeObjectURL(target.blobUrl);
      }
      return prev.filter((r) => r.id !== id);
    });
  };

  return (
    <div className="min-h-dvh bg-[#050505] pb-20 text-white md:pb-12">
      {/* Hidden video sinks for display capture & Picture-in-Picture */}
      <video ref={sourceVideoRef} muted playsInline className="hidden" />
      <video ref={pipVideoRef} muted playsInline className="hidden" />

      <TopBar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        isLive={isLive}
        recordingsCount={recordings.length}
        onPrimaryAction={handlePrimaryShareClick}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {activeSection === 'apps' && (
          <AppSelectorPanel
            apps={apps}
            config={config}
            isLive={isLive}
            onToggleApp={handleToggleApp}
            onAddCustomApp={handleAddCustomApp}
            onRemoveCustomApp={handleRemoveCustomApp}
            onSelectAll={() => setApps((prev) => prev.map((a) => ({ ...a, enabled: true })))}
            onClearAll={() => setApps((prev) => prev.map((a) => ({ ...a, enabled: false })))}
            onUpdateConfig={(patch) => setConfig((prev) => ({ ...prev, ...patch }))}
            onStartShare={startScreenShare}
          />
        )}

        {activeSection === 'monitor' && (
          <BroadcastMonitor
            canvasRef={canvasRef}
            isLive={isLive}
            isRecording={isRecording}
            isPaused={isPaused}
            isShieldActive={isShieldActive}
            shieldReason={activeShieldReason}
            activeTrackLabel={activeTrackLabel}
            resolution={resolution}
            elapsedSeconds={elapsedSeconds}
            config={config}
            guardEvents={guardEvents}
            captureError={captureError}
            onStartShare={handlePrimaryShareClick}
            onStopShare={stopBroadcast}
            onTogglePause={handleTogglePause}
            onToggleShield={handleToggleShield}
            onOpenPip={handleOpenPip}
            onUpdateConfig={(patch) => setConfig((prev) => ({ ...prev, ...patch }))}
            onEditApps={() => setActiveSection('apps')}
          />
        )}

        {activeSection === 'recordings' && (
          <RecordingsArchive
            recordings={recordings}
            onDeleteRecording={handleDeleteRecording}
            onGoToMonitor={() => setActiveSection('monitor')}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (keeps aggregate mobile sticky chrome <= 15%) */}
      <nav
        aria-label="Navigation mobile"
        className="fixed bottom-0 left-0 right-0 z-30 grid h-14 grid-cols-3 border-t border-white/20 bg-[#050505]/95 backdrop-blur-md md:hidden"
      >
        <button
          type="button"
          onClick={() => setActiveSection('apps')}
          className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 text-[11px] font-black transition-colors ${
            activeSection === 'apps' ? 'bg-white text-black' : 'text-neutral-400'
          }`}
        >
          <AppWindow className="h-4 w-4" aria-hidden="true" />
          <span>Applications</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSection('monitor')}
          className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 text-[11px] font-black transition-colors ${
            activeSection === 'monitor' ? 'bg-white text-black' : 'text-neutral-400'
          }`}
        >
          <Tv className="h-4 w-4" aria-hidden="true" />
          <span>Moniteur TV</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSection('recordings')}
          className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 text-[11px] font-black transition-colors ${
            activeSection === 'recordings' ? 'bg-white text-black' : 'text-neutral-400'
          }`}
        >
          <Film className="h-4 w-4" aria-hidden="true" />
          <span>{recordings.length > 0 ? `Vidéos (${recordings.length})` : 'Vidéos'}</span>
        </button>
      </nav>

      {/* Pre-Share Authorized App Selection Prompt */}
      {isPreShareModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pre-share-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <div className="w-full max-w-xl border border-white bg-[#080808] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4 border-b border-white/15 pb-4">
              <div>
                <p className="font-mono text-xs font-bold text-neutral-400">
                  CYBER.MK · AUTORISATIONS AVANT PARTAGE
                </p>
                <h2
                  id="pre-share-title"
                  className="mt-1 font-display text-xl font-black text-white sm:text-2xl"
                >
                  Quelles applications autorisez-vous dans le live ?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsPreShareModalOpen(false)}
                aria-label="Fermer"
                className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center border border-white/25 text-white hover:border-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-3 text-xs font-bold text-neutral-400 sm:text-sm">
              Cochez les applications qui apparaîtront en vidéo continue. Toute autre page ou application déclenchera l&apos;écran de protection CYBER.MK.
            </p>

            <div className="mt-4 grid max-h-[44vh] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3">
              {apps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => handleToggleApp(app.id)}
                  aria-pressed={app.enabled}
                  className={`flex min-h-[44px] cursor-pointer items-center gap-2 border px-3 py-2 text-left text-xs font-black transition-colors ${
                    app.enabled
                      ? 'border-white bg-white text-black'
                      : 'border-white/20 bg-black text-white hover:border-white/50'
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center border ${
                      app.enabled ? 'border-black bg-black text-white' : 'border-white/40'
                    }`}
                  >
                    {app.enabled && <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />}
                  </span>
                  <span className="truncate">{app.name}</span>
                </button>
              ))}
            </div>

            <div className="mt-5 flex flex-col gap-3 border-t border-white/15 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => {
                  setIsPreShareModalOpen(false);
                  setActiveSection('apps');
                }}
                className="min-h-[44px] cursor-pointer border border-white/25 bg-black px-4 py-2 text-xs font-bold text-white hover:border-white"
              >
                Ajouter d&apos;autres apps
              </button>

              <button
                type="button"
                onClick={startScreenShare}
                className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 bg-white px-5 py-2.5 font-display text-xs font-black uppercase tracking-wider text-black transition-colors hover:bg-neutral-200"
              >
                <MonitorPlay className="h-4 w-4" aria-hidden="true" />
                <span>Confirmer et partager l&apos;écran</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
