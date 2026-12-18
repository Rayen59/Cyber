import React, { useRef } from 'react';
import {
  Camera,
  Eye,
  EyeOff,
  Film,
  MonitorPlay,
  Pause,
  PictureInPicture2,
  Play,
  Shield,
  ShieldOff,
  Square,
  Tv,
} from 'lucide-react';
import { BroadcastConfig, GuardEvent, ShieldStyle } from '../types/broadcast';
import { formatTimecode } from '../utils/canvasCompositor';

export type CaptureMode = 'screen' | 'camera' | 'file' | 'standby';

interface BroadcastMonitorProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  isLive: boolean;
  captureMode: CaptureMode;
  supportsScreenShare: boolean;
  isRecording: boolean;
  isPaused: boolean;
  isShieldActive: boolean;
  shieldReason: string;
  activeTrackLabel: string;
  resolution: { width: number; height: number };
  elapsedSeconds: number;
  config: BroadcastConfig;
  guardEvents: GuardEvent[];
  captureError: string | null;
  onStartShare: () => void;
  onStartCamera: () => void;
  onStartVideoFile: (file: File) => void;
  onStopShare: () => void;
  onTogglePause: () => void;
  onToggleShield: () => void;
  onOpenPip: () => void;
  onUpdateConfig: (patch: Partial<BroadcastConfig>) => void;
  onEditApps: () => void;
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

