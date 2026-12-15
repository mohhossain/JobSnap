import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { View } from 'react-native';
import { radii, spacing } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../design/theme';
import { Button } from './actions';
import type { ConfirmationProps } from './confirmation';
import { Copy } from './primitives';

export function ConfirmationDialog({
  title,
  message,
  confirmLabel,
  destructive = false,
  onConfirm,
  onCancel,
  children,
}: ConfirmationProps) {
  const titleId = useId();
  const messageId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const confirmed = useRef(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (open && dialog.current && !dialog.current.open) {
      confirmed.current = false;
      dialog.current.showModal();
    }
  }, [open]);
  const { colors } = usePreviewTheme();
  const style: CSSProperties = {
    background: colors.surface,
    color: colors.text,
    border: `1px solid ${colors.border}`,
    borderRadius: radii.card,
    padding: spacing.lg,
    width: 'min(calc(100% - 32px), 420px)',
    maxHeight: 'calc(100% - 32px)',
    overflowY: 'auto',
  };

  return (
    <>
      {children(() => setOpen(true))}
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        aria-describedby={messageId}
        style={style}
        onClose={() => {
          setOpen(false);
          if (!confirmed.current) onCancel?.();
        }}
      >
        <View style={{ gap: spacing.md }}>
          <Copy nativeID={titleId} variant="heading" accessibilityRole="header">
            {title}
          </Copy>
          <Copy nativeID={messageId}>{message}</Copy>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'flex-end',
              flexWrap: 'wrap',
              gap: spacing.sm,
            }}
          >
            <Button label="Cancel" variant="outline" onPress={() => dialog.current?.close()} />
            <Button
              label={confirmLabel}
              variant={destructive ? 'destructive' : 'primary'}
              onPress={() => {
                confirmed.current = true;
                dialog.current?.close();
                onConfirm();
              }}
            />
          </View>
        </View>
      </dialog>
    </>
  );
}
