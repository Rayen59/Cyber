import React, { useRef } from 'react';
import { Film, Sliders, Upload } from 'lucide-react';
import { SourceVideoMeta, StudioConfig, VideoGradeMode } from '../types/broadcast';
import { formatTimecode } from '../utils/canvasCompositor';

interface GalleryUploadPanelProps {
  sourceMeta: SourceVideoMeta | null;
  config: StudioConfig;
  onSelectFile: (file: File) => void;
  onUpdateConfig: (patch: Partial<StudioConfig>) => void;
  onOpenStudio: () => void;
}

const GRADE_PRESETS: { id: VideoGradeMode; title: string; desc: string }[] = [
  {
    id: 'bw-contrast',
    title: 'Noir & Blanc CYBER.MK',
    desc: 'Transforme la vidéo en noir et blanc intense, contrasté et net avec logo CYBER.MK.',
  },
  {
    id: 'retro-crt',
    title: 'Télévision Rétro TV',
    desc: 'Noir et blanc profond avec repères TV sur les bords extérieurs (centre 100 % libre).',
  },
  {
    id: 'original',
    title: 'Couleurs Originales + CYBER.MK',
    desc: 'Garde les couleurs d\'origine de votre vidéo avec le logo blanc en haut à gauche.',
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

      <div className="border-b border-white/15 pb-6">
        <p className="font-mono text-xs font-bold text-neutral-400">
          Étape 01 · Vidéo depuis votre galerie
        </p>
        <h1
          id="gallery-heading"
          className="mt-2 font-display text-2xl font-black tracking-tight text-white sm:text-4xl"
          style={{ textWrap: 'balance' }}
        >
          Importez une vidéo de votre téléphone et transformez son design
        </h1>
        <p className="mt-2 max-w-2xl text-sm font-bold text-neutral-400 sm:text-base">
          Choisissez n&apos;importe quelle vidéo de votre galerie : le studio lui applique l&apos;aspect télévision CYBER.MK noir et blanc, le logo blanc en haut à gauche et vos passages masqués par bouclier hacking.
        </p>
      </div>

      {/* Primary Gallery Upload Box */}
      <div className="border border-white bg-[#0A0A0A] p-6 sm:p-10">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-2">
            <div className="flex items-center gap-3 font-mono text-xs font-bold text-neutral-400">
              <Film className="h-4 w-4 text-white" aria-hidden="true" />
              <span>MP4 · MOV · WEBM · GALERIE TÉLÉPHONE</span>
            </div>
            <h2 className="font-display text-xl font-black text-white sm:text-2xl">
              {sourceMeta ? sourceMeta.name : 'Aucune vidéo sélectionnée'}
            </h2>
            {sourceMeta ? (
              <p className="font-mono text-xs font-bold tabular-nums text-neutral-300">
                Durée {formatTimecode(sourceMeta.durationSeconds)} · {sourceMeta.width}×
                {sourceMeta.height} · {(sourceMeta.sizeBytes / (1024 * 1024)).toFixed(1)} Mo
              </p>
            ) : (
              <p className="text-sm font-bold text-neutral-400">
                Appuyez sur le bouton pour choisir une vidéo enregistrée dans votre téléphone.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 whitespace-nowrap bg-white px-6 py-3 font-display text-xs font-black uppercase tracking-wider text-black transition-colors hover:bg-neutral-200"
            >
              <Upload className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
              <span>{sourceMeta ? 'Changer de vidéo' : 'Choisir dans la galerie'}</span>
            </button>

            {sourceMeta && (
              <button
                type="button"
                onClick={onOpenStudio}
                className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 whitespace-nowrap border border-white bg-black px-5 py-3 font-display text-xs font-black uppercase tracking-wider text-white transition-colors hover:bg-neutral-900"
              >
                <Sliders className="h-4 w-4" aria-hidden="true" />
                <span>Ouvrir le Studio TV</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Style Preset Selection */}
      <div className="space-y-4">
        <h2 className="font-display text-lg font-black text-white">
          Style visuel appliqué à votre vidéo
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {GRADE_PRESETS.map((preset) => {
            const active = config.videoGrade === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onUpdateConfig({ videoGrade: preset.id })}
                aria-pressed={active}
                className={`flex min-h-[110px] cursor-pointer flex-col justify-between border p-5 text-left transition-colors ${
                  active
                    ? 'border-white bg-white text-black'
                    : 'border-white/20 bg-[#0A0A0A] text-white hover:border-white/50'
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
