import React, { useRef } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  Pause,
  Play,
  Plus,
  Shield,
  ShieldOff,
  Trash2,
  Tv,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ShieldSegment,
  ShieldStyle,
  SourceVideoMeta,
  StudioConfig,
  VideoGradeMode,
} from '../types/broadcast';
import { formatTimecode } from '../utils/canvasCompositor';

interface VideoStudioMonitorProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  sourceMeta: SourceVideoMeta | null;
  isPlaying: boolean;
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
  onTogglePlay: () => void;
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
    desc: 'Bouclier hexagonal et anneaux radar',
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
  { id: 'bw-contrast', label: 'Noir & Blanc' },
  { id: 'retro-crt', label: 'TV Rétro' },
  { id: 'original', label: 'Original' },
];

export const VideoStudioMonitor: React.FC<VideoStudioMonitorProps> = ({
  canvasRef,
  sourceMeta,
  isPlaying,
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
  onTogglePlay,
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
  const isPortrait = sourceMeta ? sourceMeta.height > sourceMeta.width : false;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelectFile(file);
    }
    e.target.value = '';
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

      {/* Header row outside TV frame */}
      <div className="flex flex-col gap-4 border-b border-white/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-bold text-neutral-400">
            Étape 02 · Transformation du design &amp; montage TV CYBER.MK
          </p>
          <h1
            id="studio-heading"
            className="mt-1 font-display text-2xl font-black tracking-tight text-white sm:text-3xl"
            style={{ textWrap: 'balance' }}
          >
            Studio TV CYBER.MK
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={isExporting}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap border border-white/25 bg-black px-4 py-2 text-xs font-bold text-white transition-colors hover:border-white disabled:opacity-50"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{sourceMeta ? 'Changer de vidéo' : 'Importer depuis la galerie'}</span>
          </button>

          {sourceMeta && !isExporting && (
            <button
              type="button"
              onClick={onStartExport}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap bg-white px-5 py-2 font-display text-xs font-black uppercase tracking-wider text-black transition-colors hover:bg-neutral-200"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Transformer &amp; Créer la vidéo</span>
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
                Transformation de la vidéo en cours...
              </p>
              <p className="mt-0.5 font-mono text-xs font-bold text-neutral-400">
                Ne fermez pas cet onglet pendant le rendu ({Math.round(exportProgress)} %)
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

      {/* Main Split: TV Chassis (left) + Design & Shield Controls (right) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="tv-chassis border border-white/25 p-3 sm:p-5">
            {/* External Top Bezel Readout */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2.5 font-mono text-xs font-bold">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-white">
                  <Tv className="h-4 w-4" aria-hidden="true" />
                  <span>CANAL CYBER.MK</span>
                </span>
                <span aria-hidden="true" className="text-neutral-600">
                  ·
                </span>
                <span className="text-neutral-300">
                  {!sourceMeta
                    ? 'EN ATTENTE DE VIDÉO'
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
                {sourceMeta && (
                  <>
                    <span>
                      {sourceMeta.width}×{sourceMeta.height}
                    </span>
                    <span aria-hidden="true" className="text-neutral-600">
                      ·
                    </span>
                  </>
                )}
                <span className="text-white">
                  {formatTimecode(currentTime)} / {formatTimecode(duration)}
                </span>
              </div>
            </div>

            {/* Unobstructed Video Canvas Viewport */}
            <div className="flex w-full items-center justify-center bg-black">
              <canvas
                ref={canvasRef}
                className={`block bg-black object-contain ${
                  isPortrait ? 'max-h-[68vh] w-auto max-w-full' : 'aspect-video w-full'
                }`}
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
                  {/* Visual map of shielded intervals along timeline */}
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
                  Importez une vidéo de votre galerie pour commencer la transformation.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 bg-white px-5 py-2 font-display text-xs font-black uppercase tracking-wider text-black hover:bg-neutral-200"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>Choisir dans la galerie</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Control Deck */}
        <div className="space-y-5 lg:col-span-4">
          {/* Visual Design Transform */}
          <div className="border border-white/20 bg-[#0A0A0A] p-5 space-y-4">
            <h2 className="font-display text-base font-black text-white">
              Design &amp; Style Vidéo
            </h2>

            <div className="grid grid-cols-3 gap-2">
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
                Texte en bas d&apos;écran (optionnel)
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

            <button
              type="button"
              disabled={isExporting}
              onClick={() => onUpdateConfig({ keepOriginalAudio: !config.keepOriginalAudio })}
              className="flex min-h-[44px] w-full cursor-pointer items-center justify-between border border-white/15 bg-black px-3.5 py-2 text-left transition-colors hover:border-white/50 disabled:opacity-50"
            >
              <span className="flex items-center gap-2 text-xs font-bold text-white">
                {config.keepOriginalAudio ? (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                )}
                <span>Garder le son d&apos;origine</span>
              </span>
              <span className="font-mono text-xs font-bold text-white">
                {config.keepOriginalAudio ? 'OUI' : 'NON'}
              </span>
            </button>
          </div>

          {/* Shield Style & Custom Text */}
          <div className="border border-white/20 bg-[#0A0A0A] p-5 space-y-3">
            <h2 className="font-display text-base font-black text-white">
              Bouclier Hacking (Zones masquées)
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

          {/* Masked Passages List */}
          <div className="border border-white/20 bg-[#0A0A0A] p-5">
            <h2 className="font-display text-base font-black text-white">
              Passages masqués ({segments.length})
            </h2>
            {segments.length === 0 ? (
              <p className="mt-2 font-mono text-xs font-bold text-neutral-500">
                Aucun passage masqué. Utilisez « Début masquage » ou « Masquer +5s ici » pour cacher un site ou moment sensible.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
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
          </div>
        </div>
      </div>
    </section>
  );
};
