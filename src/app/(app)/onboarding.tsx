import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { AddressForm } from '@/components/address-form';
import { LicenceList, DocumentList } from '@/components/org-sections';
import { AppText, Button, BusyOverlay, Card, ErrorState, Field, Fields, LoadingState, Notice, Row, Screen, Select, TextField } from '@/components/ui';
import { api } from '@/lib/api';
import { addressLine, docTypeLabel, INDIAN_STATES } from '@/lib/format';
import { useMe, useOrg } from '@/lib/queries';
import { useSession } from '@/lib/session';
import { toast } from '@/lib/toast';
import type { OrgBundle } from '@/lib/types';
import { checkBusiness, checkTax, type Errors } from '@/lib/validation';
import { colors, maxFormWidth, radius, space } from '@/theme';

const STEPS = ['Account', 'Business', 'Tax', 'Licence', 'Address', 'Documents', 'Review'];

type StepProps = { bundle: OrgBundle; onNext: () => void; onBack: () => void };

function Nav({ onBack, onNext, nextLabel = 'Save & continue', busy }: { onBack?: () => void; onNext: () => void; nextLabel?: string; busy?: boolean }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      {onBack ? <Button title="Back" variant="outline" onPress={onBack} /> : <View />}
      <Button title={nextLabel} loading={busy} onPress={onNext} />
    </Row>
  );
}

function BusinessStep({ bundle, onNext, onBack }: StepProps) {
  const qc = useQueryClient();
  const o = bundle.org;
  const [v, setV] = useState<Record<string, string>>({
    business_name: o.business_name ?? '',
    legal_name: o.legal_name ?? '',
    business_type: o.business_type ?? '',
    contact_person: o.contact_person ?? '',
    primary_phone: o.primary_phone ?? '',
    primary_email: o.primary_email ?? '',
    website: o.website ?? '',
  });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const f = (k: string, label: string, extra: Partial<Parameters<typeof TextField>[0]> = {}) => (
    <TextField label={label} value={v[k]} onChangeText={(t) => setV({ ...v, [k]: t })} error={errors[k]} maxLength={200} {...extra} />
  );
  const next = async () => {
    const e = checkBusiness(v);
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await api('org/business', { ...Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.trim()])), onboarding: true });
      await qc.invalidateQueries({ queryKey: ['org'] });
      onNext();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save';
      if (/email/i.test(msg)) setErrors({ primary_email: msg });
      else toast(msg, 'danger');
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      {f('business_name', 'Business name *')}
      {f('legal_name', 'Legal name *')}
      <Select label="Business type *" value={v.business_type} error={errors.business_type} options={bundle.businessTypes.map((t) => ({ value: t.code, label: t.label }))} onChange={(t) => setV({ ...v, business_type: t })} />
      {f('contact_person', 'Primary contact *')}
      {f('primary_phone', 'Mobile number *', { keyboardType: 'phone-pad', maxLength: 10 })}
      {f('primary_email', 'Business email *', { keyboardType: 'email-address', autoCapitalize: 'none' })}
      {f('website', 'Website', { keyboardType: 'url', autoCapitalize: 'none' })}
      <Nav onBack={onBack} onNext={next} busy={busy} />
    </>
  );
}

function TaxStep({ bundle, onNext, onBack }: StepProps) {
  const qc = useQueryClient();
  const o = bundle.org;
  const [v, setV] = useState({ gstin: o.gstin ?? '', pan: o.pan ?? '', state: o.state ?? '', state_code: o.state_code ?? '' });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  // As on the website: a full GSTIN fills in the PAN and the state.
  const onGstin = (t: string) => {
    const g = t.toUpperCase().replace(/\s/g, '');
    const next = { ...v, gstin: g };
    if (g.length >= 12 && !v.pan) next.pan = g.slice(2, 12);
    if (g.length >= 2) {
      const st = INDIAN_STATES.find((s) => s.code === g.slice(0, 2));
      if (st) Object.assign(next, { state: st.name, state_code: st.code });
    }
    setV(next);
  };
  const go = async () => {
    const e = checkTax(v);
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const r = await api<{ panWarning: boolean }>('org/tax', { gstin: v.gstin.trim().toUpperCase(), pan: v.pan.trim().toUpperCase(), state: v.state, state_code: v.state_code });
      if (r.panWarning) toast('Another business with this PAN exists. Your application will be reviewed for duplicates.', 'info');
      await qc.invalidateQueries({ queryKey: ['org'] });
      onNext();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save';
      if (/GSTIN/i.test(msg)) setErrors({ gstin: msg });
      else toast(msg, 'danger');
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <TextField label="GSTIN *" value={v.gstin} onChangeText={onGstin} error={errors.gstin} autoCapitalize="characters" maxLength={15} />
      <TextField label="PAN *" value={v.pan} onChangeText={(t) => setV({ ...v, pan: t.toUpperCase() })} error={errors.pan} autoCapitalize="characters" maxLength={10} />
      <Select
        label="State *"
        searchable
        value={v.state}
        error={errors.state ?? errors.state_code}
        options={INDIAN_STATES.map((s) => ({ value: s.name, label: `${s.name} (${s.code})` }))}
        onChange={(name) => setV({ ...v, state: name, state_code: INDIAN_STATES.find((s) => s.name === name)?.code ?? '' })}
      />
      <Nav onBack={onBack} onNext={go} busy={busy} />
    </>
  );
}

