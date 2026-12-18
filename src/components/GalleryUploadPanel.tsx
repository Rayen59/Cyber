import React, { useRef } from 'react';
import { Film, Mic, Sliders, Upload, VolumeX } from 'lucide-react';
import { SourceVideoMeta, StudioConfig, VideoGradeMode } from '../types/broadcast';
import {
  CYBER_SHIELD_IMG_SRC,
  HACKER_MASK_IMG_SRC,
  formatTimecode,
} from '../utils/canvasCompositor';

interface GalleryUploadPanelProps {
  sourceMeta: SourceVideoMeta | null;
  config: StudioConfig;
  onSelectFile: (file: File) => void;
  onUpdateConfig: (patch: Partial<StudioConfig>) => void;
  onOpenStudio: () => void;
}

const GRADE_PRESETS: { id: VideoGradeMode; title: string; desc: string }[] = [
  {
    id: 'cyber-noir',
    title: 'Cyber Noir & Blanc',
    desc: 'Contraste noir et blanc intense en format horizontal 16:9 avec logo CYBER.MK.',
  },
  {
    id: 'cyber-hud',
    title: 'Cadre Cyber HUD',
    desc: 'Télémétrie animée sur les bords sans jamais toucher le centre de la vidéo.',
  },
  {
    id: 'retro-crt',
    title: 'Télévision Rétro TV',
    desc: 'Ambiance tube cathodique monochrome rétro avec lignes fines et repères TV.',
  },
  {
    id: 'original',
    title: 'Couleurs Originales',
    desc: 'Conserve les couleurs exactes en format 16:9 avec effets spéciaux et logo blanc.',
  },
];

