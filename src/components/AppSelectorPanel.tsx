import React, { useState } from 'react';
import { Check, Plus, Shield, Smartphone, Trash2, MonitorPlay } from 'lucide-react';
import { AuthorizedApp, BroadcastConfig } from '../types/broadcast';

interface AppSelectorPanelProps {
  apps: AuthorizedApp[];
  config: BroadcastConfig;
  isLive: boolean;
  onToggleApp: (id: string) => void;
  onAddCustomApp: (name: string) => void;
  onRemoveCustomApp: (id: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  onUpdateConfig: (patch: Partial<BroadcastConfig>) => void;
  onStartShare: () => void;
}

const CATEGORY_LABELS: Record<AuthorizedApp['category'], string> = {
  social: 'Réseaux',
  dev: 'Outils & Code',
  media: 'Média',
  system: 'Système',
  custom: 'Personnalisé',
};

export const AppSelectorPanel: React.FC<AppSelectorPanelProps> = ({
  apps,
  config,
  isLive,
  onToggleApp,
  onAddCustomApp,
  onRemoveCustomApp,
  onSelectAll,
  onClearAll,
  onUpdateConfig,
  onStartShare,
}) => {
  const [customInput, setCustomInput] = useState('');

  const enabledCount = apps.filter((a) => a.enabled).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customInput.trim();
    if (!trimmed) return;
    onAddCustomApp(trimmed);
    setCustomInput('');
  };

  return (
    <section className="space-y-8" aria-labelledby="apps-heading">
      <div className="flex flex-col gap-4 border-b border-white/15 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono text-xs font-bold text-neutral-400">
            Étape 01 · Liste blanche de diffusion
          </p>
          <h1
            id="apps-heading"
            className="mt-2 font-display text-2xl font-black tracking-tight text-white sm:text-4xl"
            style={{ textWrap: 'balance' }}
          >
            Choisissez les applications autorisées pour le partage
          </h1>
          <p className="mt-2 max-w-2xl text-sm font-bold text-neutral-400 sm:text-base">
            Sélectionnez les applications et sites autorisés pendant votre enregistrement live. En dehors de cette liste, la chaîne bascule automatiquement sur le bouclier de sécurité CYBER.MK.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onSelectAll}
            className="min-h-[44px] cursor-pointer whitespace-nowrap border border-white/25 bg-black px-4 py-2 text-xs font-bold text-white transition-colors hover:border-white"
          >
            Tout cocher
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="min-h-[44px] cursor-pointer whitespace-nowrap border border-white/25 bg-black px-4 py-2 text-xs font-bold text-neutral-300 transition-colors hover:border-white hover:text-white"
          >
            Tout décocher
          </button>
        </div>
      </div>

      {/* Summary line — zero pills, pure clean typographic separators */}
      <div className="flex flex-wrap items-center gap-3 font-mono text-xs font-bold text-neutral-300">
        <span className="tabular-nums text-white">{enabledCount} sélectionnées</span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">{apps.length} applications enregistrées</span>
        <span aria-hidden="true">·</span>
        <span>Partage vidéo continu activé</span>
      </div>

