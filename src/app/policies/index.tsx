import { useRouter } from 'expo-router';

import { SupportCard } from '@/components/support-card';
import { AppText, Card, ListRow, Screen } from '@/components/ui';
import { POLICIES } from '@/lib/policies';
import { SUPPORT } from '@/lib/support';

/** All Surya Meds policies (open to everyone, signed in or not). */
export default function Policies() {
  const router = useRouter();
  return (
    <Screen title="Policies" back maxWidth={760}>
      <AppText tone="muted">How we handle orders, deliveries, returns, prescriptions and your data.</AppText>
      <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
        {POLICIES.map((p) => (
          <ListRow key={p.slug} icon={p.icon} tint={p.tint} title={p.title} subtitle={`Last updated ${p.updated}`} onPress={() => router.push({ pathname: '/policies/[slug]', params: { slug: p.slug } })} />
        ))}
      </Card>
      <SupportCard />
      <AppText size="xs" tone="muted" style={{ textAlign: 'center' }}>
        {SUPPORT.company} · GSTIN {SUPPORT.gstin}
        {'\n'}
        {SUPPORT.address}
      </AppText>
    </Screen>
  );
}
