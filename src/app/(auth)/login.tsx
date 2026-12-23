import { Link, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';

import { AuthShell } from '@/components/auth-shell';
import { Welcome } from '@/components/welcome';
import { useLayout } from '@/hooks/use-layout';
import { AppText, Button, Notice, TextField, type TextInputRef } from '@/components/ui';
import { missingConfig } from '@/lib/config';
import { useSession } from '@/lib/session';
import { space } from '@/theme';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef<TextInputRef>(null);
  const router = useRouter();
  const { isWide } = useLayout();
  const [intro, setIntro] = useState(true);

  async function submit() {
    if (!EMAIL.test(email.trim())) return setError('Enter a valid email address.');
    if (!password) return setError('Enter your password.');
    setBusy(true);
    setError(await signIn(email, password));
    setBusy(false); // on success the navigator switches to the app automatically
  }

  if (intro && !isWide) return <Welcome onSignIn={() => setIntro(false)} onRegister={() => router.push('/register')} />;

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to your Surya Meds Business account" onBack={isWide ? undefined : () => setIntro(true)}>
      {missingConfig.length > 0 && <Notice tone="warning">App setup incomplete: {missingConfig.join(', ')}.</Notice>}
      {error && <Notice tone="danger">{error}</Notice>}
      <TextField
        label="Email address"
        icon="mail-outline"
        placeholder="you@business.com"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="username"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <TextField
        ref={passwordRef}
        label="Password"
        icon="lock-closed-outline"
        placeholder="Your password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <View style={{ alignItems: 'flex-end', marginTop: -space.sm }}>
        <Link href="/forgot-password">
          <AppText size="sm" tone="primary" weight="bold">
            Forgot password?
          </AppText>
        </Link>
      </View>
      <Button title="Sign in" onPress={submit} loading={busy} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: space.xs }}>
        <AppText size="sm" tone="muted">
          New to Surya Meds Business?
        </AppText>
        <Link href="/register">
          <AppText size="sm" tone="primary" weight="bold">
            Register
          </AppText>
        </Link>
      </View>
      <View style={{ alignItems: 'center' }}>
        <Link href="/policies">
          <AppText size="xs" tone="muted">
            Policies & help
          </AppText>
        </Link>
      </View>
    </AuthShell>
  );
}
