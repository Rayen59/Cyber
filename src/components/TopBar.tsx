import React from 'react';
import { MonitorPlay, Square } from 'lucide-react';

export type ActiveSection = 'apps' | 'monitor' | 'recordings';

interface TopBarProps {
  activeSection: ActiveSection;
  onNavigate: (section: ActiveSection) => void;
  isLive: boolean;
  recordingsCount: number;
  onPrimaryAction: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onNavigate,
  isLive,
  recordingsCount,
  onPrimaryAction,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-white/15 bg-[#050505]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3 sm:px-6">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('monitor')}
          className="cursor-pointer whitespace-nowrap shrink-0 text-left font-display text-xl font-black tracking-tight text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:text-2xl"
        >
          CYBER.MK
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Navigation principale">
          <button
            type="button"
            onClick={() => onNavigate('apps')}
            className={`cursor-pointer whitespace-nowrap shrink-0 border-b-2 py-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
              activeSection === 'apps'
                ? 'border-white text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            Applications
          </button>
          <button
            type="button"
            onClick={() => onNavigate('monitor')}
            className={`cursor-pointer whitespace-nowrap shrink-0 border-b-2 py-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
              activeSection === 'monitor'
                ? 'border-white text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            Moniteur TV
          </button>
          <button
            type="button"
            onClick={() => onNavigate('recordings')}
            className={`cursor-pointer whitespace-nowrap shrink-0 border-b-2 py-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
              activeSection === 'recordings'
                ? 'border-white text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            {recordingsCount > 0 ? `Vidéos (${recordingsCount})` : 'Vidéos'}
          </button>
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 border px-4 py-2 text-xs font-black uppercase tracking-wider transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-5 sm:text-sm ${
              isLive
                ? 'border-white bg-black text-white hover:bg-neutral-900'
                : 'border-white bg-white text-black hover:bg-neutral-200'
            }`}
          >
            {isLive ? (
              <>
                <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Arrêter le Live</span>
              </>
            ) : (
              <>
                <MonitorPlay className="h-4 w-4" aria-hidden="true" />
                <span>Partager l&apos;écran</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
