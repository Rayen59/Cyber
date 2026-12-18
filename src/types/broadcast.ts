export type ShieldStyle = 'cyber-crest' | 'retro-testcard' | 'crypt-terminal';

export interface AuthorizedApp {
  id: string;
  name: string;
  category: 'social' | 'dev' | 'media' | 'system' | 'custom';
  keywords: string[];
  enabled: boolean;
}

export interface GuardEvent {
  id: string;
  timestamp: number;
  elapsedSeconds: number;
  type: 'started' | 'shield_engaged' | 'shield_released' | 'stopped';
  reason: string;
}

export interface RecordingClip {
  id: string;
  title: string;
  blobUrl: string;
  blob: Blob;
  mimeType: string;
  extension: string;
  durationSeconds: number;
  sizeBytes: number;
  width: number;
  height: number;
  createdAt: number;
  shieldCount: number;
  authorizedAppsCount: number;
}

export interface BroadcastConfig {
  shieldStyle: ShieldStyle;
  shieldHeadline: string;
  shieldSubline: string;
  showRecCorner: boolean;
  autoShieldOnTabLeave: boolean;
  autoShieldOnWindowMismatch: boolean;
  includeMicAudio: boolean;
}
