import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { dark, radii, spacing } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../design/theme';
import { Copy, touchSize } from '../ui/primitives';

export function PhotoTabs<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { colors } = usePreviewTheme();
  const [focused, setFocused] = useState<T>();
  return (
    <ScrollView
      horizontal
      accessibilityLabel={label}
      keyboardShouldPersistTaps="handled"
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
      contentContainerStyle={{
        flexGrow: 1,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: colors.divider,
      }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            aria-pressed={selected}
            onFocus={() => setFocused(option.value)}
            onBlur={() => setFocused(undefined)}
            onPress={() => onChange(option.value)}
            style={{
              ...touchSize,
              flexGrow: 1,
              paddingHorizontal: spacing.sm,
              paddingVertical: spacing.sm,
              justifyContent: 'center',
              alignItems: 'center',
              borderWidth: 2,
              borderColor: focused === option.value ? colors.focus : 'transparent',
              borderBottomColor:
                focused === option.value ? colors.focus : selected ? colors.link : 'transparent',
            }}
          >
            <Copy variant="control" tone={selected ? colors.link : colors.textSecondary}>
              {option.label}
            </Copy>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function PhotoSegments<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T | undefined;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  const { colors } = usePreviewTheme();
  const [focused, setFocused] = useState<T>();
  return (
    <View
      accessibilityLabel={label}
      style={{ flexDirection: 'row', borderRadius: radii.button, backgroundColor: colors.surface }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected, disabled }}
            aria-pressed={selected}
            disabled={disabled}
            onFocus={() => setFocused(option.value)}
            onBlur={() => setFocused(undefined)}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => ({
              ...touchSize,
              flex: 1,
              padding: spacing.xs,
              justifyContent: 'center',
              alignItems: 'center',
              borderRadius: radii.button,
              borderWidth: 2,
              borderColor: focused === option.value ? colors.focus : 'transparent',
              backgroundColor:
                selected && !disabled
                  ? colors.selectedSurface
                  : pressed
                    ? colors.background
                    : 'transparent',
            })}
          >
            <Copy
              variant="control"
              tone={selected && !disabled ? colors.selectedText : colors.textSecondary}
              style={{ textAlign: 'center' }}
            >
              {option.label}
            </Copy>
          </Pressable>
        );
      })}
    </View>
  );
}

export function PhotoCheck({ checked }: { checked: boolean }) {
  const { colors } = usePreviewTheme();
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        right: spacing.xs,
        top: spacing.xs,
        width: 22,
        height: 22,
        borderRadius: 11,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: checked ? colors.primary : dark.background,
        borderWidth: 1,
        borderColor: dark.text,
      }}
    >
      {checked && <Check size={15} strokeWidth={2.5} color={colors.onPrimary} aria-hidden />}
    </View>
  );
}
