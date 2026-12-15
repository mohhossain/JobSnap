import { useId, useLayoutEffect, useRef } from 'react';
import { View } from 'react-native';
import { radii, spacing } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../design/theme';
import { SheetHeader, type SheetProps } from './sheet-native';

export function Sheet({ title, open, close, children }: SheetProps) {
  const { colors } = usePreviewTheme();
  const titleId = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    if (!open || !ref.current) return;
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [open]);
  if (!open) return null;
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      style={{
        margin: 'auto auto 0',
        width: 'min(100%, 560px)',
        boxSizing: 'border-box',
        maxHeight: 'min(85dvh, 640px)',
        overflowY: 'auto',
        color: colors.text,
        background: colors.surface,
        border: `1px solid ${colors.divider}`,
        borderRadius: `${radii.card}px ${radii.card}px 0 0`,
        padding: spacing.md,
      }}
    >
      <SheetHeader title={title} close={close} titleId={titleId} />
      <View style={{ gap: spacing.xs }}>{children}</View>
    </dialog>
  );
}
