import { useId, useState, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  TextInput as NativeInput,
  View,
  type TextInputProps,
} from 'react-native';
import { Check, Search, X } from 'lucide-react-native';
import { radii, spacing, typography } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../design/theme';
import { IconButton } from './actions';
import { Copy, Glyph, touchSize } from './primitives';

type FieldProps = Omit<
  TextInputProps,
  'style' | 'editable' | 'multiline' | 'accessibilityLabel'
> & {
  label: string;
  helper?: string;
  compact?: boolean;
  error?: string;
  disabled?: boolean;
};

function Field({
  label,
  compact = false,
  helper,
  error,
  disabled = false,
  multiline = false,
  shortArea = false,
  prefix,
  suffix,
  onFocus,
  onBlur,
  ...props
}: FieldProps & {
  multiline?: boolean;
  prefix?: ReactNode;
  suffix?: ReactNode;
  shortArea?: boolean;
}) {
  const { colors, fontsLoaded } = usePreviewTheme();
  const [focused, setFocused] = useState(false);
  const id = useId();
  const description = error ?? helper;
  return (
    <View style={styles.field}>
      {!compact && <Copy variant="control">{label}</Copy>}
      <View
        style={[
          styles.inputFrame,
          {
            borderWidth: 1,
            ...(focused && Platform.OS === 'web'
              ? { outlineColor: colors.focus, outlineWidth: 1, outlineStyle: 'solid' }
              : {}),
            ...(focused && Platform.OS !== 'web' ? { borderWidth: 2 } : {}),
            borderColor: focused
              ? colors.focus
              : error
                ? colors.errorText
                : disabled
                  ? colors.divider
                  : colors.border,
            backgroundColor: disabled || props.readOnly ? colors.background : colors.surface,
          },
        ]}
      >
        {prefix}
        <NativeInput
          {...props}
          accessibilityLabel={label}
          accessibilityHint={Platform.OS === 'web' ? undefined : description}
          aria-describedby={Platform.OS === 'web' && description ? id : undefined}
          aria-invalid={Boolean(error)}
          accessibilityState={{ disabled }}
          editable={!disabled}
          multiline={multiline}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          placeholderTextColor={colors.textSecondary}
          selectionColor={colors.focus}
          style={[
            styles.input,
            multiline && (shortArea ? styles.shortArea : styles.area),
            {
              color: disabled ? colors.textSecondary : colors.text,
              // The frame provides the visible focus boundary on web.
              ...(Platform.OS === 'web'
                ? { outlineStyle: 'solid', outlineColor: 'transparent', outlineWidth: 0 }
                : {}),
              fontFamily: fontsLoaded ? 'Inter-400' : undefined,
            },
          ]}
        />
        {suffix}
      </View>
      {!!description && (
        <Copy
          nativeID={id}
          variant="caption"
          accessibilityLiveRegion={error ? 'polite' : 'none'}
          tone={error ? colors.errorText : colors.textSecondary}
        >
          {error ? `Error: ${error}` : helper}
        </Copy>
      )}
    </View>
  );
}

export function TextInput(props: FieldProps) {
  return <Field {...props} />;
}
export function TextArea(props: FieldProps & { shortArea?: boolean }) {
  return <Field {...props} multiline />;
}
export function SearchInput({ onClear, ...props }: FieldProps & { onClear?: () => void }) {
  const { colors } = usePreviewTheme();
  return (
    <Field
      autoCorrect={false}
      returnKeyType="search"
      {...props}
      prefix={<Glyph icon={Search} color={colors.textSecondary} />}
      suffix={
        onClear && props.value ? (
          <IconButton
            icon={X}
            onPress={onClear}
            accessibilityLabel="Clear search"
            disabled={props.disabled ?? false}
          />
        ) : null
      }
    />
  );
}

export function Checkbox({
  label,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const { colors } = usePreviewTheme();
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked, disabled }}
      aria-checked={checked}
      disabled={disabled}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onPress={() => onChange(!checked)}
      style={({ pressed }) => [
        styles.checkRow,
        {
          borderColor: focused ? colors.focus : 'transparent',
          backgroundColor: pressed ? colors.selectedSurface : 'transparent',
        },
      ]}
    >
      <View
        style={[
          styles.check,
          {
            backgroundColor: checked ? (disabled ? colors.border : colors.primary) : colors.surface,
            borderColor: disabled ? colors.border : checked ? colors.primary : colors.border,
          },
        ]}
      >
        {checked && (
          <Check
            aria-hidden
            size={spacing.lg}
            strokeWidth={2}
            color={disabled ? colors.background : colors.onPrimary}
          />
        )}
      </View>
      <Copy style={styles.shrink} tone={disabled ? colors.textSecondary : colors.text}>
        {label}
      </Copy>
    </Pressable>
  );
}

type Segment<T extends string> = { value: T; label: string; disabled?: boolean };
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  options: readonly Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  const { colors } = usePreviewTheme();
  const [focused, setFocused] = useState<T | null>(null);
  return (
    <View
      style={[styles.segments, { backgroundColor: colors.surface, borderColor: colors.divider }]}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
    >
      {options.map((option) => {
        const selected = value === option.value;
        const blocked = disabled || Boolean(option.disabled);
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: selected, disabled: blocked }}
            aria-checked={selected}
            disabled={blocked}
            onFocus={() => setFocused(option.value)}
            onBlur={() => setFocused(null)}
            onPress={() => {
              if (!selected) onChange(option.value);
            }}
            style={({ pressed }) => [
              styles.segment,
              {
                borderColor:
                  focused === option.value
                    ? colors.focus
                    : selected
                      ? colors.primary
                      : 'transparent',
                backgroundColor: selected || pressed ? colors.selectedSurface : 'transparent',
              },
            ]}
          >
            <Copy
              variant="control"
              tone={blocked ? colors.textSecondary : selected ? colors.selectedText : colors.text}
              style={styles.center}
            >
              {option.label}
            </Copy>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  inputFrame: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radii.button,
    paddingHorizontal: spacing.md,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: touchSize.minHeight,
    paddingVertical: spacing.sm,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
  shortArea: { minHeight: spacing.xxl * 2, textAlignVertical: 'top' },
  area: { minHeight: spacing.xxl * 3, textAlignVertical: 'top' },
  checkRow: {
    ...touchSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 2,
    borderRadius: radii.button,
  },
  check: {
    width: spacing.xl,
    height: spacing.xl,
    borderRadius: spacing.xs,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shrink: { flexShrink: 1 },
  segments: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    padding: spacing.xs,
    borderWidth: 1,
    borderRadius: radii.button,
  },
  segment: {
    ...touchSize,
    flexBasis: 76,
    flexGrow: 1,
    borderWidth: 1,
    borderRadius: spacing.xs,
    padding: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { textAlign: 'center' },
});
