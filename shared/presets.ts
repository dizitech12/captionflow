import { AnimationPresetId, CaptionStyle } from './types';

export interface AnimationPresetMeta {
  id: AnimationPresetId;
  name: string;
  description: string;
  badge: string;
}

export const ANIMATION_PRESETS: AnimationPresetMeta[] = [
  {
    id: 'pop_words',
    name: 'Pop Words',
    description: 'Each word pops onto the screen with crisp energy.',
    badge: 'Popular',
  },
  {
    id: 'karaoke',
    name: 'Karaoke',
    description: 'Full phrase stays visible while the active word highlights.',
    badge: 'Classic',
  },
  {
    id: 'word_reveal',
    name: 'Word Reveal',
    description: 'Words appear progressively as they are spoken.',
    badge: 'Story',
  },
  {
    id: 'bounce',
    name: 'Bounce',
    description: 'Words enter with a lively spring bounce.',
    badge: 'Dynamic',
  },
  {
    id: 'scale_pop',
    name: 'Scale Pop',
    description: 'Active word scales up smoothly from small to normal.',
    badge: 'Social',
  },
  {
    id: 'highlight_box',
    name: 'Highlight Box',
    description: 'Active word gets a vivid colored background pill.',
    badge: 'Bold',
  },
  {
    id: 'typewriter',
    name: 'Typewriter',
    description: 'Characters type out in real time with word timing.',
    badge: 'Clean',
  },
  {
    id: 'minimal_subtitle',
    name: 'Minimal Subtitle',
    description: 'Clean, static cinema-grade subtitles.',
    badge: 'Minimal',
  },
  {
    id: 'flash_emphasis',
    name: 'Flash Emphasis',
    description: 'Key words flash with high-impact glow and scale.',
    badge: 'Impact',
  },
  {
    id: 'smooth_fade',
    name: 'Smooth Fade',
    description: 'Words fade in gracefully synced to speech.',
    badge: 'Elegant',
  },
];

export const FONT_OPTIONS = [
  { label: 'Inter', value: 'Inter' },
  { label: 'Poppins', value: 'Poppins' },
  { label: 'Montserrat', value: 'Montserrat' },
  { label: 'Oswald', value: 'Oswald' },
  { label: 'Space Grotesk', value: 'Space Grotesk' },
  { label: 'Noto Sans Devanagari', value: 'Noto Sans Devanagari' },
  { label: 'Arial / System', value: 'Arial' },
];

export const DEFAULT_CAPTION_STYLE: CaptionStyle = {
  preset: 'highlight_box',
  groupingMode: 'auto',

  fontFamily: 'Montserrat',
  fontSize: 54,
  fontWeight: 800,
  textTransform: 'uppercase',
  letterSpacing: 0,
  lineSpacing: 1.28,

  textColor: '#FFFFFF',
  highlightColor: '#FFFFFF',
  highlightBgColor: '#6366F1',
  outlineColor: '#09090B',
  shadowColor: 'rgba(0, 0, 0, 0.85)',
  boxBgColor: 'rgba(9, 9, 11, 0.72)',

  position: 'bottom',
  customY: 80,

  outlineEnabled: true,
  outlineWidth: 5,
  shadowEnabled: true,
  shadowBlur: 12,
  shadowOffsetY: 4,
  backgroundBoxEnabled: false,
  highlightBoxRounded: true,
  captionWidth: 82,
  maxWordsPerLine: 4,
};

export interface DesignThemePreset {
  id: string;
  name: string;
  description: string;
  style: Partial<CaptionStyle>;
}

export const DESIGN_THEME_PRESETS: DesignThemePreset[] = [
  {
    id: 'creator_indigo',
    name: 'Creator Indigo',
    description: 'Bold uppercase with electric indigo highlight pill',
    style: {
      preset: 'highlight_box',
      fontFamily: 'Montserrat',
      fontWeight: 800,
      fontSize: 54,
      textTransform: 'uppercase',
      textColor: '#FFFFFF',
      highlightColor: '#FFFFFF',
      highlightBgColor: '#6366F1',
      outlineEnabled: true,
      outlineWidth: 5,
      outlineColor: '#09090B',
      backgroundBoxEnabled: false,
      highlightBoxRounded: true,
    },
  },
  {
    id: 'hormozi_gold',
    name: 'Viral Gold',
    description: 'High-contrast yellow emphasis with heavy outline',
    style: {
      preset: 'pop_words',
      fontFamily: 'Oswald',
      fontWeight: 700,
      fontSize: 62,
      textTransform: 'uppercase',
      textColor: '#FFFFFF',
      highlightColor: '#FACC15',
      highlightBgColor: '#EAB308',
      outlineEnabled: true,
      outlineWidth: 7,
      outlineColor: '#000000',
      backgroundBoxEnabled: false,
    },
  },
  {
    id: 'studio_karaoke',
    name: 'Studio Karaoke',
    description: 'Clean emerald highlight on dark translucent backdrop',
    style: {
      preset: 'karaoke',
      fontFamily: 'Poppins',
      fontWeight: 700,
      fontSize: 48,
      textTransform: 'none',
      textColor: '#E4E4E7',
      highlightColor: '#34D399',
      highlightBgColor: '#10B981',
      outlineEnabled: false,
      backgroundBoxEnabled: true,
      boxBgColor: 'rgba(9, 9, 11, 0.78)',
    },
  },
  {
    id: 'cinema_minimal',
    name: 'Cinema Minimal',
    description: 'Refined static subtitles for documentary & film',
    style: {
      preset: 'minimal_subtitle',
      fontFamily: 'Inter',
      fontWeight: 600,
      fontSize: 42,
      textTransform: 'none',
      textColor: '#F8FAFC',
      highlightColor: '#F8FAFC',
      outlineEnabled: true,
      outlineWidth: 3,
      outlineColor: '#020617',
      backgroundBoxEnabled: false,
      shadowEnabled: true,
    },
  },
];
