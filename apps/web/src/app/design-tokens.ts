import { elevation, radii, sizing, spacing, themes, typography } from '@jobsnap/design-tokens';

function variables(group: string, values: Record<string, string | number>, unit = '') {
  return Object.entries(values)
    .map(
      ([key, value]) =>
        `--js-${group}-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}:${value}${unit};`,
    )
    .join('');
}

const metrics = [
  variables('space', spacing, 'px'),
  variables('size', sizing, 'px'),
  variables('radius', radii, 'px'),
  ...(['title', 'heading', 'body', 'label'] as const).map((role) => {
    const { fontWeight, ...lengths } = typography[role];
    return variables(role, lengths, 'px') + variables(role, { fontWeight });
  }),
  variables('font', { fallback: typography.webFallback }),
  variables('shadow', {
    raised: `0 ${elevation.raised.offsetY}px ${elevation.raised.blur}px color-mix(in srgb, var(--js-color-shadow) ${elevation.raised.opacity * 100}%, transparent)`,
  }),
].join('');

const light = variables('color', themes.light);
const dark = variables('color', themes.dark);

// These declarations only contain trusted, static shared tokens.
export const designTokenStyles = `
  :root { ${metrics}${light} color-scheme: light; }
  @media (prefers-color-scheme: dark) { :root { ${dark} color-scheme: dark; } }
`;
