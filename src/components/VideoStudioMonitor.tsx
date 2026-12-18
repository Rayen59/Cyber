import React, { useRef } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  Film,
  Maximize2,
  Mic,
  Pause,
  Play,
  Plus,
  Shield,
  ShieldOff,
  Sparkles,
  Square,
  Trash2,
  Tv,
  Upload,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import {
  HorizontalFramingMode,
  ShieldSegment,
  ShieldStyle,
  SourceVideoMeta,
  SpecialEffectsConfig,
  StudioConfig,
  VideoGradeMode,
  VoiceControlMode,
  VoiceTrackMeta,
} from '../types/broadcast';
import { formatTimecode } from '../utils/canvasCompositor';

interface VideoStudioMonitorProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  sourceMeta: SourceVideoMeta | null;
  voiceTrack: VoiceTrackMeta | null;
  isRecordingMic: boolean;
  micRecordSeconds: number;
  isPlaying: boolean;
  isPreviewingIntro: boolean;
  isExporting: boolean;
  exportProgress: number;
  currentTime: number;
  duration: number;
  manualShield: boolean;
  isShieldActive: boolean;
  shieldReason: string;
  pendingStartSeconds: number | null;
  segments: ShieldSegment[];
  config: StudioConfig;
  studioError: string | null;
  onSelectFile: (file: File) => void;
  onSelectVoiceFile: (file: File) => void;
  onStartMicRecord: () => void;
  onStopMicRecord: () => void;
  onRemoveVoiceTrack: () => void;
  onTogglePlay: () => void;
  onPreviewIntro: () => void;
  onSeek: (seconds: number) => void;
  onToggleManualShield: () => void;
  onMarkSegmentStart: () => void;
  onMarkSegmentEnd: () => void;
  onQuickAddShield5s: () => void;
  onRemoveSegment: (id: string) => void;
  onStartExport: () => void;
  onCancelExport: () => void;
  onUpdateConfig: (patch: Partial<StudioConfig>) => void;
}

const SHIELD_STYLES: { id: ShieldStyle; label: string; desc: string }[] = [
  {
    id: 'cyber-crest',
    label: 'Emblème Cyber',
    desc: 'Bouclier hexagonal, silhouette et anneaux radar',
  },
  {
    id: 'retro-testcard',
    label: 'Mire TV Rétro',
    desc: 'Mire de diffusion classique noir et blanc',
  },
  {
    id: 'crypt-terminal',
    label: 'Terminal Crypto',
    desc: 'Colonnes hexadécimales haute sécurité',
  },
];

const GRADE_OPTIONS: { id: VideoGradeMode; label: string }[] = [
  { id: 'cyber-noir', label: 'Cyber Noir' },
  { id: 'cyber-hud', label: 'Cyber HUD' },
  { id: 'retro-crt', label: 'TV Rétro' },
  { id: 'original', label: 'Original' },
];

const HORIZONTAL_OPTIONS: { id: HorizontalFramingMode; label: string }[] = [
  { id: 'cinema-16-9', label: 'TV 16:9 Cinéma' },
  { id: 'fill-16-9', label: 'Plein Écran 16:9' },
];

const VOICE_MODES: { id: VoiceControlMode; label: string }[] = [
  { id: 'original', label: 'Son vidéo' },
  { id: 'voiceover', label: 'Mettre voix' },
  { id: 'muted', label: 'Masquer voix' },
];

const FX_TOGGLES: { key: keyof SpecialEffectsConfig; label: string }[] = [
  { key: 'glitchPulse', label: 'Impulsions Glitch TV' },
  { key: 'scanBeam', label: 'Faisceau Radar Laser' },
  { key: 'edgeTelemetry', label: 'Télémétrie & Spectre' },
  { key: 'matrixSides', label: 'Pluie Matrix Latérale' },
  { key: 'cinemaGrain', label: 'Grain Cinéma Noir' },
];