      {/* Application grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {apps.map((app) => (
          <div
            key={app.id}
            className={`flex min-h-[60px] items-center justify-between border transition-colors ${
              app.enabled
                ? 'border-white bg-white text-black'
                : 'border-white/20 bg-[#0D0D0D] text-white hover:border-white/50'
            }`}
          >
            <button
              type="button"
              onClick={() => onToggleApp(app.id)}
              aria-pressed={app.enabled}
              className="flex flex-1 cursor-pointer items-center gap-3 px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center border ${
                  app.enabled ? 'border-black bg-black text-white' : 'border-white/40 bg-black text-transparent'
                }`}
              >
                <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-base font-black">
                  {app.name}
                </span>
                <span
                  className={`block truncate font-mono text-xs font-bold ${
                    app.enabled ? 'text-neutral-700' : 'text-neutral-400'
                  }`}
                >
                  {CATEGORY_LABELS[app.category]} · {app.keywords.slice(0, 2).join(', ')}
                </span>
              </span>
            </button>

            {app.category === 'custom' && (
              <button
                type="button"
                onClick={() => onRemoveCustomApp(app.id)}
                aria-label={`Supprimer ${app.name}`}
                className={`flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center border-l transition-colors ${
                  app.enabled
                    ? 'border-black/15 text-black hover:bg-black/10'
                    : 'border-white/15 text-neutral-400 hover:text-white'
                }`}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Add custom app or site */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 border border-white/20 bg-[#0A0A0A] p-4 sm:flex-row sm:items-center sm:p-5"
      >
        <div className="flex-1">
          <label htmlFor="custom-app-input" className="block font-mono text-xs font-bold text-neutral-400">
            Ajouter une application du téléphone ou un site web autorisé
          </label>
          <input
            id="custom-app-input"
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Ex: Telegram, Twitch, MonSite.com..."
            className="mt-2 min-h-[44px] w-full border border-white/25 bg-black px-4 py-2 font-display text-sm font-bold text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap border border-white bg-white px-5 py-2.5 text-sm font-black text-black transition-colors hover:bg-neutral-200 sm:mt-6"
        >
          <Plus className="h-4 w-4 stroke-[3]" aria-hidden="true" />
          <span>Ajouter</span>
        </button>
      </form>

      {/* Auto-guard rules */}
      <div className="grid grid-cols-1 gap-4 border border-white/15 bg-[#0A0A0A] p-5 md:grid-cols-2">
        <button
          type="button"
          onClick={() => onUpdateConfig({ autoShieldOnWindowMismatch: !config.autoShieldOnWindowMismatch })}
          aria-pressed={config.autoShieldOnWindowMismatch}
          className="flex min-h-[56px] cursor-pointer items-start gap-4 border border-white/15 bg-black p-4 text-left transition-colors hover:border-white/50"
        >
          <Shield
            className={`mt-0.5 h-5 w-5 shrink-0 ${
              config.autoShieldOnWindowMismatch ? 'text-white' : 'text-neutral-600'
            }`}
            aria-hidden="true"
          />
          <div className="flex-1">
            <div className="flex items-center justify-between gap-3">
              <span className="font-display text-sm font-black text-white">
                Détection fenêtre &amp; site non autorisé
              </span>
              <span className="font-mono text-xs font-bold text-white">
                {config.autoShieldOnWindowMismatch ? 'ACTIF' : 'INACTIF'}
              </span>
            </div>
            <p className="mt-1 text-xs font-bold text-neutral-400">
              Vérifie le titre de l&apos;application ou onglet partagé et active le bouclier CYBER.MK s&apos;il ne correspond pas à votre liste.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onUpdateConfig({ autoShieldOnTabLeave: !config.autoShieldOnTabLeave })}
          aria-pressed={config.autoShieldOnTabLeave}
          className="flex min-h-[56px] cursor-pointer items-start gap-4 border border-white/15 bg-black p-4 text-left transition-colors hover:border-white/50"
        >
          <Smartphone
            className={`mt-0.5 h-5 w-5 shrink-0 ${
              config.autoShieldOnTabLeave ? 'text-white' : 'text-neutral-600'
            }`}
            aria-hidden="true"
          />
          <div className="flex-1">
            <div className="flex items-center justify-between gap-3">
              <span className="font-display text-sm font-black text-white">
                Protection sortie hors contexte
              </span>
              <span className="font-mono text-xs font-bold text-white">
                {config.autoShieldOnTabLeave ? 'ACTIF' : 'INACTIF'}
              </span>
            </div>
            <p className="mt-1 text-xs font-bold text-neutral-400">
              Active automatiquement le bouclier quand vous quittez la fenêtre de contrôle (désactivez-le si vous filmez d&apos;autres apps du téléphone).
            </p>
          </div>
        </button>
      </div>

      {/* Primary Launch Action */}
      {!isLive && (
        <div className="flex flex-col items-stretch justify-between gap-4 border border-white bg-[#0D0D0D] p-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-display text-lg font-black text-white">
              Prêt pour la diffusion continue sur CYBER.MK
            </p>
            <p className="mt-1 font-mono text-xs font-bold text-neutral-400">
              {enabledCount > 0
                ? `${enabledCount} application(s) autorisée(s) · Le logo CYBER.MK restera en haut à gauche sans couvrir l'écran`
                : 'Aucune application sélectionnée · Le bouclier protègera tout écran non autorisé'}
            </p>
          </div>
          <button
            type="button"
            onClick={onStartShare}
            className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap bg-white px-6 py-3 font-display text-sm font-black uppercase tracking-wider text-black transition-colors hover:bg-neutral-200"
          >
            <MonitorPlay className="h-5 w-5" aria-hidden="true" />
            <span>Ouvrir le partage d&apos;écran</span>
          </button>
        </div>
      )}
    </section>
  );
};
