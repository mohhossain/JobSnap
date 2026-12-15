import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { radii, sizing, spacing, type ThemeColors } from '@jobsnap/design-tokens';
import type { LucideIcon } from 'lucide-react-native';
import { usePreviewTheme } from '../design/theme';
import { actionBlocked } from './behavior';
import { Copy, Glyph, touchSize } from './primitives';

type Variant =
  'primary' | 'secondary' | 'outline' | 'ghost' | 'quiet' | 'dangerQuiet' | 'destructive';
type ActionProps = {
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  accessibilityLabel?: string;
};

function actionColors(c: ThemeColors, variant: Variant) {
  return {
    primary: {
      fill: c.primary,
      pressed: c.primaryPressed,
      text: c.onPrimary,
      border: 'transparent',
    },
    secondary: {
      fill: c.selectedSurface,
      pressed: c.selectedSurface,
      text: c.selectedText,
      border: 'transparent',
    },
    outline: { fill: c.surface, pressed: c.background, text: c.text, border: c.border },
    ghost: { fill: 'transparent', pressed: c.selectedSurface, text: c.link, border: 'transparent' },
    quiet: { fill: 'transparent', pressed: c.selectedSurface, text: c.text, border: 'transparent' },
    dangerQuiet: {
      fill: 'transparent',
      pressed: c.errorSurface,
      text: c.errorText,
      border: 'transparent',
    },
    destructive: {
      fill: c.surface,
      pressed: c.errorSurface,
      text: c.errorText,
      border: c.border,
    },
  }[variant];
}

type ControlProps = ActionProps & {
  label?: string;
  leadingIcon?: LucideIcon;
  trailingIcon?: LucideIcon;
};

function Action({
  label,
  leadingIcon,
  trailingIcon,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  accessibilityLabel,
}: ControlProps) {
  const { colors } = usePreviewTheme();
  const [focused, setFocused] = useState(false);
  const blocked = actionBlocked(disabled, loading);
  const state = actionColors(colors, variant);
  const foreground = disabled ? colors.textSecondary : state.text;
  const bare = variant === 'quiet' || variant === 'dangerQuiet';
  return (
    <Pressable
      disabled={blocked}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: blocked, busy: loading }}
      aria-busy={loading}
      onPress={() => {
        if (!blocked) onPress();
      }}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.action,
        label ? styles.labeled : styles.icon,
        {
          backgroundColor: disabled
            ? bare
              ? 'transparent'
              : colors.background
            : pressed
              ? state.pressed
              : state.fill,
          borderWidth: focused ? 2 : 1,
          borderColor: focused
            ? colors.focus
            : disabled
              ? bare
                ? 'transparent'
                : colors.divider
              : pressed
                ? foreground
                : state.border,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={foreground} aria-hidden />
      ) : (
        leadingIcon && <Glyph icon={leadingIcon} color={foreground} />
      )}
      {!!label && (
        <Copy variant="control" tone={foreground} style={styles.label}>
          {label}
        </Copy>
      )}
      {!loading && trailingIcon && <Glyph icon={trailingIcon} color={foreground} />}
    </Pressable>
  );
}

export function Button(
  props: ActionProps & { label: string; leadingIcon?: LucideIcon; trailingIcon?: LucideIcon },
) {
  return <Action {...props} />;
}

export function IconButton({
  icon,
  ...props
}: ActionProps & { icon: LucideIcon; accessibilityLabel: string }) {
  return <Action variant="ghost" {...props} leadingIcon={icon} />;
}

const styles = StyleSheet.create({
  action: {
    ...touchSize,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radii.button,
    borderWidth: 1,
    paddingVertical: spacing.sm,
    maxWidth: '100%',
  },
  labeled: { paddingHorizontal: spacing.md, minHeight: sizing.primaryButton },
  icon: { paddingHorizontal: spacing.xs },
  label: { flexShrink: 1, textAlign: 'center' },
});
