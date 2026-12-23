import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { AppText, Button, Card, LoadingState, Screen, SectionTitle, TextField, Toggle } from '@/components/ui';
import { api } from '@/lib/api';
import { useMe } from '@/lib/queries';
import { supabase } from '@/lib/supabase';
import { toast } from '@/lib/toast';
import type { NotificationPrefs } from '@/lib/types';
import { MOBILE_REGEX, passwordError, type Errors } from '@/lib/validation';
import { space } from '@/theme';

const PREFS: { key: keyof NotificationPrefs; label: string }[] = [
  { key: 'order_updates', label: 'Order updates' },
  { key: 'invoice_notifications', label: 'Invoice notifications' },
  { key: 'delivery_updates', label: 'Delivery updates' },
  { key: 'return_updates', label: 'Return & credit note updates' },
  { key: 'email_enabled', label: 'Send these updates by email too' },
  { key: 'marketing_emails', label: 'Offers & coupon codes by email' },
];

export default function Security() {
  const qc = useQueryClient();
  const me = useMe();
  // Edits start from the saved values; null means "not edited yet".
  const [edit, setP] = useState<{ full_name: string; phone: string } | null>(null);
  const p = edit ?? { full_name: me.data?.profile?.full_name ?? '', phone: me.data?.profile?.phone ?? '' };
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [err, setErr] = useState<Errors>({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const prefsQ = useQuery({ queryKey: ['notification-prefs'], queryFn: () => api<NotificationPrefs>('notification-preferences') });
  const [prefsEdit, setPrefs] = useState<NotificationPrefs | null>(null);
  const prefs = prefsEdit ?? prefsQ.data ?? null;

  const savePrefs = useMutation({
    mutationFn: (v: NotificationPrefs) =>
      api('notification-preferences/save', {
        order_updates: v.order_updates,
        invoice_notifications: v.invoice_notifications,
        delivery_updates: v.delivery_updates,
        return_updates: v.return_updates,
        email_enabled: v.email_enabled,
        marketing_emails: !!v.marketing_emails,
      }),
    onSuccess: () => {
      toast('Notification preferences saved');
      qc.invalidateQueries({ queryKey: ['notification-prefs'] });
    },
    onError: () => toast('Could not save notification preferences', 'danger'),
  });

  const saveProfile = async () => {
    if (p.full_name.trim().length < 2) return setErr({ full_name: 'Enter your name' });
    if (p.phone && !MOBILE_REGEX.test(p.phone)) return setErr({ phone: 'Enter a valid 10-digit mobile' });
    setErr({});
    setSavingProfile(true);
    try {
      await api('profile/save', { full_name: p.full_name.trim(), phone: p.phone.trim() });
      toast('Profile saved');
      qc.invalidateQueries({ queryKey: ['me'] });
    } catch {
      toast('Could not save profile', 'danger');
    } finally {
      setSavingProfile(false);
    }
  };

  const changePw = async () => {
    const bad = passwordError(pw.next);
    if (bad) return setErr({ next: bad });
    if (pw.next !== pw.confirm) return setErr({ confirm: 'Passwords do not match' });
    if (!pw.current) return setErr({ current: 'Enter your current password' });
    setErr({});
    setSavingPw(true);
    // Same call as the website: Supabase checks the current password before changing it.
    const { error } = await supabase.auth.updateUser({ password: pw.next, current_password: pw.current } as never);
    setSavingPw(false);
    if (error) return toast(/current|invalid/i.test(error.message) ? 'Current password is incorrect' : 'Could not change password', 'danger');
    toast('Password changed');
    setPw({ current: '', next: '', confirm: '' });
  };

  return (
    <Screen title="Profile & security" back>
      <Card style={{ gap: space.md }}>
        <SectionTitle>Your profile</SectionTitle>
        <AppText size="sm" tone="muted">
          {me.data?.email}
        </AppText>
        <TextField label="Full name" value={p.full_name} onChangeText={(t) => setP({ ...p, full_name: t })} error={err.full_name} maxLength={100} />
        <TextField label="Mobile" value={p.phone} onChangeText={(t) => setP({ ...p, phone: t })} error={err.phone} keyboardType="phone-pad" maxLength={10} />
        <Button title="Save profile" loading={savingProfile} onPress={saveProfile} />
      </Card>

      <Card style={{ gap: space.md }}>
        <SectionTitle>Change password</SectionTitle>
        <TextField label="Current password" secureTextEntry value={pw.current} onChangeText={(t) => setPw({ ...pw, current: t })} error={err.current} autoComplete="current-password" />
        <TextField label="New password" secureTextEntry value={pw.next} onChangeText={(t) => setPw({ ...pw, next: t })} error={err.next} autoComplete="new-password" />
        <TextField label="Confirm new password" secureTextEntry value={pw.confirm} onChangeText={(t) => setPw({ ...pw, confirm: t })} error={err.confirm} autoComplete="new-password" />
        <AppText size="xs" tone="muted">
          At least 8 characters, with an uppercase letter, a lowercase letter and a number.
        </AppText>
        <Button title="Change password" loading={savingPw} onPress={changePw} />
      </Card>

      <Card style={{ gap: space.sm }}>
        <SectionTitle>Notification preferences</SectionTitle>
        {!prefs ? (
          <LoadingState label="Loading settings…" variant="form" count={3} />
        ) : (
          <>
            {PREFS.map((x) => (
              <Toggle key={x.key} label={x.label} value={!!prefs[x.key]} onChange={(val) => setPrefs({ ...prefs, [x.key]: val })} />
            ))}
            <Button title="Save preferences" variant="outline" loading={savePrefs.isPending} onPress={() => savePrefs.mutate(prefs)} />
          </>
        )}
      </Card>
    </Screen>
  );
}
