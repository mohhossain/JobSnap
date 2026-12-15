import { Fragment, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Linking, StyleSheet, View } from 'react-native';
import { Ellipsis, Mail, Phone, Plus } from 'lucide-react-native';
import { spacing } from '@jobsnap/design-tokens';
import { contactHref } from '../../../../contacts/data';
import { ContactDetails, ContactIdentity } from '../../../../contacts/identity';
import { ContactScreen } from '../../../../contacts/screen';
import { usePreviewTheme } from '../../../../design/theme';
import { Button, IconButton } from '../../../../ui/actions';
import { ConfirmationDialog } from '../../../../ui/confirmation';
import { EmptyState, InlineAlert, StatusBadge } from '../../../../ui/feedback';
import { Divider, ListItem, SectionHeader } from '../../../../ui/layout';
import { Sheet } from '../../../../ui/sheet';
import { Copy } from '../../../../ui/primitives';
import { useWorkspace } from '../../../../workday/store';

export default function CustomerDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = usePreviewTheme();
  const { workspace, archiveCustomer } = useWorkspace();
  const [contactError, setContactError] = useState('');
  const [actionsOpen, setActionsOpen] = useState(false);
  const customer = workspace.customers.find((item) => item.id === id);
  function back() {
    if (router.canGoBack()) router.back();
    else router.replace('/customers');
  }

  if (!customer)
    return (
      <ContactScreen title="Customer" back={back}>
        <EmptyState title="Customer unavailable" />
      </ContactScreen>
    );

  const { company, phone, email, address, notes, archived } = customer;
  const projects = workspace.projects
    .filter((item) => item.customerId === id)
    .sort((a, b) => b.updatedAt - a.updatedAt);
  const tel = contactHref('phone', phone ?? '');
  const mail = contactHref('email', email ?? '');
  function openContact(url: string, message: string) {
    setContactError('');
    void Linking.openURL(url).catch(() => setContactError(message));
  }

  return (
    <ContactScreen
      title="Customer"
      back={back}
      action={
        <View style={styles.headerActions}>
          <Button
            label="Edit"
            accessibilityLabel="Edit customer"
            variant="ghost"
            onPress={() => router.push({ pathname: '/customers/[id]/edit', params: { id } })}
          />
          {!archived && (
            <IconButton
              icon={Ellipsis}
              variant="quiet"
              accessibilityLabel="Customer actions"
              onPress={() => setActionsOpen(true)}
            />
          )}
        </View>
      }
    >
      <ContactIdentity name={customer.name} detail={company} />
      {archived ? (
        <View style={styles.section}>
          <StatusBadge status="archived" appearance="inline" />
          <Button
            label="Restore customer"
            variant="outline"
            onPress={() => archiveCustomer(id, false)}
          />
        </View>
      ) : (
        <Button
          label="New job"
          leadingIcon={Plus}
          onPress={() =>
            router.push({
              pathname: '/workday/[panel]',
              params: { panel: 'new-job', customerId: id },
            })
          }
        />
      )}
      <Sheet title="Customer actions" open={actionsOpen} close={() => setActionsOpen(false)}>
        <ConfirmationDialog
          title="Archive customer?"
          message="Existing projects stay linked to this customer. Restore the customer to select them for new jobs."
          confirmLabel="Archive customer"
          onConfirm={() => {
            archiveCustomer(id, true);
            setActionsOpen(false);
          }}
        >
          {(open) => <ListItem title="Archive customer" onPress={open} />}
        </ConfirmationDialog>
      </Sheet>
      <View style={styles.section}>
        <SectionHeader title="Contact" />
        {phone || email || address ? (
          <>
            <ContactDetails
              items={[
                ['Phone', phone ?? ''],
                ['Email', email ?? ''],
                ['Address', address ?? ''],
              ]}
            />
            {(tel || mail) && (
              <View style={styles.actions}>
                {tel && (
                  <Button
                    label="Call"
                    accessibilityLabel={`Call ${customer.name}`}
                    variant="outline"
                    leadingIcon={Phone}
                    onPress={() => openContact(tel, 'A calling app could not be opened.')}
                  />
                )}
                {mail && (
                  <Button
                    label="Email"
                    accessibilityLabel={`Email ${customer.name}`}
                    variant="outline"
                    leadingIcon={Mail}
                    onPress={() => openContact(mail, 'An email app could not be opened.')}
                  />
                )}
              </View>
            )}
          </>
        ) : (
          <Copy tone={colors.textSecondary}>No contact details added.</Copy>
        )}
        {!!contactError && <InlineAlert variant="warning" title={contactError} />}
      </View>
      {!!notes && (
        <View style={styles.section}>
          <SectionHeader title="Notes" />
          <Copy>{notes}</Copy>
        </View>
      )}
      <Divider />
      <View style={styles.section}>
        <SectionHeader title="Projects" />
        {projects.length ? (
          projects.map((project) => (
            <Fragment key={project.id}>
              <ListItem
                title={project.title}
                strongTitle
                {...(project.address ? { detail: project.address } : {})}
                accessory={
                  <StatusBadge
                    status={project.status === 'active' ? 'inProgress' : project.status}
                    appearance="inline"
                  />
                }
                onPress={() =>
                  router.push({ pathname: '/project-preview/[id]', params: { id: project.id } })
                }
              />
              <Divider />
            </Fragment>
          ))
        ) : (
          <Copy tone={colors.textSecondary}>No projects yet.</Copy>
        )}
      </View>
    </ContactScreen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
