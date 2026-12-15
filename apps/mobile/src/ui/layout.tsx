import { useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronRight } from 'lucide-react-native';
import { radii, sizing, spacing } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../design/theme';
import { Button } from './actions';
import { Copy, Glyph, touchSize } from './primitives';

export function ScreenContainer({
  children,
  scroll = false,
  keyboardAware = false,
}: {
  children: ReactNode;
  scroll?: boolean;
  keyboardAware?: boolean;
}) {
  const { colors } = usePreviewTheme();
  const content = scroll ? (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.fill]}>{children}</View>
  );
  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: colors.background }]}>
      {keyboardAware ? (
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

export function SectionHeader({
  title,
  action,
}: {
  title: string;
  action?: { label: string; onPress: () => void };
}) {
  return (
    <View style={styles.header}>
      <Copy variant="heading" accessibilityRole="header" aria-level={2} style={styles.shrink}>
        {title}
      </Copy>
      {action && <Button variant="ghost" {...action} />}
    </View>
  );
}

export function Card({ children }: { children: ReactNode }) {
  const { colors } = usePreviewTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.divider }]}>
      {children}
    </View>
  );
}

export function Divider() {
  const { colors } = usePreviewTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.divider }} />;
}

export function ListItem({
  title,
  detail,
  accessory,
  leading,
  strongTitle = false,
  accessibilityLabel,
  onPress,
  disabled = false,
}: {
  title: string;
  detail?: string;
  accessory?: ReactNode;
  leading?: ReactNode;
  strongTitle?: boolean;
  accessibilityLabel?: string;
  onPress?: () => void;
  disabled?: boolean;
}) {
  const { colors } = usePreviewTheme();
  const [focused, setFocused] = useState(false);
  const body = (
    <>
      {leading}
      <View style={styles.itemText}>
        <Copy
          variant={strongTitle ? 'label' : 'control'}
          tone={disabled ? colors.textSecondary : colors.text}
        >
          {title}
        </Copy>
        {!!detail && (
          <Copy variant="caption" tone={colors.textSecondary}>
            {detail}
          </Copy>
        )}
      </View>
      {accessory}
      {onPress && <Glyph icon={ChevronRight} color={colors.textSecondary} />}
    </>
  );
  if (!onPress) return <View style={styles.item}>{body}</View>;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.item,
        {
          backgroundColor: pressed ? colors.selectedSurface : 'transparent',
          borderColor: focused ? colors.focus : 'transparent',
        },
      ]}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    padding: sizing.screenPadding,
    gap: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  shrink: { flexShrink: 1 },
  card: { padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderRadius: radii.card },
  item: {
    ...touchSize,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: radii.button,
  },
  itemText: { flexGrow: 1, flexBasis: 112, gap: 0 },
});
