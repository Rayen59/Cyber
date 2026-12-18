export type ShieldStyle = 'cyber-crest' | 'retro-testcard' | 'crypt-terminal';

export type VideoGradeMode = 'cyber-noir' | 'cyber-hud' | 'retro-crt' | 'original';

export type HorizontalFramingMode = 'cinema-16-9' | 'fill-16-9';

export type VoiceControlMode = 'original' | 'muted' | 'voiceover';

export interface SpecialEffectsConfig {
  glitchPulse: boolean;
  edgeTelemetry: boolean;
  matrixSides: boolean;
  scanBeam: boolean;
  cinemaGrain: boolean;
}

export interface ShieldSegment {
  id: string;
  startSeconds: number;
  endSeconds: number;
  label: string;
}

export interface VoiceTrackMeta {
  name: string;
  objectUrl: string;
  durationSeconds: number;
  source: 'mic' | 'file';
}

export interface StudioConfig {
  videoGrade: VideoGradeMode;
  horizontalMode: HorizontalFramingMode;
  cinematicIntroEnabled: boolean;
  cinematicIntroSeconds: number;
  cinematicIntroTagline: string;
  introAudioEnabled: boolean;
  shieldStyle: ShieldStyle;
  shieldHeadline: string;
  shieldSubline: string;
  showRecCorner: boolean;
  bottomTickerText: string;
  keepOriginalAudio: boolean;
  voiceMode: VoiceControlMode;
  voiceReplaceOriginal: boolean;
  voiceCyberFilter: boolean;
  voiceVolume: number;
  fx: SpecialEffectsConfig;
}

export interface SourceVideoMeta {
  name: string;
  objectUrl: string;
  durationSeconds: number;
  width: number;
  height: number;
  sourceWidth: number;
  sourceHeight: number;
  sizeBytes: number;
}

export interface ExportedVideo {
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
  shieldSegmentsCount: number;
  hasCinematicIntro: boolean;
  grade: VideoGradeMode;
  voiceMode: VoiceControlMode;
}
