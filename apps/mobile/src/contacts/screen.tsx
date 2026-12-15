import type { ReactNode } from 'react';
import { useIsFocused } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { sizing, spacing } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../design/theme';
import { ShellHeader } from '../navigation/screen';

export const contactColumn = {
  width: '100%',
  maxWidth: 560,
  alignSelf: 'center',
  padding: sizing.screenPadding,
} as const;

export function ContactScreen({
  title,
  back,
  action,
  children,
  scroll = true,
  dedicated = false,
}: {
  title: string;
  back?: () => void;
  action?: ReactNode;
  children: ReactNode;
  scroll?: boolean;
  dedicated?: boolean;
}) {
  const { colors } = usePreviewTheme();
  const focused = useIsFocused();
  return (
    <SafeAreaView
      edges={dedicated ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']}
      aria-hidden={!focused}
      importantForAccessibility={focused ? 'auto' : 'no-hide-descendants'}
      style={[styles.fill, { backgroundColor: colors.background }]}
    >
      <ShellHeader title={title} {...(back ? { onBack: back } : {})} action={action} />
      {scroll ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          {children}
        </ScrollView>
      ) : (
        children
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { ...contactColumn, gap: spacing.md },
});
