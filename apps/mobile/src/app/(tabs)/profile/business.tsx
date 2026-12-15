import { useRouter } from 'expo-router';
import { BusinessLogo } from '../../../contacts/business-logo';
import { ContactDetails, ContactIdentity } from '../../../contacts/identity';
import { ContactScreen } from '../../../contacts/screen';
import { usePreviewTheme } from '../../../design/theme';
import { Button } from '../../../ui/actions';
import { Divider } from '../../../ui/layout';
import { Copy } from '../../../ui/primitives';
import { useWorkspace } from '../../../workday/store';

export default function BusinessDetails() {
  const router = useRouter();
  const { colors } = usePreviewTheme();
  const { businessProfile } = useWorkspace();
  const { name, contact, phone, email, address, website, logo } = businessProfile;
  const contactItems = [
    ['Owner or contact', contact],
    ['Phone', phone],
    ['Email', email],
    ['Address', address],
    ['Website', website],
  ].filter((entry): entry is [string, string] => !!entry[0] && !!entry[1]);
  function back() {
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  }
  return (
    <ContactScreen
      title="Business profile"
      back={back}
      action={
        <Button
          label="Edit"
          accessibilityLabel="Edit business profile"
          variant="ghost"
          onPress={() => router.push('/profile/edit-business')}
        />
      }
    >
      <ContactIdentity name={name} {...(logo ? { mark: <BusinessLogo logo={logo} /> } : {})} />
      <Divider />
      {contactItems.length ? (
        <ContactDetails items={contactItems} />
      ) : (
        <Copy tone={colors.textSecondary}>No business contact details added.</Copy>
      )}
    </ContactScreen>
  );
}
