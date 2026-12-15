import { useState, type ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, FolderOpen, House, UserRound, Users } from 'lucide-react-native';
import { light, radii, sizing, spacing } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../design/theme';
import { Copy, Glyph } from '../ui/primitives';
import { captureHref, primaryItems } from './config';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];
const icons = {
  index: House,
  projects: FolderOpen,
  capture: Camera,
  customers: Users,
  profile: UserRound,
};

export function PrimaryTabBar({ state }: TabBarProps) {
  const { colors } = usePreviewTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const narrow = width - insets.left - insets.right < 360;
  const [focused, setFocused] = useState<string | null>(null);

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderTopColor: colors.divider,
        borderTopWidth: StyleSheet.hairlineWidth,
        paddingBottom: insets.bottom,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <View style={styles.bar}>
        {primaryItems.map(({ name, href, label }) => {
          const capture = name === 'capture';
          const route = state.routes.find((item) => item.name === name);
          if (!capture && !route) return null;
          const selected = !capture && state.routes[state.index]?.key === route?.key;
          const tint = selected ? colors.link : colors.textSecondary;
          return (
            <Pressable
              key={name}
              accessibilityRole={capture ? 'button' : 'tab'}
              accessibilityLabel={label}
              accessibilityState={capture ? {} : { selected }}
              aria-selected={capture ? undefined : selected}
              onFocus={() =>
                setFocused(
                  Platform.OS !== 'web' || document.activeElement?.matches(':focus-visible')
                    ? name
                    : null,
                )
              }
              onBlur={() => setFocused(null)}
              onPress={() => {
                if (capture) router.navigate(captureHref);
                else if (!selected) router.navigate(href);
              }}
              style={({ pressed }) => [
                styles.item,
                {
                  backgroundColor: pressed ? colors.background : 'transparent',
                  ...(Platform.OS === 'web' ? { outlineWidth: 0 } : {}),
                  borderColor: focused === name ? colors.focus : 'transparent',
                },
              ]}
            >
              <View style={capture ? styles.capture : styles.icon}>
                <Glyph icon={icons[name]} color={capture ? light.onPrimary : tint} />
              </View>
              <Copy
                variant={selected || capture ? 'control' : 'caption'}
                tone={capture ? colors.text : tint}
                style={[styles.label, narrow && styles.labelNarrow]}
              >
                {label}
              </Copy>
              {selected && <View aria-hidden style={[styles.marker, { backgroundColor: tint }]} />}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  item: {
    flex: 1,
    minWidth: sizing.touchTarget,
    minHeight: sizing.touchTarget,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    borderWidth: 2,
    borderRadius: radii.button,
  },
  icon: { height: spacing.xxl, justifyContent: 'center' },
  capture: {
    height: spacing.xxl,
    width: sizing.touchTarget,
    borderRadius: radii.button,
    backgroundColor: light.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { alignSelf: 'stretch', fontSize: 12, lineHeight: 16, textAlign: 'center' },
  labelNarrow: { fontSize: 11 },
  marker: { position: 'absolute', bottom: 1, height: 2, width: spacing.md, borderRadius: 1 },
});
