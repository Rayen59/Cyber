import React, { useState } from 'react';
import { Download, Film, Play, Trash2 } from 'lucide-react';
import { RecordingClip } from '../types/broadcast';
import { formatTimecode } from '../utils/canvasCompositor';

interface RecordingsArchiveProps {
  recordings: RecordingClip[];
  onDeleteRecording: (id: string) => void;
  onGoToMonitor: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} Ko`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export const RecordingsArchive: React.FC<RecordingsArchiveProps> = ({
  recordings,
  onDeleteRecording,
  onGoToMonitor,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const activeClip = recordings.find((r) => r.id === selectedId) ?? recordings[0] ?? null;

  const handleDownload = (clip: RecordingClip) => {
    const a = document.createElement('a');
    a.href = clip.blobUrl;
    a.download = `cyber-mk-live-${new Date(clip.createdAt)
      .toISOString()
      .slice(0, 19)
      .replace(/[:T]/g, '-')}.${clip.extension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <section className="space-y-6" aria-labelledby="recordings-heading">
      <div className="flex flex-col gap-4 border-b border-white/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-bold text-neutral-400">
            Étape 03 · Lecture &amp; Téléchargement vidéo continu
          </p>
          <h1
            id="recordings-heading"
            className="mt-1 font-display text-2xl font-black tracking-tight text-white sm:text-3xl"
          >
            Enregistrements CYBER.MK
          </h1>
        </div>

        <button
          type="button"
          onClick={onGoToMonitor}
          className="min-h-[44px] cursor-pointer self-start whitespace-nowrap border border-white/25 bg-black px-4 py-2 text-xs font-bold text-white transition-colors hover:border-white sm:self-auto"
        >
          Retour au moniteur
        </button>
      </div>

      {recordings.length === 0 ? (
        <div className="flex flex-col items-center justify-center border border-white/20 bg-[#0A0A0A] px-6 py-16 text-center">
          <Film className="h-10 w-10 text-neutral-500" aria-hidden="true" />
          <h2 className="mt-4 font-display text-xl font-black text-white">
            Aucune vidéo enregistrée pour l&apos;instant
          </h2>
          <p className="mt-2 max-w-md text-sm font-bold text-neutral-400">
            Lancez le partage d&apos;écran sur le moniteur CYBER.MK puis cliquez sur « Terminer &amp; Sauvegarder » pour télécharger votre vidéo continue.
          </p>
          <button
            type="button"
            onClick={onGoToMonitor}
            className="mt-6 min-h-[44px] cursor-pointer bg-white px-5 py-2.5 font-display text-xs font-black uppercase tracking-wider text-black transition-colors hover:bg-neutral-200"
          >
            Ouvrir le moniteur TV
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Active Video Player */}
          {activeClip && (
            <div className="tv-chassis border border-white/25 p-4 lg:col-span-8">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2.5 font-mono text-xs font-bold text-neutral-300">
                <span className="text-white">{activeClip.title}</span>
                <span className="tabular-nums">
                  {formatTimecode(activeClip.durationSeconds)} · {activeClip.width}×
                  {activeClip.height} · {formatBytes(activeClip.sizeBytes)}
                </span>
              </div>

              <video
                key={activeClip.id}
                src={activeClip.blobUrl}
                controls
                playsInline
                preload="auto"
                className="max-h-[65vh] w-full bg-black object-contain"
              />

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4">
                <div className="font-mono text-xs font-bold text-neutral-400">
                  <span>{activeClip.authorizedAppsCount} apps autorisées</span>
                  <span aria-hidden="true"> · </span>
                  <span className="tabular-nums">
                    {activeClip.shieldCount} activation(s) bouclier
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span>Format {activeClip.extension.toUpperCase()}</span>
                </div>

                <button
                  type="button"
                  onClick={() => handleDownload(activeClip)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap bg-white px-5 py-2.5 font-display text-xs font-black uppercase tracking-wider text-black transition-colors hover:bg-neutral-200"
                >
                  <Download className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                  <span>Télécharger la vidéo</span>
                </button>
              </div>
            </div>
          )}

          {/* Recordings List */}
          <div className="space-y-3 lg:col-span-4">
            <h2 className="font-display text-base font-black text-white">
              Historique de la session ({recordings.length})
            </h2>
            <div className="space-y-2.5">
              {recordings.map((clip) => {
                const isSelected = activeClip?.id === clip.id;
                return (
                  <div
                    key={clip.id}
                    className={`flex items-center justify-between border transition-colors ${
                      isSelected
                        ? 'border-white bg-white text-black'
                        : 'border-white/20 bg-[#0A0A0A] text-white hover:border-white/50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(clip.id)}
                      className="flex min-h-[56px] flex-1 cursor-pointer items-center gap-3 px-4 py-3 text-left"
                    >
                      <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-display text-sm font-black">
                          {clip.title}
                        </span>
                        <span
                          className={`block truncate font-mono text-xs font-bold tabular-nums ${
                            isSelected ? 'text-neutral-700' : 'text-neutral-400'
                          }`}
                        >
                          {formatTimecode(clip.durationSeconds)} · {formatBytes(clip.sizeBytes)}
                        </span>
                      </span>
                    </button>

                    <div className="flex items-center shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDownload(clip)}
                        aria-label={`Télécharger ${clip.title}`}
                        className={`flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center border-l ${
                          isSelected
                            ? 'border-black/15 text-black hover:bg-black/10'
                            : 'border-white/15 text-white hover:bg-white/10'
                        }`}
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRecording(clip.id)}
                        aria-label={`Supprimer ${clip.title}`}
                        className={`flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center border-l ${
                          isSelected
                            ? 'border-black/15 text-black hover:bg-black/10'
                            : 'border-white/15 text-neutral-400 hover:text-white'
                        }`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
