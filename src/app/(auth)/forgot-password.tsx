import { Link, router } from 'expo-router';
import { useState } from 'react';

import { AuthShell } from '@/components/auth-shell';
import { AppText, Button, Notice, TextField } from '@/components/ui';
import { config } from '@/lib/config';
import { supabase } from '@/lib/supabase';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address.');
    setBusy(true);
    setError(null);
    // The reset link opens the website's reset page, which already handles new passwords.
    await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${config.portalUrl}/reset-password` });
    // Same message whether or not the account exists, so the form cannot be used to find accounts.
    setSent(true);
    setBusy(false);
  }

  return (
    <AuthShell title="Reset password" subtitle="We will email you a link to choose a new password." onBack={() => (router.canGoBack() ? router.back() : router.replace('/login'))}>
      {sent ? (
        <Notice>If an account exists for that email, a reset link is on its way. Check your inbox.</Notice>
      ) : (
        <>
          {error && <Notice tone="danger">{error}</Notice>}
          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            returnKeyType="send"
            onSubmitEditing={submit}
          />
          <Button title="Send reset link" onPress={submit} loading={busy} />
        </>
      )}
      <Link href="/login">
        <AppText size="sm" tone="primary" weight="medium">
          Back to sign in
        </AppText>
      </Link>
    </AuthShell>
  );
}
