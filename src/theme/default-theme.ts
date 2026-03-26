import type { WidgetTheme } from '../types.js';

export const DEFAULT_URULE_THEME: WidgetTheme = {
  mode: 'dark',
  colors: {
    primary: '#0db9f2',
    background: '#101e22',
    surface: '#182d34',
    text: '#90bccb',
    textMuted: '#315a68',
    border: 'rgba(255,255,255,0.05)',
    accent: {
      success: '#0bda57',
      warning: '#f0c040',
      error: '#fa5f38',
    },
  },
  fontFamily: "'Inter', sans-serif",
  monoFontFamily: "'JetBrains Mono', monospace",
};
