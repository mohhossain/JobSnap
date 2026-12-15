import type { ReactNode } from 'react';
import { Text, type TextProps } from 'react-native';
import { sizing, spacing, typography } from '@jobsnap/design-tokens';
import type { LucideIcon } from 'lucide-react-native';
import { usePreviewTheme } from '../design/theme';

export const iconSize = spacing.md + spacing.sm;
export const iconStroke = 2;

export function Glyph({ icon: Icon, color }: { icon: LucideIcon; color: string }) {
  return <Icon size={iconSize} strokeWidth={iconStroke} color={color} aria-hidden />;
}

const textStyles = {
  title: typography.title,
  heading: typography.heading,
  body: typography.body,
  label: typography.label,
  control: typography.control,
  caption: typography.caption,
};

type CopyProps = TextProps & {
  variant?: keyof typeof textStyles;
  tone?: string;
  children: ReactNode;
};

export function Copy({ variant = 'body', tone, style, ...props }: CopyProps) {
  const { colors, fontsLoaded } = usePreviewTheme();
  const { fontWeight, ...metrics } = textStyles[variant];
  return (
    <Text
      {...props}
      style={[
        metrics,
        fontsLoaded ? { fontFamily: `${typography.family}-${fontWeight}` } : { fontWeight },
        { color: tone ?? colors.text },
        style,
      ]}
    />
  );
}

export const touchSize = { minHeight: sizing.touchTarget, minWidth: sizing.touchTarget };
