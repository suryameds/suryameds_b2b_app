import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Logo } from '@/components/logo';
import { AppText, Button } from '@/components/ui';
import { colors, radius, space } from '@/theme';

const POINTS: { icon: 'pricetags-outline' | 'cube-outline' | 'document-text-outline'; text: string }[] = [
  { icon: 'pricetags-outline', text: 'Your business prices' },
  { icon: 'cube-outline', text: 'Live stock and quick reorders' },
  { icon: 'document-text-outline', text: 'Every GST invoice in one place' },
];

/** First screen on phones before sign-in, in the same style as the Surya Meds retail app. */
export function Welcome({ onSignIn, onRegister }: { onSignIn: () => void; onRegister: () => void }) {
  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={{ flex: 1, paddingHorizontal: space.xl, paddingVertical: space.xl, justifyContent: 'space-between' }}>
        <View style={{ alignItems: 'center', paddingTop: space.xxl, gap: space.xl }}>
          <Logo height={78} />
          <View style={{ alignItems: 'center', gap: space.md, marginTop: space.xl }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.secondary }}>
              <Ionicons name="sparkles-outline" size={14} color={colors.primary} />
              <AppText size="xs" weight="bold" style={{ color: colors.primary }}>
                For pharmacies, clinics and hospitals
              </AppText>
            </View>
            <AppText weight="bold" style={{ fontSize: 34, lineHeight: 40, textAlign: 'center', color: colors.heading, letterSpacing: -0.6 }}>
              Wholesale ordering made simpler.
            </AppText>
            <View style={{ gap: space.sm, marginTop: space.sm }}>
              {POINTS.map((p) => (
                <View key={p.text} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name={p.icon} size={14} color={colors.primary} />
                  </View>
                  <AppText tone="muted">{p.text}</AppText>
                </View>
              ))}
            </View>
          </View>
        </View>
        <View style={{ gap: space.md }}>
          <Button title="Sign in" onPress={onSignIn} />
          <Button title="Register your business" variant="outline" onPress={onRegister} />
          <AppText size="xs" tone="muted" style={{ textAlign: 'center', marginTop: space.xs }}>
            Use the same login as the Surya Meds Business website.
          </AppText>
          <AppText size="xs" tone="muted" style={{ textAlign: 'center' }}>
            By continuing you agree to our{' '}
            <AppText size="xs" weight="bold" tone="primary" onPress={() => router.push({ pathname: '/policies/[slug]', params: { slug: 'terms' } })}>
              Terms
            </AppText>{' '}
            and{' '}
            <AppText size="xs" weight="bold" tone="primary" onPress={() => router.push({ pathname: '/policies/[slug]', params: { slug: 'privacy' } })}>
              Privacy Policy
            </AppText>
            .
          </AppText>
        </View>
      </View>
    </SafeAreaView>
  );
}