export const GalleryUploadPanel: React.FC<GalleryUploadPanelProps> = ({
  sourceMeta,
  config,
  onSelectFile,
  onUpdateConfig,
  onOpenStudio,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelectFile(file);
    }
    e.target.value = '';
  };

  return (
    <section className="space-y-8" aria-labelledby="gallery-heading">
      <input
        ref={inputRef}
        type="file"
        accept="video/*"
        onChange={handleChange}
        className="hidden"
      />

      {/* Cinematic Monochrome Hacker Mask Hero Banner */}
      <div className="relative overflow-hidden border border-white/25 bg-[#040404]">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="relative z-10 flex flex-col justify-between p-6 sm:p-10 lg:col-span-7">
            <div>
              <p className="font-mono text-xs font-bold text-neutral-400">
                Chaîne CYBER.MK · Format Horizontal 16:9 · Effets Spéciaux Pro
              </p>
              <h1
                id="gallery-heading"
                className="mt-3 font-display text-3xl font-black tracking-tight text-white sm:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                Studio Vidéo Horizontal 16:9, Voix &amp; Effets Cyber
              </h1>
              <p className="mt-4 max-w-xl text-sm font-bold leading-relaxed text-neutral-300 sm:text-base">
                Importez n&apos;importe quelle vidéo : elle passe automatiquement en format TV horizontal 16:9 avec l&apos;intro Masque Hacker, vos effets spéciaux et le contrôle complet de la voix (ajouter votre micro ou masquer toute voix).
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex min-h-[48px] cursor-pointer items-center gap-2.5 whitespace-nowrap bg-white px-6 py-3 font-display text-xs font-black uppercase tracking-wider text-black transition-colors hover:bg-neutral-200 sm:text-sm"
              >
                <Upload className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                <span>{sourceMeta ? 'Changer de vidéo' : 'Choisir dans la galerie'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenStudio}
                className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 whitespace-nowrap border border-white/40 bg-black/80 px-5 py-3 font-display text-xs font-black uppercase tracking-wider text-white transition-colors hover:border-white"
              >
                <Sliders className="h-4 w-4" aria-hidden="true" />
                <span>{sourceMeta ? 'Ouvrir le Studio TV' : 'Ouvrir le Studio 16:9'}</span>
              </button>
            </div>

            {sourceMeta && (
              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/15 pt-4 font-mono text-xs font-bold text-neutral-300">
                <Film className="h-4 w-4 text-white" aria-hidden="true" />
                <span className="text-white">{sourceMeta.name}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatTimecode(sourceMeta.durationSeconds)}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">1280×720 (16:9)</span>
              </div>
            )}
          </div>

          <div className="relative min-h-[240px] border-t border-white/15 bg-black lg:col-span-5 lg:min-h-[380px] lg:border-l lg:border-t-0">
            <img
              src={HACKER_MASK_IMG_SRC}
              alt="Masque hacker cinématique noir et blanc CYBER.MK"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040404] via-transparent to-[#040404]/40 lg:bg-gradient-to-r lg:from-[#040404] lg:via-transparent lg:to-transparent" />
            <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between font-mono text-xs font-bold text-white">
              <span>FORMAT TV 16:9 · {config.cinematicIntroSeconds}S</span>
              <span>MASQUE HACKER</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Audio Mode & Intro Controls */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="cyber-panel flex flex-col justify-between p-5">
          <div>
            <h2 className="font-display text-lg font-black text-white">
              Contrôle total des voix dans la vidéo
            </h2>
            <p className="mt-1 text-xs font-bold text-neutral-400">
              Gardez le son d&apos;origine, masquez toute voix sur l&apos;ensemble de la vidéo, ou ajoutez votre propre voix enregistrée dans le Studio TV.
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() =>
                onUpdateConfig({
                  voiceMode: config.voiceMode === 'muted' ? 'original' : 'muted',
                  keepOriginalAudio: config.voiceMode === 'muted',
                })
              }
              className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 border px-3 py-2 font-mono text-xs font-bold transition-colors ${
                config.voiceMode === 'muted'
                  ? 'border-white bg-white text-black'
                  : 'border-white/25 bg-black text-white hover:border-white'
              }`}
            >
              <VolumeX className="h-4 w-4" aria-hidden="true" />
              <span>{config.voiceMode === 'muted' ? 'VOIX MASQUÉES' : 'Masquer toute voix'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onUpdateConfig({ voiceMode: 'voiceover', keepOriginalAudio: true });
                onOpenStudio();
              }}
              className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 border px-3 py-2 font-mono text-xs font-bold transition-colors ${
                config.voiceMode === 'voiceover'
                  ? 'border-white bg-white text-black'
                  : 'border-white/25 bg-black text-white hover:border-white'
              }`}
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              <span>Mettre ma voix</span>
            </button>
          </div>
        </div>

        <div className="cyber-panel flex items-center gap-4 p-5">
          <img
            src={CYBER_SHIELD_IMG_SRC}
            alt="Emblème bouclier cyber noir et blanc"
            referrerPolicy="no-referrer"
            className="h-24 w-32 shrink-0 border border-white/20 object-cover"
          />
          <div>
            <h2 className="font-display text-lg font-black text-white">
              Intro Masque + Bouclier Pro
            </h2>
            <p className="mt-1 text-xs font-bold text-neutral-400">
              Ouverture cinématique ({config.cinematicIntroSeconds}s), faisceau radar, glitch TV, pluie Matrix latérale et masquage des passages privés.
            </p>
          </div>
        </div>
      </div>

      {/* Style Preset Selection */}
      <div className="space-y-4">
        <h2 className="font-display text-lg font-black text-white">
          Habillage &amp; design appliqué à votre vidéo
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {GRADE_PRESETS.map((preset) => {
            const active = config.videoGrade === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onUpdateConfig({ videoGrade: preset.id })}
                aria-pressed={active}
                className={`flex min-h-[118px] cursor-pointer flex-col justify-between border p-5 text-left transition-colors ${
                  active
                    ? 'border-white bg-white text-black'
                    : 'border-white/20 bg-[#080808] text-white hover:border-white/50'
                }`}
              >
                <span className="font-display text-base font-black">{preset.title}</span>
                <span
                  className={`mt-2 text-xs font-bold ${
                    active ? 'text-neutral-700' : 'text-neutral-400'
                  }`}
                >
                  {preset.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
