import { Fragment, useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { ArrowDownUp, Plus } from 'lucide-react-native';
import { spacing } from '@jobsnap/design-tokens';
import { InitialsAvatar } from '../../../contacts/identity';
import { ContactScreen } from '../../../contacts/screen';
import { searchCustomers } from '../../../contacts/data';
import { usePreviewTheme } from '../../../design/theme';
import { Button } from '../../../ui/actions';
import { EmptyState } from '../../../ui/feedback';
import { SearchInput, SegmentedControl } from '../../../ui/forms';
import { Divider, ListItem } from '../../../ui/layout';
import { Copy } from '../../../ui/primitives';
import { useWorkspace } from '../../../workday/store';

const views = [
  { value: 'active', label: 'Active' },
  { value: 'archived', label: 'Archived' },
] as const;

export default function Customers() {
  const router = useRouter();
  const { workspace } = useWorkspace();
  const { colors } = usePreviewTheme();
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'active' | 'archived'>('active');
  const [descending, setDescending] = useState(false);
  const archived = view === 'archived';
  const customers = searchCustomers(workspace.customers, query, archived, descending);
  const hasCustomers = workspace.customers.some((item) => Boolean(item.archived) === archived);
  const projectCounts = new Map<string, number>();
  for (const project of workspace.projects) {
    projectCounts.set(project.customerId, (projectCounts.get(project.customerId) ?? 0) + 1);
  }
  const add = () => router.push('/customers/new');

  return (
    <ContactScreen
      title="Customers"
      action={
        hasCustomers || archived ? (
          <Button label="Add customer" leadingIcon={Plus} onPress={add} />
        ) : undefined
      }
    >
      <SearchInput
        label="Search customers"
        placeholder="Name, company, or contact"
        value={query}
        onChangeText={setQuery}
        onClear={() => setQuery('')}
      />
      <SegmentedControl label="Customer status" options={views} value={view} onChange={setView} />
      {hasCustomers && (
        <View style={styles.toolbar}>
          <Copy variant="caption" tone={colors.textSecondary} accessibilityLiveRegion="polite">
            {customers.length} {customers.length === 1 ? 'customer' : 'customers'}
          </Copy>
          <Button
            label={descending ? 'Sort Z–A' : 'Sort A–Z'}
            variant="ghost"
            leadingIcon={ArrowDownUp}
            accessibilityLabel={descending ? 'Sort names: Z to A' : 'Sort names: A to Z'}
            onPress={() => setDescending(!descending)}
          />
        </View>
      )}
      {customers.length ? (
        <View>
          {customers.map((customer) => {
            const count = projectCounts.get(customer.id) ?? 0;
            const detail = [customer.company, `${count} ${count === 1 ? 'project' : 'projects'}`]
              .filter(Boolean)
              .join(' · ');
            return (
              <Fragment key={customer.id}>
                <Divider />
                <ListItem
                  title={customer.name}
                  strongTitle
                  accessibilityLabel={`${customer.name} · ${detail}`}
                  leading={<InitialsAvatar name={customer.name} />}
                  detail={detail}
                  onPress={() =>
                    router.push({ pathname: '/customers/[id]', params: { id: customer.id } })
                  }
                />
              </Fragment>
            );
          })}
        </View>
      ) : hasCustomers && query.trim() ? (
        <EmptyState
          title="No matching customers"
          action={{ label: 'Clear search', onPress: () => setQuery('') }}
        />
      ) : (
        <EmptyState
          title={archived ? 'No archived customers' : 'No active customers'}
          action={
            archived
              ? { label: 'Show active customers', onPress: () => setView('active') }
              : { label: 'Add customer', onPress: add }
          }
        />
      )}
    </ContactScreen>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
});
