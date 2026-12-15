export const palette = {
  blue: '#2563EB',
  charcoal: '#151B22',
  amber: '#F5B942',
  lightBackground: '#F8FAFC',
  white: '#FFFFFF',
  slate: '#64748B',
  darkSurface: '#222C36',
  darkText: '#F1F5F9',
  darkSecondary: '#A9B5C4',
  green: '#15803D',
  ochre: '#B45309',
  red: '#DC2626',
} as const;

export const light = {
  background: palette.lightBackground,
  surface: palette.white,
  text: palette.charcoal,
  textSecondary: '#526276',
  primary: palette.blue,
  primaryPressed: '#1D4ED8',
  onPrimary: palette.white,
  link: '#1D4ED8',
  focus: palette.blue,
  border: palette.slate,
  divider: '#CBD5E1',
  attention: palette.amber,
  selectedSurface: '#DBEAFE',
  selectedText: '#1E40AF',
  successSurface: '#DCFCE7',
  successText: '#166534',
  warningSurface: '#FEF3C7',
  warningText: '#92400E',
  errorSurface: '#FEE2E2',
  errorText: '#B91C1C',
  shadow: palette.charcoal,
} as const;

export type ThemeColors = { readonly [Key in keyof typeof light]: string };

export const dark = {
  background: palette.charcoal,
  surface: palette.darkSurface,
  text: palette.darkText,
  textSecondary: palette.darkSecondary,
  primary: '#60A5FA',
  primaryPressed: '#93C5FD',
  onPrimary: palette.charcoal,
  link: '#93C5FD',
  focus: '#93C5FD',
  border: '#8190A3',
  divider: '#475569',
  attention: palette.amber,
  selectedSurface: '#1E3A5F',
  selectedText: '#DBEAFE',
  successSurface: '#163B2A',
  successText: '#86EFAC',
  warningSurface: '#422B13',
  warningText: palette.amber,
  errorSurface: '#492626',
  errorText: '#FCA5A5',
  shadow: '#000000',
} as const satisfies ThemeColors;

export const themes = { light, dark } as const;
export type ColorScheme = keyof typeof themes;
export const themeModes = ['light', 'dark', 'system'] as const;
export type ThemeMode = (typeof themeModes)[number];

export function resolveTheme(mode: ThemeMode, system?: ColorScheme | null): ColorScheme {
  return mode === 'system' ? (system ?? 'light') : mode;
}

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const sizing = { touchTarget: 48, primaryButton: 52, screenPadding: spacing.lg } as const;
export const radii = { button: 8, card: 12 } as const;
export const typography = {
  family: 'Inter',
  webFallback: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
  title: { fontSize: 28, lineHeight: 36, fontWeight: '700' },
  heading: { fontSize: 20, lineHeight: 28, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  control: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  caption: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
} as const;
export const elevation = {
  flat: { offsetY: 0, blur: 0, opacity: 0, android: 0 },
  raised: { offsetY: 2, blur: 6, opacity: 0.08, android: 2 },
} as const;
