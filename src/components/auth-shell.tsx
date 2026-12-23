import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';

import { Logo } from '@/components/logo';
import { AppText, Card, Screen } from '@/components/ui';
import { useLayout } from '@/hooks/use-layout';
import { colors, maxFormWidth, radius, space } from '@/theme';

/**
 * Layout for sign-in screens. Phones: an optional back button, the logo, a large heading and the form
 * on the page itself (like the retail app). Tablets/desktop: a brand panel beside a form card.
 */
export function AuthShell({ title, subtitle, children, onBack }: { title: string; subtitle?: string; children: ReactNode; onBack?: () => void }) {
  const { isWide, size } = useLayout();
  const heading = (
    <View style={{ gap: space.xs }}>
      <AppText weight="bold" style={{ fontSize: 30, lineHeight: 36, color: colors.heading, letterSpacing: -0.5 }}>
        {title}
      </AppText>
      {subtitle ? <AppText tone="muted">{subtitle}</AppText> : null}
    </View>
  );
  const form = isWide ? (
    <View style={{ width: '100%', maxWidth: maxFormWidth, alignSelf: 'center', gap: space.lg }}>
      {heading}
      <Card style={{ gap: space.lg }}>{children}</Card>
    </View>
  ) : (
    <View style={{ width: '100%', maxWidth: maxFormWidth, alignSelf: 'center', gap: space.xl }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {onBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={6}
            onPress={onBack}
            style={{ width: 40, height: 40, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="chevron-back" size={20} color={colors.heading} />
          </Pressable>
        ) : (
          <View />
        )}
        <Logo height={34} />
      </View>
      {heading}
      <View style={{ gap: space.lg }}>{children}</View>
    </View>
  );
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <Screen edges={['top', 'bottom']} contentStyle={{ flexGrow: 1, justifyContent: isWide ? 'center' : 'flex-start', paddingTop: isWide ? undefined : space.xl }}>
        {isWide ? (
          <View style={{ flexDirection: 'row', gap: space.xxl, alignItems: 'center' }}>
            <View style={{ flex: 1, gap: space.lg, padding: space.xxl, borderRadius: radius.xl, backgroundColor: colors.accent }}>
              <Logo height={size === 'desktop' ? 64 : 52} />
              <AppText size="xl" weight="bold" style={{ color: colors.accentText }}>
                Wholesale medicines for your business
              </AppText>
              <AppText style={{ color: colors.accentText }}>Your prices, live stock, quick reorders and every invoice in one place.</AppText>
            </View>
            <View style={{ flex: 1 }}>{form}</View>
          </View>
        ) : (
          form
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}
