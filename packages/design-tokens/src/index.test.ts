import { describe, expect, it } from 'vitest';
import { resolveTheme, themes } from './index';

function luminance(color: string) {
  const [r, g, b] = [1, 3, 5].map((offset) => {
    const channel = Number.parseInt(color.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

function contrast(foreground: string, background: string) {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

describe('appearance', () => {
  it('honors overrides and follows system changes in system mode', () => {
    expect(resolveTheme('light', 'dark')).toBe('light');
    expect(resolveTheme('dark', 'light')).toBe('dark');
    expect(resolveTheme('system', 'dark')).toBe('dark');
    expect(resolveTheme('system', 'light')).toBe('light');
    expect(resolveTheme('system', null)).toBe('light');
  });

  it.each(Object.entries(themes))('%s maintains text and focus contrast', (_, c) => {
    for (const surface of [c.background, c.surface]) {
      for (const foreground of [
        c.text,
        c.textSecondary,
        c.link,
        c.selectedText,
        c.successText,
        c.warningText,
        c.errorText,
      ]) {
        expect(contrast(foreground, surface)).toBeGreaterThanOrEqual(4.5);
      }
      expect(contrast(c.focus, surface)).toBeGreaterThanOrEqual(3);
      expect(contrast(c.border, surface)).toBeGreaterThanOrEqual(3);
    }
    for (const [foreground, background] of [
      [c.onPrimary, c.primary],
      [c.onPrimary, c.primaryPressed],
      [c.selectedText, c.selectedSurface],
      [c.successText, c.successSurface],
      [c.warningText, c.warningSurface],
      [c.errorText, c.errorSurface],
    ] as const) {
      expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
