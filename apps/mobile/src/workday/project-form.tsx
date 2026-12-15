import { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { sizing, spacing } from '@jobsnap/design-tokens';
import { searchCustomers } from '../contacts/data';
import { usePreviewTheme } from '../design/theme';
import { Button } from '../ui/actions';
import { SearchInput, SegmentedControl, TextArea, TextInput } from '../ui/forms';
import { Sheet } from '../ui/sheet';
import { ListItem } from '../ui/layout';
import { Copy } from '../ui/primitives';
import {
  atLocalDay,
  blankDraft,
  draftFor,
  localDateText,
  reuseCustomerAddress,
  validateDraft,
  type Customer,
  type JobDraft,
  type Project,
} from './model';
import { ScheduleFields } from './schedule-fields';
import { useWorkspace } from './store';

const startOptions = [
  { value: 'now', label: 'Start now' },
  { value: 'later', label: 'Schedule for later' },
] as const;

export function ProjectForm({
  project,
  initialCustomer,
  onSave,
}: {
  project?: Project;
  initialCustomer?: Customer;
  onSave: (id: string) => void;
}) {
  const { workspace, drafts, setDraft, save } = useWorkspace();
  const { colors } = usePreviewTheme();
  const key = project?.id ?? (initialCustomer ? `new:${initialCustomer.id}` : 'new');
  const [initial] = useState(() =>
    project
      ? draftFor(project)
      : {
          ...blankDraft,
          customerId: initialCustomer?.id ?? '',
        },
  );
  const draft = drafts[key] ?? initial;
  const [attempted, setAttempted] = useState(false);
  const [customerOpen, setCustomerOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [addressOpen, setAddressOpen] = useState(Boolean(draft.address));
  const [details, setDetails] = useState(Boolean(draft.description));
  const submitting = useRef(false);
  const customer = workspace.customers.find((item) => item.id === draft.customerId);
  const name = query.trim();
  const matches = searchCustomers(workspace.customers, query);
  const unavailableCustomer =
    !!draft.customerId && (!customer || (customer.archived && project?.customerId !== customer.id));
  const { errors } = validateDraft(draft, new Date(), project);
  function update(values: Partial<JobDraft>) {
    setDraft(key, { ...draft, ...values });
  }
  function submit() {
    setAttempted(true);
    if (
      Object.keys(validateDraft(draft, new Date(), project).errors).length ||
      unavailableCustomer ||
      submitting.current
    )
      return;
    submitting.current = true;
    const id = save(draft, project?.id);
    setDraft(key);
    onSave(id);
  }

  return (
    <>
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          width: '100%',
          maxWidth: 560,
          alignSelf: 'center',
          padding: sizing.screenPadding,
          gap: spacing.md,
        }}
      >
        <TextInput
          label="Project name"
          placeholder="e.g. Deck refinishing"
          value={draft.title}
          maxLength={120}
          onChangeText={(title) => update({ title })}
          {...(attempted && errors.title ? { error: errors.title } : {})}
        />
        {(!project || project.status === 'active' || project.status === 'scheduled') && (
          <SegmentedControl
            label="Job timing"
            options={startOptions}
            value={draft.scheduled ? 'later' : 'now'}
            onChange={(value) => {
              const scheduled = value === 'later';
              const defaults = localDateText(atLocalDay(new Date(), 1, 8));
              update({ scheduled, ...(scheduled && !draft.date ? defaults : {}) });
            }}
          />
        )}
        {draft.scheduled && (
          <ScheduleFields
            date={draft.date}
            time={draft.time}
            change={(field, value) => update({ [field]: value })}
            dateError={attempted ? errors.date : undefined}
            timeError={attempted ? errors.time : undefined}
          />
        )}

        <View style={{ gap: spacing.xs }}>
          <Copy variant="control">Customer (optional)</Copy>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            <Button
              label={
                customer
                  ? `${customer.name}${customer.archived ? ' (archived)' : ''}`
                  : draft.newCustomer || 'Choose customer'
              }
              variant="outline"
              onPress={() => setCustomerOpen((open) => !open)}
            />
            {(!!draft.customerId || !!draft.newCustomer) && (
              <Button
                label="Clear customer"
                variant="ghost"
                onPress={() => update({ customerId: '', newCustomer: '' })}
              />
            )}
          </View>
          {unavailableCustomer && (
            <Copy variant="caption" tone={colors.errorText} accessibilityLiveRegion="polite">
              Choose an active customer or clear the selection.
            </Copy>
          )}
          <Sheet title="Choose customer" open={customerOpen} close={() => setCustomerOpen(false)}>
            <SearchInput
              label="Find customer"
              placeholder="Name, company, or contact"
              value={query}
              maxLength={254}
              onChangeText={setQuery}
              onClear={() => setQuery('')}
            />
            {matches.map((item) => (
              <ListItem
                key={item.id}
                title={item.name}
                {...(item.company || item.email
                  ? { detail: item.company || item.email || '' }
                  : {})}
                onPress={() => {
                  update({ customerId: item.id, newCustomer: '' });
                  setCustomerOpen(false);
                  setQuery('');
                }}
              />
            ))}
            {name.length > 0 &&
              name.length <= 100 &&
              !workspace.customers.some(
                (item) => !item.archived && item.name.toLowerCase() === name.toLowerCase(),
              ) && (
                <Button
                  label={`Add ${name}`}
                  variant="secondary"
                  onPress={() => {
                    update({ customerId: '', newCustomer: name });
                    setCustomerOpen(false);
                    setQuery('');
                  }}
                />
              )}
            {!matches.length && (
              <Copy variant="caption" tone={colors.textSecondary}>
                No matching active customers.
              </Copy>
            )}
          </Sheet>
        </View>
        <ListItem
          title={addressOpen ? 'Hide job address' : 'Job address (optional)'}
          {...(!addressOpen && draft.address ? { detail: draft.address } : {})}
          onPress={() => setAddressOpen(!addressOpen)}
        />
        {addressOpen && (
          <>
            <TextInput
              label="Job address (optional)"
              placeholder="Street and city"
              value={draft.address}
              maxLength={160}
              onChangeText={(address) => update({ address })}
            />
            {customer?.address && customer.address !== draft.address && (
              <View style={{ alignItems: 'flex-start', gap: spacing.xs }}>
                <Copy variant="caption" tone={colors.textSecondary}>
                  {customer.address}
                </Copy>
                <Button
                  label={draft.address ? 'Replace with customer address' : 'Use customer address'}
                  variant="ghost"
                  onPress={() => setDraft(key, reuseCustomerAddress(draft, customer))}
                />
              </View>
            )}
          </>
        )}
        <View style={{ alignItems: 'flex-start' }}>
          <Button
            label={details ? 'Hide additional details' : 'Additional details'}
            variant="ghost"
            onPress={() => setDetails((shown) => !shown)}
          />
        </View>
        {details && (
          <TextArea
            label="Description (optional)"
            value={draft.description}
            maxLength={1000}
            onChangeText={(description) => update({ description })}
          />
        )}
      </ScrollView>
      <View
        style={{
          width: '100%',
          maxWidth: 560,
          alignSelf: 'center',
          padding: sizing.screenPadding,
          borderTopWidth: 1,
          borderColor: colors.divider,
        }}
      >
        <Button label={project ? 'Save changes' : 'Create job'} onPress={submit} />
      </View>
    </>
  );
}
