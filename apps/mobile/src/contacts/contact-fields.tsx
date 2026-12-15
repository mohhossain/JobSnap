import { TextArea, TextInput } from '../ui/forms';

type ContactValues = { phone: string; email: string; address: string };

export function ContactFields({
  draft,
  onChange,
  errors,
}: {
  draft: ContactValues;
  onChange: (value: Partial<ContactValues>) => void;
  errors: Partial<Record<keyof ContactValues, string>>;
}) {
  return (
    <>
      <TextInput
        label="Phone number (optional)"
        keyboardType="phone-pad"
        value={draft.phone}
        maxLength={32}
        onChangeText={(phone) => onChange({ phone })}
        {...(errors.phone ? { error: errors.phone } : {})}
      />
      <TextInput
        label="Email address (optional)"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        value={draft.email}
        maxLength={254}
        onChangeText={(email) => onChange({ email })}
        {...(errors.email ? { error: errors.email } : {})}
      />
      <TextArea
        label="Address (optional)"
        shortArea
        value={draft.address}
        maxLength={240}
        onChangeText={(address) => onChange({ address })}
      />
    </>
  );
}
