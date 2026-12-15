import { useLocalSearchParams, useRouter } from 'expo-router';
import { CustomerEditor } from '../../../../contacts/customer-editor';
import { ContactScreen } from '../../../../contacts/screen';
import { EmptyState } from '../../../../ui/feedback';
import { useWorkspace } from '../../../../workday/store';

export default function EditCustomer() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { workspace } = useWorkspace();
  const customer = workspace.customers.find((item) => item.id === id);
  if (customer) return <CustomerEditor key={customer.id} customer={customer} />;
  return (
    <ContactScreen title="Edit customer" back={() => router.replace('/customers')}>
      <EmptyState title="Customer unavailable" />
    </ContactScreen>
  );
}
