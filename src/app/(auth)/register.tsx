import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AuthShell } from '@/components/auth-shell';
import { AppText, Button, Notice, Row, TextField } from '@/components/ui';
import { config } from '@/lib/config';
import { supabase } from '@/lib/supabase';
import { checkAccount, type Errors } from '@/lib/validation';
import { colors, space } from '@/theme';

/**
 * Step 1 of registration, the same as the website: create the login. After the email is verified and
 * the user signs in, the app continues with the business details (onboarding).
 */
export default function Register() {
  const [v, setV] = useState({ fullName: '', email: '', cc: '+91', mobile: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const set = (k: keyof typeof v) => (t: string) => setV((x) => ({ ...x, [k]: t }));

  const submit = async () => {
    const e = checkAccount(v);
    if (!/^\+[0-9]{1,4}$/.test(v.cc.trim())) e.mobile = 'Country code looks wrong (e.g. +91)';
    setErrors(e);
    setFailed(null);
    if (Object.keys(e).length) return;
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: v.email.trim(),
      password: v.password,
      options: {
        data: { full_name: v.fullName.trim(), phone: `${v.cc.trim()}${v.mobile.trim()}` },
        emailRedirectTo: config.portalUrl ? `${config.portalUrl}/login?redirect=/onboarding` : undefined,
      },
    });
    setBusy(false);
    if (error) {
      setFailed(/already|registered/i.test(error.message) ? 'An account with this email already exists. Please sign in instead.' : error.message);
      return;
    }
    // When email confirmation is off, Supabase signs the user in straight away and the app moves on to onboarding.
    if (!data.session) setSentTo(v.email.trim());
  };

  if (sentTo) {
    return (
      <AuthShell title="Verify your email" subtitle="One more step before you continue." onBack={() => (router.canGoBack() ? router.back() : router.replace('/login'))}>
        <View style={{ alignItems: 'center', gap: space.md }}>
          <Ionicons name="mail-unread-outline" size={48} color={colors.primary} />
          <AppText style={{ textAlign: 'center' }}>
            We sent a verification link to <AppText weight="bold">{sentTo}</AppText>. Open it, then come back and sign in to add your business details.
          </AppText>
        </View>
        <Button title="Resend email" variant="outline" onPress={() => supabase.auth.resend({ type: 'signup', email: sentTo }).then(() => undefined)} />
        <Link href="/login" asChild>
          <Button title="Go to sign in" />
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Register your business" subtitle="Step 1 of 7 — create your login. Business details come next." onBack={() => (router.canGoBack() ? router.back() : router.replace('/login'))}>
      {failed && <Notice tone="danger">{failed}</Notice>}
      <TextField label="Contact person's full name" value={v.fullName} onChangeText={set('fullName')} error={errors.fullName} autoComplete="name" maxLength={100} />
      <TextField label="Business email" value={v.email} onChangeText={set('email')} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoComplete="email" maxLength={255} />
      <Row style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
        <View style={{ width: 90 }}>
          <TextField label="Code" value={v.cc} onChangeText={set('cc')} keyboardType="phone-pad" maxLength={5} />
        </View>
        <View style={{ flex: 1 }}>
          <TextField label="Mobile number" value={v.mobile} onChangeText={set('mobile')} error={errors.mobile} keyboardType="phone-pad" maxLength={15} autoComplete="tel" />
        </View>
      </Row>
      <TextField label="Password" value={v.password} onChangeText={set('password')} error={errors.password} secureTextEntry autoComplete="new-password" />
      <TextField label="Confirm password" value={v.confirmPassword} onChangeText={set('confirmPassword')} error={errors.confirmPassword} secureTextEntry autoComplete="new-password" />
      <AppText size="xs" tone="muted">
        At least 8 characters, with an uppercase letter, a lowercase letter and a number.
      </AppText>
      <Button title="Create account" loading={busy} onPress={submit} />
      <Link href="/login">
        <AppText size="sm" tone="primary" weight="medium">
          Already registered? Sign in
        </AppText>
      </Link>
    </AuthShell>
  );
}
