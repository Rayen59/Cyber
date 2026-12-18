import React from 'react';
import { Download, Upload } from 'lucide-react';

export type ActiveSection = 'import' | 'studio' | 'exports';

interface TopBarProps {
  activeSection: ActiveSection;
  onNavigate: (section: ActiveSection) => void;
  hasVideo: boolean;
  isExporting: boolean;
  exportsCount: number;
  onPrimaryAction: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onNavigate,
  hasVideo,
  isExporting,
  exportsCount,
  onPrimaryAction,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-white/15 bg-[#050505]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3 sm:px-6">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('studio')}
          className="cursor-pointer whitespace-nowrap shrink-0 text-left font-display text-xl font-black tracking-tight text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:text-2xl"
        >
          CYBER.MK
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Navigation principale">
          <button
            type="button"
            onClick={() => onNavigate('import')}
            className={`cursor-pointer whitespace-nowrap shrink-0 border-b-2 py-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
              activeSection === 'import'
                ? 'border-white text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            Galerie
          </button>
          <button
            type="button"
            onClick={() => onNavigate('studio')}
            className={`cursor-pointer whitespace-nowrap shrink-0 border-b-2 py-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
              activeSection === 'studio'
                ? 'border-white text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            Studio TV
          </button>
          <button
            type="button"
            onClick={() => onNavigate('exports')}
            className={`cursor-pointer whitespace-nowrap shrink-0 border-b-2 py-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
              activeSection === 'exports'
                ? 'border-white text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            {exportsCount > 0 ? `Vidéo Finale (${exportsCount})` : 'Vidéo Finale'}
          </button>
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="shrink-0">
          <button
            type="button"
            disabled={isExporting}
            onClick={onPrimaryAction}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 border border-white bg-white px-4 py-2 text-xs font-black uppercase tracking-wider text-black transition-colors hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-60 sm:px-5 sm:text-sm"
          >
            {hasVideo ? (
              <>
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{isExporting ? 'Export en cours...' : 'Transformer la vidéo'}</span>
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>Choisir une vidéo</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
