import type { ReactNode } from 'react';
import { Alert } from 'react-native';

export type ConfirmationProps = {
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel?: () => void;
  children: (open: () => void) => ReactNode;
};

export function ConfirmationDialog({
  title,
  message,
  confirmLabel,
  destructive = false,
  onConfirm,
  onCancel,
  children,
}: ConfirmationProps) {
  return children(() =>
    Alert.alert(
      title,
      message,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => onCancel?.() },
        { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: onConfirm },
      ],
      { cancelable: true, onDismiss: () => onCancel?.() },
    ),
  );
}