export const VideoStudioMonitor: React.FC<VideoStudioMonitorProps> = ({
  canvasRef,
  sourceMeta,
  voiceTrack,
  isRecordingMic,
  micRecordSeconds,
  isPlaying,
  isPreviewingIntro,
  isExporting,
  exportProgress,
  currentTime,
  duration,
  manualShield,
  isShieldActive,
  shieldReason,
  pendingStartSeconds,
  segments,
  config,
  studioError,
  onSelectFile,
  onSelectVoiceFile,
  onStartMicRecord,
  onStopMicRecord,
  onRemoveVoiceTrack,
  onTogglePlay,
  onPreviewIntro,
  onSeek,
  onToggleManualShield,
  onMarkSegmentStart,
  onMarkSegmentEnd,
  onQuickAddShield5s,
  onRemoveSegment,
  onStartExport,
  onCancelExport,
  onUpdateConfig,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const voiceFileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onSelectFile(file);
    e.target.value = '';
  };

  const handleVoiceFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onSelectVoiceFile(file);
    e.target.value = '';
  };

  const toggleFx = (key: keyof SpecialEffectsConfig) => {
    onUpdateConfig({
      fx: {
        ...config.fx,
        [key]: !config.fx[key],
      },
    });
  };

  return (
    <section className="space-y-6" aria-labelledby="studio-heading">
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={voiceFileInputRef}
        type="file"
        accept="audio/*"
        onChange={handleVoiceFileChange}
        className="hidden"
      />

      {/* Header row outside TV frame */}
      <div className="flex flex-col gap-4 border-b border-white/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-bold text-neutral-400">
            Étape 02 · Format Horizontal 16:9 · Voix &amp; Effets Pro
          </p>
          <h1
            id="studio-heading"
            className="mt-1 font-display text-2xl font-black tracking-tight text-white sm:text-3xl"
            style={{ textWrap: 'balance' }}
          >
            Studio Cinématique CYBER.MK
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={isExporting}
            onClick={onPreviewIntro}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap border border-white/30 bg-black px-4 py-2 text-xs font-bold text-white transition-colors hover:border-white disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Lire l&apos;Intro ({config.cinematicIntroSeconds}s)</span>
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap border border-white/25 bg-black px-4 py-2 text-xs font-bold text-white transition-colors hover:border-white disabled:opacity-50"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{sourceMeta ? 'Changer de vidéo' : 'Importer vidéo'}</span>
          </button>

          {sourceMeta && !isExporting && (
            <button
              type="button"
              onClick={onStartExport}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap bg-white px-5 py-2 font-display text-xs font-black uppercase tracking-wider text-black transition-colors hover:bg-neutral-200"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Transformer &amp; Exporter</span>
            </button>
          )}
        </div>
      </div>

      {studioError && (
        <div
          role="alert"
          className="border border-white bg-black p-4 font-mono text-xs font-bold text-white"
        >
          {studioError}
        </div>
      )}

      {/* Export Progress Banner */}
      {isExporting && (
        <div className="border border-white bg-[#0A0A0A] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-display text-base font-black text-white">
                Transformation horizontale 16:9 CYBER.MK en cours...
              </p>
              <p className="mt-0.5 font-mono text-xs font-bold text-neutral-400">
                {config.cinematicIntroEnabled
                  ? `Intro Masque Hacker + effets pro (${Math.round(exportProgress)} %)`
                  : `Rendu vidéo 16:9 + effets pro (${Math.round(exportProgress)} %)`}
              </p>
            </div>
            <button
              type="button"
              onClick={onCancelExport}
              className="min-h-[44px] cursor-pointer border border-white/30 bg-black px-4 py-2 text-xs font-bold text-white hover:border-white"
            >
              Annuler
            </button>
          </div>
          <div className="mt-4 h-3 w-full border border-white/30 bg-black">
            <div
              className="h-full bg-white transition-all duration-150"
              style={{ width: `${Math.min(100, Math.max(2, exportProgress))}%` }}
            />
          </div>
        </div>
      )}

      {/* Main Split: Horizontal 16:9 TV Chassis (left) + Voice, FX & Design Controls (right) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="tv-chassis border border-white/30 p-3 sm:p-5">
            {/* External Top Bezel Readout */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2.5 font-mono text-xs font-bold">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-white">
                  <Tv className="h-4 w-4" aria-hidden="true" />
                  <span>CH-01 · 16:9 HORIZONTAL</span>
                </span>
                <span aria-hidden="true" className="text-neutral-600">
                  ·
                </span>
                <span className="text-neutral-300">
                  {isPreviewingIntro
                    ? 'INTRO MASQUE HACKER'
                    : !sourceMeta
                      ? 'PRÊT'
                      : isExporting
                        ? 'RENDU EN COURS'
                        : isShieldActive
                          ? 'BOUCLIER ACTIF'
                          : isPlaying
                            ? 'LECTURE'
                            : 'APERÇU'}
                </span>
              </div>

              <div className="flex items-center gap-3 tabular-nums text-neutral-300">
                <span>1280×720</span>
                <span aria-hidden="true" className="text-neutral-600">
                  ·
                </span>
                <span className="text-white">
                  {formatTimecode(currentTime)} / {formatTimecode(duration)}
                </span>
              </div>
            </div>

            {/* Always Horizontal 16:9 Video Canvas Viewport */}
            <div className="w-full overflow-hidden bg-black">
              <canvas
                ref={canvasRef}
                className="aspect-video block w-full bg-black object-contain"
              />
            </div>

            {/* Timeline Scrubber & Playback Controls */}
            {sourceMeta ? (
              <div className="mt-4 space-y-4 border-t border-white/15 pt-4">
                <div className="space-y-1.5">
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0.1, duration)}
                    step={0.1}
                    value={Math.min(currentTime, duration)}
                    disabled={isExporting}
                    onChange={(e) => onSeek(Number(e.target.value))}
                    aria-label="Position dans la vidéo"
                    className="h-3 w-full cursor-pointer accent-white disabled:cursor-not-allowed"
                  />
                  {duration > 0 && segments.length > 0 && (
                    <div className="relative h-2 w-full bg-white/10">
                      {segments.map((seg) => {
                        const leftPct = (seg.startSeconds / duration) * 100;
                        const widthPct = Math.max(
                          1.5,
                          ((seg.endSeconds - seg.startSeconds) / duration) * 100
                        );
                        return (
                          <div
                            key={seg.id}
                            title={`${seg.label} (${formatTimecode(seg.startSeconds)} → ${formatTimecode(seg.endSeconds)})`}
                            className="absolute top-0 h-full bg-white"
                            style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={onTogglePlay}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 border border-white bg-white px-4 py-2 font-display text-xs font-black uppercase tracking-wider text-black hover:bg-neutral-200 disabled:opacity-50"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="h-4 w-4" aria-hidden="true" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" aria-hidden="true" />
                          <span>Lire</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={onToggleManualShield}
                      className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 border px-4 py-2 font-display text-xs font-black uppercase tracking-wider transition-colors disabled:opacity-50 ${
                        manualShield
                          ? 'border-white bg-white text-black'
                          : 'border-white/30 bg-black text-white hover:border-white'
                      }`}
                    >
                      {manualShield ? (
                        <>
                          <ShieldOff className="h-4 w-4" aria-hidden="true" />
                          <span>Enlever Bouclier</span>
                        </>
                      ) : (
                        <>
                          <Shield className="h-4 w-4" aria-hidden="true" />
                          <span>Tester Bouclier</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Segment Shield Markers */}
                  <div className="flex flex-wrap items-center gap-2">
                    {pendingStartSeconds === null ? (
                      <button
                        type="button"
                        disabled={isExporting}
                        onClick={onMarkSegmentStart}
                        className="min-h-[44px] cursor-pointer border border-white/30 bg-black px-3.5 py-2 text-xs font-bold text-white hover:border-white disabled:opacity-50"
                      >
                        Début masquage ({formatTimecode(currentTime)})
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isExporting}
                        onClick={onMarkSegmentEnd}
                        className="min-h-[44px] cursor-pointer border border-white bg-white px-3.5 py-2 text-xs font-black text-black hover:bg-neutral-200 disabled:opacity-50"
                      >
                        Fin masquage ({formatTimecode(pendingStartSeconds)} →{' '}
                        {formatTimecode(currentTime)})
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={onQuickAddShield5s}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 border border-white/30 bg-black px-3.5 py-2 text-xs font-bold text-white hover:border-white disabled:opacity-50"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Masquer +5s ici</span>
                    </button>
                  </div>
                </div>

                {isShieldActive && shieldReason && (
                  <p className="font-mono text-xs font-bold text-neutral-300">{shieldReason}</p>
                )}
              </div>
            ) : (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4">
                <p className="font-mono text-xs font-bold text-neutral-400">
                  Affichage horizontal 16:9 activé. Importez une vidéo ou testez l&apos;intro cinématique.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onPreviewIntro}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 border border-white/30 bg-black px-4 py-2 font-display text-xs font-black uppercase tracking-wider text-white hover:border-white"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>Voir l&apos;Intro</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 bg-white px-5 py-2 font-display text-xs font-black uppercase tracking-wider text-black hover:bg-neutral-200"
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    <span>Choisir une vidéo</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Control Deck */}
        <div className="space-y-5 lg:col-span-4">
          {/* Voice & Audio Access Panel */}
          <div className="cyber-panel space-y-4 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-black text-white">
                Voix &amp; Audio Vidéo
              </h2>
              {config.voiceMode === 'muted' ? (
                <VolumeX className="h-4 w-4 text-neutral-400" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4 text-white" aria-hidden="true" />
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {VOICE_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  disabled={isExporting}
                  onClick={() =>
                    onUpdateConfig({
                      voiceMode: m.id,
                      keepOriginalAudio: m.id !== 'muted',
                    })
                  }
                  className={`min-h-[44px] cursor-pointer border px-2 py-2 text-xs font-black transition-colors disabled:opacity-50 ${
                    config.voiceMode === m.id
                      ? 'border-white bg-white text-black'
                      : 'border-white/20 bg-black text-white hover:border-white/50'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {config.voiceMode === 'muted' && (
              <p className="border border-white/15 bg-black p-3 font-mono text-xs font-bold text-neutral-300">
                Toute voix et tout son de la vidéo sont complètement masqués.
              </p>
            )}

            {config.voiceMode === 'voiceover' && (
              <div className="space-y-3 border-t border-white/15 pt-3">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {isRecordingMic ? (
                    <button
                      type="button"
                      onClick={handleStopMicRecordSafe(onStopMicRecord)}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 border border-white bg-white px-3 py-2 font-display text-xs font-black text-black"
                    >
                      <Square className="h-4 w-4 fill-black" aria-hidden="true" />
                      <span>Arrêter ({formatTimecode(micRecordSeconds)})</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={onStartMicRecord}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 border border-white/35 bg-black px-3 py-2 text-xs font-bold text-white hover:border-white disabled:opacity-50"
                    >
                      <Mic className="h-4 w-4" aria-hidden="true" />
                      <span>Enregistrer voix</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isExporting || isRecordingMic}
                    onClick={() => voiceFileInputRef.current?.click()}
                    className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 border border-white/35 bg-black px-3 py-2 text-xs font-bold text-white hover:border-white disabled:opacity-50"
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    <span>Importer audio</span>
                  </button>
                </div>

                {voiceTrack && (
                  <div className="flex items-center justify-between gap-2 border border-white/25 bg-black px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate font-display text-xs font-black text-white">
                        {voiceTrack.name}
                      </p>
                      <p className="font-mono text-xs font-bold text-neutral-400">
                        Durée : {formatTimecode(voiceTrack.durationSeconds)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={onRemoveVoiceTrack}
                      aria-label="Supprimer la voix ajoutée"
                      className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center text-neutral-400 hover:text-white"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() =>
                    onUpdateConfig({ voiceReplaceOriginal: !config.voiceReplaceOriginal })
                  }
                  className="flex min-h-[44px] w-full cursor-pointer items-center justify-between border border-white/15 bg-black px-3.5 py-2 text-left hover:border-white/50 disabled:opacity-50"
                >
                  <span className="text-xs font-bold text-white">
                    Masquer la voix d&apos;origine
                  </span>
                  <span className="font-mono text-xs font-bold text-white">
                    {config.voiceReplaceOriginal ? 'OUI' : 'MIXER'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => onUpdateConfig({ voiceCyberFilter: !config.voiceCyberFilter })}
                  className="flex min-h-[44px] w-full cursor-pointer items-center justify-between border border-white/15 bg-black px-3.5 py-2 text-left hover:border-white/50 disabled:opacity-50"
                >
                  <span className="text-xs font-bold text-white">Effet Voix Cyber Anonyme</span>
                  <span className="font-mono text-xs font-bold text-white">
                    {config.voiceCyberFilter ? 'ACTIF' : 'NORMAL'}
                  </span>
                </button>

                <div>
                  <div className="flex items-center justify-between font-mono text-xs font-bold text-neutral-400">
                    <span>Volume de la voix</span>
                    <span className="tabular-nums text-white">
                      {Math.round(config.voiceVolume * 100)} %
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1.5}
                    step={0.1}
                    value={config.voiceVolume}
                    disabled={isExporting}
                    onChange={(e) => onUpdateConfig({ voiceVolume: Number(e.target.value) })}
                    aria-label="Volume de la voix ajoutée"
                    className="mt-1.5 h-3 w-full cursor-pointer accent-white"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Special Pro Effects Panel */}
          <div className="cyber-panel space-y-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-black text-white">
                Effets Spéciaux Pro
              </h2>
              <Wand2 className="h-4 w-4 text-white" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              {FX_TOGGLES.map((item) => {
                const enabled = config.fx[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    disabled={isExporting}
                    onClick={() => toggleFx(item.key)}
                    className="flex min-h-[44px] w-full cursor-pointer items-center justify-between border border-white/15 bg-black px-3.5 py-2 text-left transition-colors hover:border-white/50 disabled:opacity-50"
                  >
                    <span className="text-xs font-bold text-white">{item.label}</span>
                    <span
                      className={`border px-2 py-0.5 font-mono text-xs font-bold ${
                        enabled
                          ? 'border-white bg-white text-black'
                          : 'border-white/25 bg-black text-neutral-400'
                      }`}
                    >
                      {enabled ? 'OUI' : 'NON'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Visual Design & Horizontal 16:9 Framing */}
          <div className="cyber-panel space-y-4 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-black text-white">
                Cadrage Horizontal &amp; Style
              </h2>
              <Maximize2 className="h-4 w-4 text-white" aria-hidden="true" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {HORIZONTAL_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isExporting}
                  onClick={() => onUpdateConfig({ horizontalMode: opt.id })}
                  className={`min-h-[44px] cursor-pointer border px-2 py-2 text-xs font-black transition-colors disabled:opacity-50 ${
                    config.horizontalMode === opt.id
                      ? 'border-white bg-white text-black'
                      : 'border-white/20 bg-black text-white hover:border-white/50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {GRADE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isExporting}
                  onClick={() => onUpdateConfig({ videoGrade: opt.id })}
                  className={`min-h-[44px] cursor-pointer border px-2 py-2 text-xs font-black transition-colors disabled:opacity-50 ${
                    config.videoGrade === opt.id
                      ? 'border-white bg-white text-black'
                      : 'border-white/20 bg-black text-white hover:border-white/50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div>
              <label
                htmlFor="bottom-ticker"
                className="block font-mono text-xs font-bold text-neutral-400"
              >
                Bandeau texte en bas (optionnel)
              </label>
              <input
                id="bottom-ticker"
                type="text"
                disabled={isExporting}
                value={config.bottomTickerText}
                onChange={(e) => onUpdateConfig({ bottomTickerText: e.target.value })}
                placeholder="Ex: CYBER.MK · DIFFUSION OFFICIELLE"
                className="mt-1.5 min-h-[44px] w-full border border-white/25 bg-black px-3 py-2 font-mono text-xs font-bold text-white placeholder:text-neutral-600 focus:border-white focus:outline-none disabled:opacity-50"
              />
            </div>

            <button
              type="button"
              disabled={isExporting}
              onClick={() => onUpdateConfig({ showRecCorner: !config.showRecCorner })}
              className="flex min-h-[44px] w-full cursor-pointer items-center justify-between border border-white/15 bg-black px-3.5 py-2 text-left transition-colors hover:border-white/50 disabled:opacity-50"
            >
              <span className="flex items-center gap-2 text-xs font-bold text-white">
                {config.showRecCorner ? (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                )}
                <span>Compteur REC haut-droite</span>
              </span>
              <span className="font-mono text-xs font-bold text-white">
                {config.showRecCorner ? 'OUI' : 'NON'}
              </span>
            </button>
          </div>

          {/* Cinematic Hacker Mask Intro Config */}
          <div className="cyber-panel space-y-3 p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-base font-black text-white">
                Intro Masque Hacker
              </h2>
              <button
                type="button"
                disabled={isExporting}
                onClick={() =>
                  onUpdateConfig({ cinematicIntroEnabled: !config.cinematicIntroEnabled })
                }
                className={`min-h-[38px] cursor-pointer border px-3 py-1 font-mono text-xs font-bold transition-colors ${
                  config.cinematicIntroEnabled
                    ? 'border-white bg-white text-black'
                    : 'border-white/30 bg-black text-white'
                }`}
              >
                {config.cinematicIntroEnabled ? 'OUI' : 'NON'}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[3, 4, 5].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  disabled={isExporting}
                  onClick={() => onUpdateConfig({ cinematicIntroSeconds: sec })}
                  className={`min-h-[40px] cursor-pointer border font-mono text-xs font-bold transition-colors ${
                    config.cinematicIntroSeconds === sec
                      ? 'border-white bg-white text-black'
                      : 'border-white/20 bg-black text-neutral-300 hover:border-white'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>

            <div>
              <label
                htmlFor="intro-tagline"
                className="block font-mono text-xs font-bold text-neutral-400"
              >
                Texte de l&apos;intro cinématique
              </label>
              <input
                id="intro-tagline"
                type="text"
                disabled={isExporting}
                value={config.cinematicIntroTagline}
                onChange={(e) => onUpdateConfig({ cinematicIntroTagline: e.target.value })}
                className="mt-1 min-h-[44px] w-full border border-white/25 bg-black px-3 py-2 font-mono text-xs font-bold text-white focus:border-white focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={isExporting}
              onClick={() => onUpdateConfig({ introAudioEnabled: !config.introAudioEnabled })}
              className="flex min-h-[44px] w-full cursor-pointer items-center justify-between border border-white/15 bg-black px-3.5 py-2 text-left transition-colors hover:border-white/50 disabled:opacity-50"
            >
              <span className="flex items-center gap-2 text-xs font-bold text-white">
                {config.introAudioEnabled ? (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                )}
                <span>Son cinématique d&apos;ambiance</span>
              </span>
              <span className="font-mono text-xs font-bold text-white">
                {config.introAudioEnabled ? 'OUI' : 'NON'}
              </span>
            </button>
          </div>

          {/* Shield Style & Masked Passages */}
          <div className="cyber-panel space-y-3 p-5">
            <h2 className="font-display text-base font-black text-white">
              Bouclier &amp; Passages Masqués ({segments.length})
            </h2>

            <div className="space-y-2">
              {SHIELD_STYLES.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  disabled={isExporting}
                  onClick={() => onUpdateConfig({ shieldStyle: style.id })}
                  className={`flex min-h-[48px] w-full cursor-pointer flex-col justify-center border px-3.5 py-2 text-left transition-colors disabled:opacity-50 ${
                    config.shieldStyle === style.id
                      ? 'border-white bg-white text-black'
                      : 'border-white/15 bg-black text-white hover:border-white/50'
                  }`}
                >
                  <span className="font-display text-sm font-black">{style.label}</span>
                  <span
                    className={`font-mono text-xs font-bold ${
                      config.shieldStyle === style.id ? 'text-neutral-700' : 'text-neutral-400'
                    }`}
                  >
                    {style.desc}
                  </span>
                </button>
              ))}
            </div>

            {segments.length > 0 && (
              <ul className="space-y-2 border-t border-white/15 pt-3">
                {segments.map((seg) => (
                  <li
                    key={seg.id}
                    className="flex items-center justify-between gap-2 border border-white/15 bg-black px-3 py-2"
                  >
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => onSeek(seg.startSeconds)}
                      className="min-w-0 flex-1 cursor-pointer text-left"
                    >
                      <span className="block truncate font-display text-xs font-black text-white">
                        {seg.label}
                      </span>
                      <span className="block font-mono text-xs font-bold tabular-nums text-neutral-400">
                        {formatTimecode(seg.startSeconds)} → {formatTimecode(seg.endSeconds)}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => onRemoveSegment(seg.id)}
                      aria-label={`Supprimer ${seg.label}`}
                      className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center text-neutral-400 hover:text-white disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="space-y-2.5 border-t border-white/15 pt-3">
              <div>
                <label
                  htmlFor="shield-headline"
                  className="block font-mono text-xs font-bold text-neutral-400"
                >
                  Titre du bouclier
                </label>
                <input
                  id="shield-headline"
                  type="text"
                  disabled={isExporting}
                  value={config.shieldHeadline}
                  onChange={(e) => onUpdateConfig({ shieldHeadline: e.target.value })}
                  className="mt-1 min-h-[44px] w-full border border-white/25 bg-black px-3 py-2 font-display text-xs font-black text-white focus:border-white focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="shield-subline"
                  className="block font-mono text-xs font-bold text-neutral-400"
                >
                  Sous-titre du bouclier
                </label>
                <input
                  id="shield-subline"
                  type="text"
                  disabled={isExporting}
                  value={config.shieldSubline}
                  onChange={(e) => onUpdateConfig({ shieldSubline: e.target.value })}
                  className="mt-1 min-h-[44px] w-full border border-white/25 bg-black px-3 py-2 font-mono text-xs font-bold text-white focus:border-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {sourceMeta && !isExporting && (
            <button
              type="button"
              onClick={onStartExport}
              className="flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 bg-white px-5 py-3 font-display text-sm font-black uppercase tracking-wider text-black transition-colors hover:bg-neutral-200"
            >
              <Film className="h-4 w-4" aria-hidden="true" />
              <span>Générer la vidéo 16:9 finale</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

function handleStopMicRecordSafe(fn: () => void) {
  return () => fn();
}
