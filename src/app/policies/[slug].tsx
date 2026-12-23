import { useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';

import { SupportCard } from '@/components/support-card';
import { AppText, Button, Card, EmptyState, IconChip, Screen } from '@/components/ui';
import { policyBySlug } from '@/lib/policies';
import { colors, space } from '@/theme';

/** One policy, section by section. */
export default function PolicyPage() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const policy = policyBySlug(slug);
  if (!policy)
    return (
      <Screen title="Policy" back>
        <EmptyState title="Policy not found" action={<Button title="All policies" onPress={() => router.replace('/policies')} />} />
      </Screen>
    );
  return (
    <Screen title={policy.title} back maxWidth={760}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <IconChip icon={policy.icon} tint={policy.tint} size={52} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText size="xl" weight="bold" accessibilityRole="header" style={{ color: colors.heading }}>
            {policy.title}
          </AppText>
          <AppText size="sm" tone="muted">
            Last updated {policy.updated}
          </AppText>
        </View>
      </View>
      <Card style={{ gap: space.lg }}>
        {policy.sections.map((s, i) => (
          <View key={s.heading} style={{ gap: space.xs, paddingTop: i ? space.lg : 0, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
            <AppText weight="bold" style={{ color: colors.heading }}>
              {s.heading}
            </AppText>
            {s.body.split('\n').map((para) => (
              <AppText key={para} size="sm" style={{ color: colors.textMuted, lineHeight: 22 }}>
                {para}
              </AppText>
            ))}
          </View>
        ))}
      </Card>
      <SupportCard title="Questions about this policy?" text="Get in touch and we will explain anything that is unclear." />
    </Screen>
  );
}