function LicenceStep({ bundle, onNext, onBack }: StepProps) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      await api('org/step', { step: 'licence' });
      await qc.invalidateQueries({ queryKey: ['org'] });
      onNext();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Add at least one drug licence', 'danger');
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <AppText size="sm" tone="muted">
        Add your drug licence(s). At least one is required.
      </AppText>
      <LicenceList licences={bundle.licences} editable />
      <Nav onBack={onBack} onNext={go} nextLabel="Continue" busy={busy} />
    </>
  );
}

function AddressStep({ bundle, onNext, onBack }: StepProps) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const existing = bundle.addresses.find((a) => a.address_type === 'REGISTERED' && a.is_active);
  return (
    <>
      <AppText size="sm" tone="muted">
        Your registered business address. You can add billing and shipping addresses after approval.
      </AppText>
      <AddressForm
        key={existing?.id ?? 'new'}
        lockType
        initial={existing ? { ...existing, address_type: 'REGISTERED' } : { address_type: 'REGISTERED' }}
        busy={busy}
        submitLabel="Save & continue"
        onSubmit={async (v) => {
          setBusy(true);
          try {
            await api('org/addresses/save', { ...v, address_type: 'REGISTERED', onboarding: true });
            await qc.invalidateQueries({ queryKey: ['org'] });
            onNext();
          } catch (e) {
            toast(e instanceof Error ? e.message : 'Could not save address', 'danger');
          } finally {
            setBusy(false);
          }
        }}
      />
      <Button title="Back" variant="outline" onPress={onBack} />
    </>
  );
}

function DocumentsStep({ bundle, onNext, onBack }: StepProps) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      await api('org/step', { step: 'documents' });
      await qc.invalidateQueries({ queryKey: ['org'] });
      onNext();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Upload a copy of your drug licence', 'danger');
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      {bundle.documents.some((d) => d.is_current && d.document_type === 'DRUG_LICENCE') ? (
        <Notice tone="info">Drug licence uploaded. You can add your GST certificate, PAN and other documents too.</Notice>
      ) : (
        <Notice tone="warning">Required: upload a photo or PDF of your drug licence (choose the type “Drug Licence”). You can also add your GST certificate, PAN and other documents.</Notice>
      )}
      <DocumentList documents={bundle.documents} editable />
      <Nav onBack={onBack} onNext={go} nextLabel="Continue to review" busy={busy} />
    </>
  );
}

function Section({ title, step, onEdit, children }: { title: string; step: number; onEdit: (s: number) => void; children: React.ReactNode }) {
  return (
    <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: space.md, gap: space.sm }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <AppText weight="bold">{title}</AppText>
        <Button small variant="ghost" title="Edit" onPress={() => onEdit(step)} />
      </Row>
      {children}
    </View>
  );
}

function ReviewStep({ bundle, onEdit, onBack }: { bundle: OrgBundle; onEdit: (s: number) => void; onBack: () => void }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const o = bundle.org;
  const reg = bundle.addresses.find((a) => a.address_type === 'REGISTERED' && a.is_active);
  const submit = async () => {
    setBusy(true);
    try {
      const r = await api<{ applicationRef: string }>('org/submit');
      toast(`Application ${r.applicationRef} submitted`);
      await qc.invalidateQueries(); // the signed-in layout then moves to the status screen
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not submit', 'danger');
      setBusy(false);
    }
  };
  return (
    <>
      <Section title="Business" step={1} onEdit={onEdit}>
        <Fields>
          <Field label="Business name" value={o.business_name} />
          <Field label="Legal name" value={o.legal_name} />
          <Field label="Type" value={bundle.businessTypes.find((t) => t.code === o.business_type)?.label} />
          <Field label="Contact" value={o.contact_person} />
          <Field label="Phone" value={o.primary_phone} />
          <Field label="Email" value={o.primary_email} />
        </Fields>
      </Section>
      <Section title="Tax" step={2} onEdit={onEdit}>
        <Fields>
          <Field label="GSTIN" value={o.gstin} mono />
          <Field label="PAN" value={o.pan} mono />
          <Field label="State" value={o.state} />
        </Fields>
      </Section>
      <Section title="Licences" step={3} onEdit={onEdit}>
        {bundle.licences.map((l) => (
          <AppText key={l.id} size="sm">
            {l.licence_number} · expires {l.expiry_date}
          </AppText>
        ))}
      </Section>
      <Section title="Registered address" step={4} onEdit={onEdit}>
        <AppText size="sm">{reg ? addressLine(reg) : '—'}</AppText>
      </Section>
      <Section title="Documents" step={5} onEdit={onEdit}>
        {bundle.documents
          .filter((d) => d.is_current)
          .map((d) => (
            <AppText key={d.id} size="sm">
              {docTypeLabel(d.document_type)} · {d.original_filename}
            </AppText>
          ))}
      </Section>
      <AppText size="xs" tone="muted">
        By submitting you confirm the details are correct. Our team reviews applications and notifies you by email.
      </AppText>
      <Nav onBack={onBack} onNext={submit} nextLabel="Submit application" busy={busy} />
      <BusyOverlay visible={busy} label="Submitting your application…" />
    </>
  );
}

