import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { productConfig } from '@jobsnap/core';
import { radii, spacing, themeModes } from '@jobsnap/design-tokens';
import { Button } from '../../ui/actions';
import { usePreviewTheme } from '../../design/theme';
import { SegmentedControl } from '../../ui/forms';
import { Card, ScreenContainer, SectionHeader, Divider } from '../../ui/layout';
import { Copy } from '../../ui/primitives';

const appearances = themeModes.map((value) => ({
  value,
  label: { light: 'Light', dark: 'Dark', system: 'System' }[value],
}));

export default function DesignPreview() {
  const router = useRouter();
  const { colors, mode, setMode } = usePreviewTheme();
  const swatches = [
    ['Primary', colors.primary],
    ['Attention', colors.attention],
    ['Background', colors.background],
    ['Surface', colors.surface],
  ] as const;
  return (
    <ScreenContainer scroll>
      <View style={styles.section}>
        <Copy variant="caption" tone={colors.textSecondary}>
          {productConfig.name} · Design preview
        </Copy>
        <Copy variant="title" accessibilityRole="header">
          Modern Industrial
        </Copy>
      </View>
      <Card>
        <SectionHeader title="Typography" />
        <Copy>Clear, readable text for the job site.</Copy>
        <Copy variant="caption" tone={colors.textSecondary}>
          Inter · Regular, medium, semibold and bold
        </Copy>
      </Card>
      <View style={styles.section}>
        <SectionHeader title="Colors and statuses" />
        <View style={styles.row}>
          {swatches.map(([label, value]) => (
            <View key={label} style={styles.swatch}>
              <View
                style={[styles.sample, { backgroundColor: value, borderColor: colors.border }]}
              />
              <Copy variant="caption">{label}</Copy>
            </View>
          ))}
        </View>
        <View style={styles.row}>
          <Copy variant="caption" tone={colors.successText}>
            Complete
          </Copy>
          <Copy variant="caption" tone={colors.warningText}>
            Pending
          </Copy>
          <Copy variant="caption" tone={colors.errorText}>
            Needs review
          </Copy>
        </View>
      </View>
      <Divider />
      <View style={styles.section}>
        <SectionHeader title="Appearance" />
        <SegmentedControl
          label="Appearance"
          options={appearances}
          value={mode}
          onChange={setMode}
        />
        <Button label="Open app shell" variant="outline" onPress={() => router.replace('/')} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  swatch: { flexGrow: 1, flexBasis: 68, gap: spacing.xs },
  sample: { height: spacing.xxl, borderWidth: 1, borderRadius: radii.button },
});
