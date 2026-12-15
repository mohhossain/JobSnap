import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { radii, spacing } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../design/theme';
import { IconButton } from './actions';
import { Copy } from './primitives';

export type SheetProps = { title: string; open: boolean; close: () => void; children: ReactNode };

export function Sheet({ title, open, close, children }: SheetProps) {
  const { colors } = usePreviewTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent onRequestClose={close} animationType="none">
      <KeyboardAvoidingView
        accessibilityViewIsModal
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.55)' }}
      >
        <View
          style={{
            maxHeight: '85%',
            width: '100%',
            maxWidth: 560,
            alignSelf: 'center',
            backgroundColor: colors.surface,
            borderTopLeftRadius: radii.card,
            borderTopRightRadius: radii.card,
            padding: spacing.md,
            paddingBottom: bottom + spacing.md,
          }}
        >
          <SheetHeader title={title} close={close} />
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: spacing.xs }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function SheetHeader({
  title,
  close,
  titleId,
}: {
  title: string;
  close: () => void;
  titleId?: string;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
      }}
    >
      <Copy nativeID={titleId} variant="heading" accessibilityRole="header" style={{ flex: 1 }}>
        {title}
      </Copy>
      <IconButton icon={X} accessibilityLabel={`Close ${title.toLowerCase()}`} onPress={close} />
    </View>
  );
}
