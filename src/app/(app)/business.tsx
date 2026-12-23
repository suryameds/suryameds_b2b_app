import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { LicenceList } from '@/components/org-sections';
import { AppText, Button, Card, ErrorState, Field, Fields, LoadingState, Row, Screen, SectionTitle, Select, StatusBadge, TextField } from '@/components/ui';
import { api } from '@/lib/api';
import { useOrg } from '@/lib/queries';
import { toast } from '@/lib/toast';
import { checkBusiness, type Errors } from '@/lib/validation';
import { space } from '@/theme';

const FIELDS = [
  ['business_name', 'Business name'],
  ['legal_name', 'Legal name (re-verification required)'],
  ['contact_person', 'Contact person'],
  ['primary_phone', 'Phone'],
  ['primary_email', 'Email'],
  ['website', 'Website'],
] as const;

export default function Business() {
  const qc = useQueryClient();
  const q = useOrg();
  const [editing, setEditing] = useState(false);
  const [v, setV] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  if (q.isLoading)
    return (
      <Screen title="Business profile" back>
        <LoadingState label="Loading business profile…" variant="detail" />
      </Screen>
    );
  if (q.isError || !q.data)
    return (
      <Screen title="Business profile" back>
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </Screen>
    );

  const { org, businessTypes, licences, role } = q.data;
  const canEdit = role === 'BUSINESS_ADMIN';
  const start = () => {
    setV({
      business_name: org.business_name ?? '',
      legal_name: org.legal_name ?? '',
      business_type: org.business_type ?? '',
      contact_person: org.contact_person ?? '',
      primary_phone: org.primary_phone ?? '',
      primary_email: org.primary_email ?? '',
      website: org.website ?? '',
    });
    setErrors({});
    setEditing(true);
  };
  const save = async () => {
    const e = checkBusiness(v);
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await api('org/business', Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.trim()])));
      toast(v.legal_name.trim() !== (org.legal_name ?? '') ? 'Saved. Legal name change will be re-verified.' : 'Profile updated');
      setEditing(false);
      qc.invalidateQueries({ queryKey: ['org'] });
      qc.invalidateQueries({ queryKey: ['me'] });
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Business profile" back onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      <Card style={{ gap: space.md }}>
        <SectionTitle action={canEdit && !editing ? <Button small variant="outline" title="Edit" onPress={start} /> : <StatusBadge status={org.status} />}>Business details</SectionTitle>
        {editing ? (
          <>
            {FIELDS.map(([k, label]) => (
              <TextField
                key={k}
                label={label}
                value={v[k]}
                onChangeText={(t) => setV({ ...v, [k]: t })}
                error={errors[k]}
                keyboardType={k === 'primary_phone' ? 'phone-pad' : k === 'primary_email' ? 'email-address' : k === 'website' ? 'url' : 'default'}
                autoCapitalize={k === 'primary_email' || k === 'website' ? 'none' : 'words'}
                maxLength={k === 'primary_phone' ? 10 : 200}
              />
            ))}
            <Select label="Business type" value={v.business_type} error={errors.business_type} options={businessTypes.map((t) => ({ value: t.code, label: t.label }))} onChange={(t) => setV({ ...v, business_type: t })} />
            <Row>
              <Button title="Save changes" loading={busy} onPress={save} />
              <Button title="Cancel" variant="ghost" onPress={() => setEditing(false)} />
            </Row>
          </>
        ) : (
          <Fields>
            <Field label="Business name" value={org.business_name} />
            <Field label="Legal name" value={org.legal_name} />
            <Field label="Business type" value={businessTypes.find((t) => t.code === org.business_type)?.label} />
            <Field label="Organization code" value={org.org_code} mono />
            <Field label="Contact" value={org.contact_person} />
            <Field label="Phone" value={org.primary_phone} />
            <Field label="Email" value={org.primary_email} />
            <Field label="Website" value={org.website} />
          </Fields>
        )}
      </Card>
      <Card style={{ gap: space.md }}>
        <SectionTitle>Tax information</SectionTitle>
        <Fields>
          <Field label="GSTIN" value={org.gstin} mono />
          <Field label="PAN" value={org.pan} mono />
          <Field label="State" value={`${org.state ?? ''} (${org.state_code ?? ''})`} />
        </Fields>
        <AppText size="xs" tone="muted">
          To change GSTIN or PAN, contact our compliance team — these are verified details.
        </AppText>
      </Card>
      <Card style={{ gap: space.md }}>
        <SectionTitle>Drug licences</SectionTitle>
        <LicenceList licences={licences} />
      </Card>
    </Screen>
  );
}
