import { useState } from 'react';
import { View } from 'react-native';

import { Button, Select, TextField } from '@/components/ui';
import { INDIAN_STATES } from '@/lib/format';
import type { Address } from '@/lib/types';
import { checkAddress, type Errors } from '@/lib/validation';
import { space } from '@/theme';

export type AddressValues = {
  address_type: 'REGISTERED' | 'BILLING' | 'SHIPPING';
  label: string;
  line1: string;
  line2: string;
  locality: string;
  city: string;
  district: string;
  state: string;
  state_code: string;
  pin_code: string;
  country: string;
  contact_person: string;
  contact_phone: string;
};

const blank = (type: AddressValues['address_type']): AddressValues => ({
  address_type: type,
  label: '',
  line1: '',
  line2: '',
  locality: '',
  city: '',
  district: '',
  state: '',
  state_code: '',
  pin_code: '',
  country: 'India',
  contact_person: '',
  contact_phone: '',
});

export const toValues = (a: Partial<Address> & { address_type: AddressValues['address_type'] }): AddressValues => {
  const b = blank(a.address_type);
  return Object.fromEntries(Object.entries(b).map(([k, v]) => [k, (a as Record<string, unknown>)[k] ?? v])) as AddressValues;
};

/** The website's address form: type, label, lines, city, state (fills the state code), PIN, contact. */
export function AddressForm({
  initial,
  lockType,
  busy,
  submitLabel = 'Save address',
  onSubmit,
}: {
  initial: Partial<Address> & { address_type: AddressValues['address_type'] };
  lockType?: boolean;
  busy?: boolean;
  submitLabel?: string;
  onSubmit: (v: AddressValues) => void;
}) {
  const [v, setV] = useState<AddressValues>(() => toValues(initial));
  const [errors, setErrors] = useState<Errors>({});
  const set = (k: keyof AddressValues) => (t: string) => setV((x) => ({ ...x, [k]: t }));
  const submit = () => {
    const e = checkAddress(v as unknown as Record<string, string>);
    setErrors(e);
    if (Object.keys(e).length === 0) onSubmit({ ...v, line1: v.line1.trim(), city: v.city.trim(), pin_code: v.pin_code.trim() });
  };
  return (
    <View style={{ gap: space.md }}>
      {!lockType && (
        <Select
          label="Address type"
          value={v.address_type}
          options={[
            { value: 'SHIPPING', label: 'Shipping' },
            { value: 'BILLING', label: 'Billing' },
          ]}
          onChange={(t) => setV((x) => ({ ...x, address_type: t as AddressValues['address_type'] }))}
        />
      )}
      <TextField label="Label (optional)" placeholder="e.g. Main store" value={v.label} onChangeText={set('label')} maxLength={60} />
      <TextField label="Address line 1 *" value={v.line1} onChangeText={set('line1')} error={errors.line1} maxLength={200} />
      <TextField label="Address line 2" value={v.line2} onChangeText={set('line2')} maxLength={200} />
      <TextField label="Locality" value={v.locality} onChangeText={set('locality')} maxLength={100} />
      <TextField label="City *" value={v.city} onChangeText={set('city')} error={errors.city} maxLength={100} />
      <TextField label="District" value={v.district} onChangeText={set('district')} maxLength={100} />
      <Select
        label="State *"
        searchable
        value={v.state}
        error={errors.state ?? errors.state_code}
        options={INDIAN_STATES.map((s) => ({ value: s.name, label: s.name }))}
        onChange={(name) => setV((x) => ({ ...x, state: name, state_code: INDIAN_STATES.find((s) => s.name === name)?.code ?? '' }))}
      />
      <TextField label="PIN code *" keyboardType="number-pad" maxLength={6} value={v.pin_code} onChangeText={set('pin_code')} error={errors.pin_code} />
      <TextField label="Contact person" value={v.contact_person} onChangeText={set('contact_person')} maxLength={100} />
      <TextField label="Contact phone" keyboardType="phone-pad" maxLength={10} value={v.contact_phone} onChangeText={set('contact_phone')} error={errors.contact_phone} />
      <Button title={submitLabel} loading={busy} onPress={submit} />
    </View>
  );
}
