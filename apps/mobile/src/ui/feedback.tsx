import { ActivityIndicator, StyleSheet, View, type DimensionValue } from 'react-native';
import {
  CircleAlert,
  CircleCheck,
  Info,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react-native';
import { radii, spacing, type ThemeColors } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../design/theme';
import { Button } from './actions';
import { progressPercent, projectStatuses } from './behavior';
import { Copy, Glyph } from './primitives';

type AlertTone = 'info' | 'success' | 'warning' | 'error';
function toneColors(c: ThemeColors, tone: AlertTone | 'neutral') {
  return {
    info: [c.selectedSurface, c.selectedText],
    success: [c.successSurface, c.successText],
    warning: [c.warningSurface, c.warningText],
    error: [c.errorSurface, c.errorText],
    neutral: [c.surface, c.textSecondary],
  }[tone] as [string, string];
}

const alertIcons = { info: Info, success: CircleCheck, warning: TriangleAlert, error: CircleAlert };

export function StatusBadge({
  status,
  appearance = 'badge',
}: {
  status: keyof typeof projectStatuses;
  appearance?: 'badge' | 'inline';
}) {
  const { colors } = usePreviewTheme();
  const { label, tone } = projectStatuses[status];
  const [backgroundColor, color] = toneColors(colors, tone);
  return (
    <Copy
      variant="caption"
      tone={color}
      style={appearance === 'badge' ? [styles.badge, { backgroundColor }] : styles.inlineStatus}
    >
      {label}
    </Copy>
  );
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  action?: { label: string; onPress: () => void };
}) {
  const { colors } = usePreviewTheme();
  return (
    <View style={styles.empty}>
      {icon && <Glyph icon={icon} color={colors.textSecondary} />}
      <Copy variant="control">{title}</Copy>
      {!!description && <Copy tone={colors.textSecondary}>{description}</Copy>}
      {action && <Button {...action} />}
    </View>
  );
}

export function LoadingIndicator({ label = 'Loading' }: { label?: string }) {
  const { colors } = usePreviewTheme();
  return (
    <View
      style={styles.loading}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
    >
      <ActivityIndicator color={colors.primary} aria-hidden />
      <Copy variant="caption">{label}</Copy>
    </View>
  );
}

export function Skeleton({ widths = ['72%', '48%'] }: { widths?: readonly DimensionValue[] }) {
  const { colors } = usePreviewTheme();
  return (
    <View
      style={styles.stack}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    >
      {widths.map((width, index) => (
        <View
          key={index}
          style={{
            width,
            height: spacing.md,
            borderRadius: spacing.xs,
            backgroundColor: colors.divider,
          }}
        />
      ))}
    </View>
  );
}

export function InlineAlert({
  variant,
  title,
  message,
}: {
  variant: AlertTone;
  title: string;
  message?: string;
}) {
  const { colors } = usePreviewTheme();
  const [tint, color] = toneColors(colors, variant);
  const framed = variant === 'error' || (variant === 'warning' && Boolean(message));
  const Icon = alertIcons[variant];
  return (
    <View
      accessibilityLiveRegion={variant === 'error' ? 'assertive' : 'polite'}
      style={[
        styles.alert,
        framed && styles.framed,
        framed && {
          backgroundColor: variant === 'error' ? tint : colors.surface,
          borderColor: variant === 'error' ? color : colors.divider,
        },
      ]}
    >
      <View style={styles.alertIcon}>
        <Icon size={spacing.lg} strokeWidth={2} color={color} aria-hidden />
      </View>
      <View style={styles.flex}>
        <Copy variant={framed ? 'control' : 'caption'} tone={color}>
          {title}
        </Copy>
        {!!message && (
          <Copy variant="caption" tone={framed ? color : colors.textSecondary}>
            {message}
          </Copy>
        )}
      </View>
    </View>
  );
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const { colors } = usePreviewTheme();
  const percent = progressPercent(value);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={styles.stack}
    >
      <View style={styles.progressLabel}>
        <Copy variant="control" style={styles.flex}>
          {label}
        </Copy>
        <Copy variant="caption" style={styles.percent}>
          {percent}%
        </Copy>
      </View>
      <View style={[styles.track, { backgroundColor: colors.divider }]}>
        <View style={{ width: `${percent}%`, height: '100%', backgroundColor: colors.primary }} />
      </View>
    </View>
  );
}

export function OfflineBanner({ message }: { message?: string }) {
  return <InlineAlert variant="warning" title="Offline" {...(message ? { message } : {})} />;
}

export type UploadState =
  | { kind: 'pending' }
  | { kind: 'uploading'; progress: number }
  | { kind: 'queued' }
  | { kind: 'complete' }
  | { kind: 'failed' };
export function UploadStatus({ state }: { state: UploadState }) {
  switch (state.kind) {
    case 'uploading':
      return <ProgressBar value={state.progress} label="Uploading" />;
    case 'pending':
      return <InlineAlert variant="warning" title="Awaiting upload" />;
    case 'queued':
      return <InlineAlert variant="warning" title="Queued for upload" />;
    case 'complete':
      return <InlineAlert variant="success" title="Upload complete" />;
    case 'failed':
      return <InlineAlert variant="error" title="Upload failed" />;
  }
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: spacing.xs,
  },
  empty: { alignItems: 'flex-start', gap: spacing.sm, paddingVertical: spacing.sm },
  loading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stack: { gap: spacing.sm },
  inlineStatus: { flexShrink: 1 },
  alert: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  framed: { padding: spacing.md, borderRadius: radii.button, borderWidth: 1 },
  alertIcon: { paddingTop: 2 },
  percent: { fontVariant: ['tabular-nums'] },
  progressLabel: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  track: { height: spacing.xs, borderRadius: spacing.xs, overflow: 'hidden' },
});
