export type GroupingMode = 'auto' | 'one_word' | 'two_three_words' | 'full_sentence';

export type AnimationPresetId =
  | 'pop_words'
  | 'karaoke'
  | 'word_reveal'
  | 'bounce'
  | 'scale_pop'
  | 'highlight_box'
  | 'typewriter'
  | 'minimal_subtitle'
  | 'flash_emphasis'
  | 'smooth_fade';

export type CaptionPosition = 'top' | 'center' | 'bottom' | 'custom';
export type TextTransform = 'none' | 'uppercase' | 'lowercase';

export interface WordTimestamp {
  id: string;
  word: string;
  start: number;
  end: number;
  confidence?: number;
  groupId?: string;
  isEmphasis?: boolean;
}

export interface CaptionGroup {
  id: string;
  words: WordTimestamp[];
  start: number;
  end: number;
  text: string;
}

export interface CaptionStyle {
  preset: AnimationPresetId;
  groupingMode: GroupingMode;

  // Typography
  fontFamily: string;
  fontSize: number; // Base px at 1080px reference dimension
  fontWeight: number;
  textTransform: TextTransform;
  letterSpacing: number;
  lineSpacing: number;

  // Colors
  textColor: string;
  highlightColor: string;
  highlightBgColor: string;
  outlineColor: string;
  shadowColor: string;
  boxBgColor: string;

  // Position
  position: CaptionPosition;
  customY: number; // 5 - 95 (%)

  // Appearance
  outlineEnabled: boolean;
  outlineWidth: number;
  shadowEnabled: boolean;
  shadowBlur: number;
  shadowOffsetY: number;
  backgroundBoxEnabled: boolean;
  highlightBoxRounded: boolean;
  captionWidth: number; // 40 - 95 (% of video width)
  maxWordsPerLine: number; // 1 - 10
}

export interface VideoMetadata {
  width: number;
  height: number;
  duration: number;
  fps: number;
  hasAudio: boolean;
  codec: string;
}

export interface TranscriptionResult {
  language: string;
  languageProbability: number;
  duration: number;
  words: WordTimestamp[];
  groups: CaptionGroup[];
}

export type JobStatus = 'queued' | 'processing' | 'completed' | 'failed';

export interface JobState {
  id: string;
  type: 'transcription' | 'export';
  projectId: string;
  status: JobStatus;
  progress: number; // 0 - 100
  stage: string;
  error?: string;
  resultUrl?: string;
  transcription?: TranscriptionResult;
}

export interface ProjectData {
  id: string;
  name: string;
  videoFilename: string;
  videoUrl: string;
  metadata: VideoMetadata;
  words: WordTimestamp[];
  groups: CaptionGroup[];
  style: CaptionStyle;
  language?: string;
  createdAt: string;
}
