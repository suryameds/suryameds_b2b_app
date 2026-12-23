import { useRouter, type Href } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import type { ComponentProps } from 'react';
import { View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

import { AppText, Button, Card, Divider, ListRow, Screen, SectionTitle, StatusBadge } from '@/components/ui';
import { config } from '@/lib/config';
import { roleLabel } from '@/lib/format';
import { useMe } from '@/lib/queries';
import { useSession } from '@/lib/session';
import { colors, radius, space, type Tint } from '@/theme';

type Icon = ComponentProps<typeof Ionicons>['name'];

export default function Account() {
  const router = useRouter();
  const { session, signOut } = useSession();
  const me = useMe();
  const org = me.data?.org;
  const isAdmin = me.data?.membership?.role === 'BUSINESS_ADMIN';

  const groups: { title: string; rows: { label: string; sub?: string; icon: Icon; to: Href; show?: boolean; tint: Tint }[] }[] = [
    {
      title: 'Ordering',
      rows: [
        { label: 'Invoices', sub: 'GST invoices and outstanding bills', icon: 'receipt-outline', to: '/invoices', tint: 'violet' },
        { label: 'Return requests', sub: 'Returns and credit notes', icon: 'return-down-back-outline', to: '/returns', tint: 'amber' },
        { label: 'Saved lists', icon: 'list-outline', to: '/saved-lists', tint: 'indigo' },
        { label: 'Favourites', icon: 'heart-outline', to: '/favourites', tint: 'rose' },
        { label: 'Notifications', icon: 'notifications-outline', to: '/notifications', tint: 'blue' },
      ],
    },
    {
      title: 'Business',
      rows: [
        { label: 'Business profile', sub: 'Details, tax information and licences', icon: 'business-outline', to: '/business', tint: 'teal' },
        { label: 'Addresses', sub: 'Registered, billing and shipping', icon: 'location-outline', to: '/addresses', tint: 'green' },
        { label: 'Team', sub: isAdmin ? 'Members and invitations' : 'Members', icon: 'people-outline', to: '/team', tint: 'indigo' },
        { label: 'Documents', icon: 'document-text-outline', to: '/documents', tint: 'violet' },
      ],
    },
    {
      title: 'You',
      rows: [{ label: 'Profile & security', sub: 'Name, phone, password, notification settings', icon: 'shield-checkmark-outline', to: '/security', tint: 'slate' }],
    },
    {
      title: 'Help & legal',
      rows: [
        { label: 'Policies', sub: 'Terms, privacy, shipping, returns, cancellation, prescription', icon: 'document-lock-outline', to: '/policies', tint: 'rose' },
        { label: 'Contact support', sub: '+91 86183 59321 · support@suryameds.com', icon: 'headset-outline', to: '/policies', tint: 'teal' },
      ],
    },
  ];

  return (
    <Screen title="Account" onRefresh={() => me.refetch()} refreshing={me.isRefetching}>
      <Card style={{ gap: space.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ width: 48, height: 48, borderRadius: radius.full, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
            <AppText size="lg" weight="bold" style={{ color: colors.primaryText }}>
              {(me.data?.profile?.full_name || me.data?.email || session?.user.email || '?').charAt(0).toUpperCase()}
            </AppText>
          </View>
          <AppText size="lg" weight="bold" style={{ flex: 1 }} numberOfLines={1}>
            {me.data?.profile?.full_name || 'Your account'}
          </AppText>
        </View>
        <AppText size="sm" tone="muted">
          {me.data?.email || session?.user.email}
          {me.data?.membership ? ` · ${roleLabel(me.data.membership.role)}` : ''}
        </AppText>
        {org && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.xs, flexWrap: 'wrap' }}>
            <AppText weight="medium">{org.business_name}</AppText>
            <StatusBadge status={org.status} />
            {org.org_code ? (
              <AppText size="xs" tone="muted">
                {org.org_code}
              </AppText>
            ) : null}
          </View>
        )}
      </Card>

      {groups.map((g) => (
        <View key={g.title} style={{ gap: space.sm }}>
          <SectionTitle>{g.title}</SectionTitle>
          <Card style={{ padding: 0, gap: 0 }}>
            {g.rows
              .filter((r) => r.show !== false)
              .map((r, i) => (
                <View key={r.label}>
                  {i > 0 && <Divider />}
                  <ListRow title={r.label} subtitle={r.sub} icon={r.icon} tint={r.tint} onPress={() => router.push(r.to)} />
                </View>
              ))}
          </Card>
        </View>
      ))}

      {config.portalUrl ? <Button title="Open the website" variant="outline" onPress={() => WebBrowser.openBrowserAsync(config.portalUrl)} /> : null}
      <Button title="Sign out" variant="ghost" onPress={signOut} />
    </Screen>
  );
}
