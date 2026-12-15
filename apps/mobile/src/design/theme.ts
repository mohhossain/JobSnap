import { createContext, useContext } from 'react';
import type { ThemeColors, ThemeMode } from '@jobsnap/design-tokens';

type PreviewTheme = {
  colors: ThemeColors;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  fontsLoaded: boolean;
};

export const PreviewThemeContext = createContext<PreviewTheme | null>(null);

export function usePreviewTheme() {
  const theme = useContext(PreviewThemeContext);
  if (!theme) throw new Error('Missing preview theme provider');
  return theme;
}
