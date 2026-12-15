import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { radii, spacing } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../design/theme';
import { Copy } from '../ui/primitives';

export function InitialsAvatar({ name, large = false }: { name: string; large?: boolean }) {
  const { colors } = usePreviewTheme();
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials =
    (Array.from(words[0] ?? '')[0] ?? '') +
    (words.length > 1 ? (Array.from(words.at(-1) ?? '')[0] ?? '') : '');
  const size = large ? 56 : 34;
  return (
    <View
      aria-hidden
      style={[
        styles.avatar,
        { width: size, height: size, backgroundColor: colors.selectedSurface },
      ]}
    >
      <Copy variant={large ? 'heading' : 'control'} tone={colors.selectedText} numberOfLines={1}>
        {initials.toLocaleUpperCase() || '·'}
      </Copy>
    </View>
  );
}

export function ContactIdentity({
  name,
  detail,
  mark,
}: {
  name: string;
  detail?: string | undefined;
  mark?: ReactNode;
}) {
  const { colors } = usePreviewTheme();
  return (
    <View style={styles.identity}>
      {mark ?? <InitialsAvatar name={name} large />}
      <View style={styles.name}>
        <Copy variant="heading" accessibilityRole="header" aria-level={2}>
          {name}
        </Copy>
        {!!detail && (
          <Copy variant="caption" tone={colors.textSecondary}>
            {detail}
          </Copy>
        )}
      </View>
    </View>
  );
}

export function ContactDetails({ items }: { items: [string, string][] }) {
  const { colors } = usePreviewTheme();
  return (
    <View style={styles.details}>
      {items
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <View key={label} style={styles.field}>
            <Copy variant="caption" tone={colors.textSecondary}>
              {label}
            </Copy>
            <Copy>{value}</Copy>
          </View>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { borderRadius: radii.button, alignItems: 'center', justifyContent: 'center' },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  name: { flex: 1, minWidth: 0, gap: spacing.xs },
  details: { gap: spacing.md },
  field: { gap: spacing.xs },
});
