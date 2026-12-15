import { useState } from 'react';
import { useRouter } from 'expo-router';
import { TextArea, TextInput } from '../ui/forms';
import { useWorkspace } from '../workday/store';
import type { Customer } from '../workday/model';
import { customerDraft, validateCustomer } from './data';
import { RecordEditor } from './editor';
import { ContactFields } from './contact-fields';

export function CustomerEditor({ customer }: { customer?: Customer }) {
  const router = useRouter();
  const { saveCustomer } = useWorkspace();
  const [initial] = useState(() => customerDraft(customer));

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace('/customers');
  }

  return (
    <RecordEditor
      title={customer ? 'Edit customer' : 'Add customer'}
      saveLabel={customer ? 'Save changes' : 'Add customer'}
      initial={initial}
      validate={validateCustomer}
      back={back}
      commit={(draft) => {
        const id = saveCustomer(draft, customer?.id);
        if (!id) return;
        return customer
          ? back
          : () => router.replace({ pathname: '/customers/[id]', params: { id } });
      }}
    >
      {(draft, patch, errors) => (
        <>
          <TextInput
            label="Customer name (required)"
            autoCapitalize="words"
            value={draft.name}
            maxLength={100}
            onChangeText={(name) => patch({ name })}
            {...(errors.name ? { error: errors.name } : {})}
          />
          <TextInput
            label="Company (optional)"
            autoCapitalize="words"
            value={draft.company}
            maxLength={100}
            onChangeText={(company) => patch({ company })}
          />
          <ContactFields draft={draft} onChange={patch} errors={errors} />
          <TextArea
            label="Notes (optional)"
            value={draft.notes}
            maxLength={1000}
            onChangeText={(notes) => patch({ notes })}
          />
        </>
      )}
    </RecordEditor>
  );
}
