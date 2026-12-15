import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { dark, sizing, spacing } from '@jobsnap/design-tokens';
import { ArrowLeft, X } from 'lucide-react-native';
import { usePreviewTheme } from '../design/theme';
import { IconButton } from '../ui/actions';
import { Copy } from '../ui/primitives';

export function ShellHeader({
  title,
  branded = false,
  onClose,
  onBack,
  action,
  closeLabel = 'Close capture',
}: {
  title: string;
  branded?: boolean;
  onClose?: () => void;
  onBack?: () => void;
  action?: ReactNode;
  closeLabel?: string;
}) {
  const { colors } = usePreviewTheme();
  return (
    <View
      style={{
        backgroundColor: branded ? dark.background : colors.surface,
        borderBottomColor: branded ? dark.divider : colors.divider,
        borderBottomWidth: StyleSheet.hairlineWidth,
      }}
    >
      <View style={styles.header}>
        {onBack && <IconButton icon={ArrowLeft} accessibilityLabel="Back" onPress={onBack} />}
        <Copy
          variant={branded ? 'heading' : 'title'}
          accessibilityRole="header"
          tone={branded ? dark.text : colors.text}
          style={styles.title}
        >
          {title}
        </Copy>
        {action}
        {onClose && (
          <IconButton variant="ghost" icon={X} accessibilityLabel={closeLabel} onPress={onClose} />
        )}
      </View>
    </View>
  );
}

export function DestinationScreen({
  title,
  branded = false,
  children,
}: {
  title: string;
  branded?: boolean;
  children: ReactNode;
}) {
  const { colors } = usePreviewTheme();
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ShellHeader title={title} branded={branded} />
      <View style={styles.body}>{children}</View>
    </SafeAreaView>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;
const styles = StyleSheet.create({
  header: {
    ...column,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: sizing.primaryButton,
    paddingHorizontal: sizing.screenPadding,
    paddingVertical: spacing.xs,
  },
  title: { flexShrink: 1, marginEnd: 'auto', fontSize: 20, lineHeight: 28 },
  body: { ...column, padding: sizing.screenPadding, gap: spacing.md },
});