export default function Onboarding() {
  const qc = useQueryClient();
  const router = useRouter();
  const me = useMe();
  const { signOut } = useSession();
  const hasOrg = !!me.data?.membership;
  const org = useOrg(hasOrg);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [stepChoice, setStep] = useState<number | null>(null);

  // A brand-new account has no business yet. Like the website, starting registration creates a draft;
  // someone invited by a colleague joins that business instead.
  const start = () => {
    if (creating) return;
    setCreating(true);
    setCreateError(null);
    api('org/create-draft')
      .then(() => qc.invalidateQueries({ queryKey: ['me'] }))
      .catch((e) => {
        setCreating(false);
        setCreateError(e instanceof Error ? e.message : 'Could not start registration');
      });
  };

  // Start where the user left off (the website's onboarding_step), or at Business when changes were requested.
  const step =
    stepChoice ??
    (org.data ? (org.data.org.status === 'ACTION_REQUIRED' ? 1 : Math.min(Math.max(1, (org.data.org.onboarding_step ?? 2) - 1), 6)) : null);

  const isAdmin = me.data?.membership?.role === 'BUSINESS_ADMIN';
  const header = (
    <Row style={{ justifyContent: 'space-between' }}>
      <AppText size="xl" weight="bold" accessibilityRole="header">
        Business registration
      </AppText>
      <Button small variant="ghost" title="Sign out" onPress={signOut} />
    </Row>
  );

  if (createError)
    return (
      <Screen maxWidth={maxFormWidth + 200}>
        {header}
        <ErrorState error={new Error(createError)} onRetry={start} />
      </Screen>
    );
  if (me.data && !hasOrg)
    return (
      <Screen maxWidth={maxFormWidth + 200}>
        {header}
        <Card style={{ gap: space.md }}>
          <AppText weight="bold">How would you like to continue?</AppText>
          <AppText size="sm" tone="muted">
            Register your business for approval, or join a business account a colleague invited you to.
          </AppText>
          <Button title="Register my business" loading={creating} onPress={start} />
          <Button title="I have an invitation" variant="outline" onPress={() => router.push('/invite')} />
        </Card>
      </Screen>
    );
  if (org.isLoading || step === null)
    return (
      <Screen maxWidth={maxFormWidth + 200}>
        {header}
        {org.isError ? <ErrorState error={org.error} onRetry={() => org.refetch()} /> : <LoadingState label="Preparing your application…" variant="form" />}
      </Screen>
    );
  if (!org.data) return null;
  if (!isAdmin)
    return (
      <Screen maxWidth={maxFormWidth + 200}>
        {header}
        <Notice>Only your business admin can complete the registration. You will get access once the business is approved.</Notice>
      </Screen>
    );

  const bundle = org.data;
  const next = () => setStep(Math.min(6, step + 1));
  const back = () => setStep(Math.max(1, step - 1));
  const props = { bundle, onNext: next, onBack: back };

  return (
    <Screen maxWidth={maxFormWidth + 200}>
      {header}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs }}>
        {STEPS.map((s, i) => {
          const done = i === 0 || i < step;
          const current = i === step;
          return (
            <View
              key={s}
              accessibilityLabel={`Step ${i + 1}: ${s}${current ? ', current' : done ? ', done' : ''}`}
              style={{ paddingHorizontal: space.md, paddingVertical: space.xs, borderRadius: radius.full, backgroundColor: current ? colors.primary : done ? colors.accent : colors.secondary }}>
              <AppText size="xs" weight="medium" style={{ color: current ? colors.primaryText : done ? colors.accentText : colors.textMuted }}>
                {i + 1}. {s}
              </AppText>
            </View>
          );
        })}
      </ScrollView>
      {bundle.org.status === 'ACTION_REQUIRED' && bundle.org.action_required_comment && (
        <Notice tone="warning">
          Reviewer comment: {bundle.org.action_required_comment}
          {bundle.org.action_required_areas?.length ? `\nNeeds attention: ${bundle.org.action_required_areas.join(', ')}` : ''}
        </Notice>
      )}
      <Card style={{ gap: space.md }}>
        <AppText size="lg" weight="bold">
          {STEPS[step]}
        </AppText>
        {step === 1 && <BusinessStep {...props} />}
        {step === 2 && <TaxStep {...props} />}
        {step === 3 && <LicenceStep {...props} />}
        {step === 4 && <AddressStep {...props} />}
        {step === 5 && <DocumentsStep {...props} />}
        {step === 6 && <ReviewStep bundle={bundle} onEdit={setStep} onBack={back} />}
      </Card>
    </Screen>
  );
}
