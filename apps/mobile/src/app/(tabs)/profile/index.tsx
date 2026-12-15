import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { spacing } from '@jobsnap/design-tokens';
import { personalAccount } from '../../../contacts/data';
import { BusinessLogo } from '../../../contacts/business-logo';
import { ContactIdentity } from '../../../contacts/identity';
import { ContactScreen } from '../../../contacts/screen';
import { usePreviewTheme } from '../../../design/theme';
import { Button } from '../../../ui/actions';
import { SegmentedControl } from '../../../ui/forms';
import { Divider, ListItem, SectionHeader } from '../../../ui/layout';
import { useWorkspace } from '../../../workday/store';

const themes = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const;

export default function Profile() {
  const router = useRouter();
  const { mode, setMode } = usePreviewTheme();
  const { businessProfile } = useWorkspace();
  return (
    <ContactScreen title="Profile">
      <View style={styles.section}>
        <ContactIdentity
          name={businessProfile.name}
          detail="Business profile"
          {...(businessProfile.logo ? { mark: <BusinessLogo logo={businessProfile.logo} /> } : {})}
        />
        <View style={styles.actions}>
          <Button
            label="View profile"
            accessibilityLabel="View business profile"
            variant="outline"
            onPress={() => router.push('/profile/business')}
          />
          <Button
            label="Edit profile"
            accessibilityLabel="Edit business profile"
            variant="ghost"
            onPress={() => router.push('/profile/edit-business')}
          />
        </View>
      </View>
      <Divider />
      <View style={styles.section}>
        <SectionHeader title="Personal account" />
        <ListItem title={personalAccount.name} detail={personalAccount.email} />
      </View>
      <Divider />
      <View style={styles.section}>
        <SectionHeader title="Appearance" />
        <SegmentedControl
          label="Appearance preference"
          options={themes}
          value={mode}
          onChange={setMode}
        />
      </View>
    </ContactScreen>
  );
}
const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
