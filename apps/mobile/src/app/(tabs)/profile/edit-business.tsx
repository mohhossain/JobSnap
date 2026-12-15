import { useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Trash2 } from 'lucide-react-native';
import { spacing } from '@jobsnap/design-tokens';
import { BusinessLogo } from '../../../contacts/business-logo';
import { ContactFields } from '../../../contacts/contact-fields';
import { logoOptions, validateBusiness, type BusinessProfile } from '../../../contacts/data';
import { RecordEditor } from '../../../contacts/editor';
import { usePreviewTheme } from '../../../design/theme';
import { Button, IconButton } from '../../../ui/actions';
import { TextInput } from '../../../ui/forms';
import { ListItem } from '../../../ui/layout';
import { Copy } from '../../../ui/primitives';
import { Sheet } from '../../../ui/sheet';
import { useWorkspace } from '../../../workday/store';

function LogoEditor({
  logo,
  change,
}: {
  logo: BusinessProfile['logo'];
  change: (logo: BusinessProfile['logo']) => void;
}) {
  const { colors } = usePreviewTheme();
  const [picking, setPicking] = useState(false);
  return (
    <View style={styles.logo}>
      <Copy variant="control">Business logo</Copy>
      <View style={styles.logoRow}>
        {logo ? (
          <BusinessLogo logo={logo} />
        ) : (
          <Copy variant="caption" tone={colors.textSecondary}>
            No logo selected
          </Copy>
        )}
        <Button
          label={logo ? 'Replace logo' : 'Choose logo'}
          variant="outline"
          onPress={() => setPicking(true)}
        />
        {logo && (
          <IconButton
            icon={Trash2}
            accessibilityLabel="Remove logo"
            variant="dangerQuiet"
            onPress={() => change(null)}
          />
        )}
      </View>
      <Sheet title="Choose a sample logo" open={picking} close={() => setPicking(false)}>
        {logoOptions.map(({ id, label }) => (
          <ListItem
            key={id}
            title={label}
            {...(id === logo ? { detail: 'Selected' } : {})}
            accessory={<BusinessLogo logo={id} />}
            onPress={() => {
              change(id);
              setPicking(false);
            }}
          />
        ))}
      </Sheet>
    </View>
  );
}

export default function EditBusiness() {
  const router = useRouter();
  const { businessProfile, updateBusinessProfile } = useWorkspace();
  const [initial] = useState(businessProfile);
  function back() {
    if (router.canGoBack()) router.back();
    else router.replace('/profile/business');
  }
  return (
    <RecordEditor
      title="Edit business profile"
      saveLabel="Save changes"
      initial={initial}
      validate={validateBusiness}
      back={back}
      commit={(draft) => {
        updateBusinessProfile(draft);
        return back;
      }}
    >
      {(draft, patch, errors) => (
        <>
          <TextInput
            label="Business name (required)"
            value={draft.name}
            maxLength={120}
            onChangeText={(name) => patch({ name })}
            {...(errors.name ? { error: errors.name } : {})}
          />
          <TextInput
            label="Owner or contact name (optional)"
            autoCapitalize="words"
            value={draft.contact}
            maxLength={100}
            onChangeText={(contact) => patch({ contact })}
          />
          <LogoEditor logo={draft.logo} change={(logo) => patch({ logo })} />
          <ContactFields draft={draft} onChange={patch} errors={errors} />
          <TextInput
            label="Website (optional)"
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
            value={draft.website}
            maxLength={220}
            onChangeText={(website) => patch({ website })}
            {...(errors.website ? { error: errors.website } : {})}
          />
        </>
      )}
    </RecordEditor>
  );
}
const styles = StyleSheet.create({
  logo: { gap: spacing.xs },
  logoRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
});
