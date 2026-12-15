import { useId } from 'react';
import { Platform, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { dark, radii, sizing, spacing, typography } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../design/theme';
import { IconButton } from '../ui/actions';
import { Copy } from '../ui/primitives';
import { atLocalDay, formatDate, formatTime, localDateText } from './model';

export function ScheduleFields({
  date,
  time,
  change,
  dateError,
  timeError,
}: {
  date: string;
  time: string;
  change: (field: 'date' | 'time', value: string) => void;
  dateError: string | undefined;
  timeError: string | undefined;
}) {
  const { colors } = usePreviewTheme();
  const fieldId = useId();
  const now = new Date();
  const day = date ? new Date(`${date}T12:00`) : now;
  const point = time ? new Date(`2000-01-01T${time}`) : now;
  return (
    <View style={{ gap: spacing.md }}>
      {(['date', 'time'] as const).map((kind) => {
        const isDate = kind === 'date';
        const error = isDate ? dateError : timeError;
        const label = isDate ? 'Scheduled date' : 'Scheduled time';
        const value = isDate ? date : time;
        const shown = isDate ? formatDate(day.getTime()) : formatTime(point.getTime());
        function step(direction: number) {
          const next = isDate
            ? atLocalDay(day, direction, 12)
            : point.getTime() + direction * 15 * 60000;
          change(kind, localDateText(next)[kind]);
        }
        return (
          <View key={kind} style={{ gap: spacing.xs }}>
            <Copy variant="control">{label}</Copy>
            {Platform.OS === 'web' ? (
              <input
                type={kind}
                aria-label={label}
                aria-invalid={!!error}
                aria-describedby={error ? `${fieldId}-${kind}-error` : undefined}
                value={value}
                {...(isDate ? { min: localDateText(now.getTime()).date } : {})}
                onChange={(event) => change(kind, event.currentTarget.value)}
                style={{
                  boxSizing: 'border-box',
                  minWidth: 0,
                  width: '100%',
                  minHeight: sizing.touchTarget,
                  padding: '8px 12px',
                  color: colors.text,
                  colorScheme: colors.background === dark.background ? 'dark' : 'light',
                  background: colors.surface,
                  border: `1px solid ${error ? colors.errorText : colors.border}`,
                  borderRadius: radii.button,
                  fontFamily: 'Inter-400, system-ui',
                  fontSize: typography.body.fontSize,
                }}
              />
            ) : (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <IconButton
                  icon={ChevronLeft}
                  accessibilityLabel={isDate ? 'Previous day' : '15 minutes earlier'}
                  onPress={() => step(-1)}
                />
                <Copy variant="control" accessibilityLiveRegion="polite">
                  {shown}
                </Copy>
                <IconButton
                  icon={ChevronRight}
                  accessibilityLabel={isDate ? 'Next day' : '15 minutes later'}
                  onPress={() => step(1)}
                />
              </View>
            )}
            {error && (
              <Copy
                nativeID={`${fieldId}-${kind}-error`}
                variant="caption"
                tone={colors.errorText}
                accessibilityLiveRegion="polite"
              >
                {error}
              </Copy>
            )}
          </View>
        );
      })}
    </View>
  );
}
