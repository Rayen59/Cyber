export type ShieldStyle = 'cyber-crest' | 'retro-testcard' | 'crypt-terminal';

export type VideoGradeMode = 'bw-contrast' | 'retro-crt' | 'original';

export interface ShieldSegment {
  id: string;
  startSeconds: number;
  endSeconds: number;
  label: string;
}

export interface StudioConfig {
  videoGrade: VideoGradeMode;
  shieldStyle: ShieldStyle;
  shieldHeadline: string;
  shieldSubline: string;
  showRecCorner: boolean;
  bottomTickerText: string;
  keepOriginalAudio: boolean;
}

export interface SourceVideoMeta {
  name: string;
  objectUrl: string;
  durationSeconds: number;
  width: number;
  height: number;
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
  grade: VideoGradeMode;
}