export const BroadcastMonitor: React.FC<BroadcastMonitorProps> = ({
  canvasRef,
  isLive,
  captureMode,
  supportsScreenShare,
  isRecording,
  isPaused,
  isShieldActive,
  shieldReason,
  activeTrackLabel,
  resolution,
  elapsedSeconds,
  config,
  guardEvents,
  captureError,
  onStartShare,
  onStartCamera,
  onStartVideoFile,
  onStopShare,
  onTogglePause,
  onToggleShield,
  onOpenPip,
  onUpdateConfig,
  onEditApps,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isPortrait = resolution.height > resolution.width;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onStartVideoFile(file);
    }
    e.target.value = '';
  };

  return (
    <section className="space-y-6" aria-labelledby="monitor-heading">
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
            Étape 02 · Diffusion TV en direct et enregistrement continu
          </p>
          <h1
            id="monitor-heading"
            className="mt-1 font-display text-2xl font-black tracking-tight text-white sm:text-3xl"
            style={{ textWrap: 'balance' }}
          >
            Moniteur de diffusion CYBER.MK
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onEditApps}
            className="min-h-[44px] cursor-pointer whitespace-nowrap border border-white/25 bg-black px-4 py-2 text-xs font-bold text-white transition-colors hover:border-white"
          >
            Modifier les applications
          </button>
          {isLive && (
            <button
              type="button"
              onClick={onOpenPip}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap border border-white/25 bg-black px-4 py-2 text-xs font-bold text-white transition-colors hover:border-white"
            >
              <PictureInPicture2 className="h-4 w-4" aria-hidden="true" />
              <span>Fenêtre flottante</span>
            </button>
          )}
        </div>
      </div>

      {!supportsScreenShare && !isLive && (
        <div className="border border-white/30 bg-[#0B0B0B] p-4 font-mono text-xs font-bold text-neutral-200">
          Votre navigateur mobile ne permet pas le partage d&apos;écran web natif (limitation d&apos;Android Chrome). Utilisez{' '}
          <span className="text-white underline">Caméra en direct</span> ou{' '}
          <span className="text-white underline">Importer vidéo d&apos;écran</span> ci-dessous pour diffuser et enregistrer sur CYBER.MK, ou ouvrez le site sur PC (Chrome / Edge).
        </div>
      )}

      {captureError && (
        <div
          role="alert"
          className="border border-white bg-black p-4 font-mono text-xs font-bold text-white"
        >
          {captureError}
        </div>
      )}

      {/* Main Split: TV Chassis (left/center anchor) + Broadcast Deck (right) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Retro-Professional TV Monitor Chassis — 100% unobstructed interior */}
        <div className="lg:col-span-8">
          <div className="tv-chassis border border-white/25 p-3 sm:p-5">
            {/* External Top Bezel Readout (NEVER covers the video screen) */}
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
                  {isLive
                    ? isShieldActive
                      ? 'BOUCLIER ACTIF'
                      : isPaused
                        ? 'PAUSE'
                        : captureMode === 'camera'
                          ? 'CAMÉRA EN DIRECT'
                          : captureMode === 'file'
                            ? 'VIDÉO EN DIFFUSION'
                            : 'EN DIRECT'
                    : 'VEILLE'}
                </span>
              </div>

              <div className="flex items-center gap-3 tabular-nums text-neutral-300">
                <span>
                  {resolution.width}×{resolution.height}
                </span>
                <span aria-hidden="true" className="text-neutral-600">
                  ·
                </span>
                <span className="text-white">{formatTimecode(elapsedSeconds)}</span>
              </div>
            </div>

            {/* Unobstructed Video Canvas Viewport */}
            <div className="flex w-full items-center justify-center bg-black">
              <canvas
                ref={canvasRef}
                className={`block bg-black object-contain ${
                  isPortrait ? 'max-h-[70vh] w-auto max-w-full' : 'aspect-video w-full'
                }`}
              />
            </div>

            {/* External Bottom Bezel Hardware Strip */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-3">
              <div className="min-w-0 flex-1 font-mono text-xs font-bold text-neutral-400">
                <span className="block truncate">
                  {isLive
                    ? activeTrackLabel
                      ? `Source : ${activeTrackLabel}`
                      : 'Source active en direct'
                    : 'Aucune capture active · Écran 100 % dégagé au centre'}
                </span>
                {isLive && isShieldActive && shieldReason && (
                  <span className="mt-0.5 block truncate text-white">{shieldReason}</span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!isLive ? (
                  <>
                    <button
                      type="button"
                      onClick={onStartShare}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap bg-white px-4 py-2 font-display text-xs font-black uppercase tracking-wider text-black transition-colors hover:bg-neutral-200"
                    >
                      <MonitorPlay className="h-4 w-4" aria-hidden="true" />
                      <span>Partager l&apos;écran</span>
                    </button>
                    <button
                      type="button"
                      onClick={onStartCamera}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap border border-white/30 bg-black px-4 py-2 font-display text-xs font-black uppercase tracking-wider text-white transition-colors hover:border-white"
                    >
                      <Camera className="h-4 w-4" aria-hidden="true" />
                      <span>Caméra</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap border border-white/30 bg-black px-4 py-2 font-display text-xs font-black uppercase tracking-wider text-white transition-colors hover:border-white"
                    >
                      <Film className="h-4 w-4" aria-hidden="true" />
                      <span>Importer vidéo</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={onToggleShield}
                      className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap border px-4 py-2 font-display text-xs font-black uppercase tracking-wider transition-colors ${
                        isShieldActive
                          ? 'border-white bg-white text-black hover:bg-neutral-200'
                          : 'border-white bg-black text-white hover:bg-neutral-900'
                      }`}
                    >
                      {isShieldActive ? (
                        <>
                          <ShieldOff className="h-4 w-4" aria-hidden="true" />
                          <span>Désactiver Bouclier</span>
                        </>
                      ) : (
                        <>
                          <Shield className="h-4 w-4" aria-hidden="true" />
                          <span>Masquer (Site non autorisé)</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={onTogglePause}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap border border-white/25 bg-black px-4 py-2 text-xs font-bold text-white transition-colors hover:border-white"
                    >
                      {isPaused ? (
                        <>
                          <Play className="h-4 w-4" aria-hidden="true" />
                          <span>Reprendre</span>
                        </>
                      ) : (
                        <>
                          <Pause className="h-4 w-4" aria-hidden="true" />
                          <span>Pause</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={onStopShare}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap border border-white bg-white px-4 py-2 font-display text-xs font-black uppercase tracking-wider text-black transition-colors hover:bg-neutral-200"
                    >
                      <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                      <span>Terminer &amp; Sauvegarder</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Control Deck */}
        <div className="space-y-5 lg:col-span-4">
          {/* Instant Shield Preview & Style Picker */}
          <div className="border border-white/20 bg-[#0A0A0A] p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-base font-black text-white">
                Bouclier Site Non Autorisé
              </h2>
              <button
                type="button"
                onClick={onToggleShield}
                className={`min-h-[40px] cursor-pointer whitespace-nowrap border px-3 py-1.5 font-mono text-xs font-bold transition-colors ${
                  isShieldActive
                    ? 'border-white bg-white text-black'
                    : 'border-white/30 bg-black text-white hover:border-white'
                }`}
              >
                {isShieldActive ? 'ACTIF · TESTER' : 'TESTER / ACTIVER'}
              </button>
            </div>
            <p className="mt-1.5 text-xs font-bold text-neutral-400">
              Raccourci clavier : touche <span className="font-mono text-white">Espace</span> pour masquer ou afficher instantanément.
            </p>

            <div className="mt-4 space-y-2">
              {SHIELD_STYLES.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => onUpdateConfig({ shieldStyle: style.id })}
                  className={`flex min-h-[48px] w-full cursor-pointer flex-col justify-center border px-3.5 py-2.5 text-left transition-colors ${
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

            <div className="mt-4 space-y-3 border-t border-white/15 pt-4">
              <div>
                <label
                  htmlFor="shield-headline"
                  className="block font-mono text-xs font-bold text-neutral-400"
                >
                  Titre principal du bouclier
                </label>
                <input
                  id="shield-headline"
                  type="text"
                  value={config.shieldHeadline}
                  onChange={(e) => onUpdateConfig({ shieldHeadline: e.target.value })}
                  className="mt-1.5 min-h-[44px] w-full border border-white/25 bg-black px-3 py-2 font-display text-sm font-black text-white focus:border-white focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="shield-subline"
                  className="block font-mono text-xs font-bold text-neutral-400"
                >
                  Sous-titre technique
                </label>
                <input
                  id="shield-subline"
                  type="text"
                  value={config.shieldSubline}
                  onChange={(e) => onUpdateConfig({ shieldSubline: e.target.value })}
                  className="mt-1.5 min-h-[44px] w-full border border-white/25 bg-black px-3 py-2 font-mono text-xs font-bold text-white focus:border-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Broadcast Options */}
          <div className="border border-white/20 bg-[#0A0A0A] p-5 space-y-3">
            <h2 className="font-display text-base font-black text-white">
              Options de la chaîne
            </h2>

            <button
              type="button"
              onClick={() => onUpdateConfig({ showRecCorner: !config.showRecCorner })}
              className="flex min-h-[48px] w-full cursor-pointer items-center justify-between border border-white/15 bg-black px-4 py-2.5 text-left transition-colors hover:border-white/50"
            >
              <span className="flex items-center gap-2.5 text-xs font-bold text-white">
                {config.showRecCorner ? (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                )}
                <span>Compteur REC en haut à droite</span>
              </span>
              <span className="font-mono text-xs font-bold text-white">
                {config.showRecCorner ? 'OUI' : 'NON'}
              </span>
            </button>

            <button
              type="button"
              disabled={isLive}
              onClick={() => onUpdateConfig({ includeMicAudio: !config.includeMicAudio })}
              className="flex min-h-[48px] w-full cursor-pointer items-center justify-between border border-white/15 bg-black px-4 py-2.5 text-left transition-colors hover:border-white/50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="flex items-center gap-2.5 text-xs font-bold text-white">
                <span className="font-mono text-xs font-bold">{config.includeMicAudio ? 'MIC ON' : 'MIC OFF'}</span>
                <span>Enregistrer le microphone</span>
              </span>
              <span className="font-mono text-xs font-bold text-white">
                {config.includeMicAudio ? 'OUI' : 'NON'}
              </span>
            </button>

            <p className="font-mono text-xs font-bold text-neutral-400">
              {isRecording
                ? 'Enregistrement continu actif sur une seule piste vidéo.'
                : 'Le logo CYBER.MK blanc reste fixé dans le coin supérieur gauche.'}
            </p>
          </div>

          {/* Live Guard Event Log */}
          <div className="border border-white/20 bg-[#0A0A0A] p-5">
            <h2 className="font-display text-base font-black text-white">
              Journal de diffusion
            </h2>
            {guardEvents.length === 0 ? (
              <p className="mt-2 font-mono text-xs font-bold text-neutral-500">
                Aucun événement enregistré pour cette session.
              </p>
            ) : (
              <ul className="mt-3 max-h-44 space-y-2 overflow-y-auto pr-1 font-mono text-xs">
                {guardEvents.slice(0, 10).map((evt) => (
                  <li
                    key={evt.id}
                    className="flex items-baseline justify-between gap-3 border-b border-white/10 pb-2 text-neutral-300"
                  >
                    <span className="truncate font-bold text-white">{evt.reason}</span>
                    <span className="shrink-0 tabular-nums text-neutral-400">
                      {formatTimecode(evt.elapsedSeconds)}
                    </span>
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
