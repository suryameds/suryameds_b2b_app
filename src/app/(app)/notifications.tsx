import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';

import { AppText, Button, Card, EmptyState, ErrorState, LoadingState, Screen } from '@/components/ui';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import type { Notification } from '@/lib/types';
import { colors, space } from '@/theme';

/** Maps a website link in a notification (e.g. /app/orders/<id>) to the matching app screen. */
function appRoute(link: string | null): Href | null {
  if (!link) return null;
  const m = link.match(/^\/app\/(orders|returns|invoices)\/([\w-]+)/);
  if (m?.[1] === 'orders') return { pathname: '/order/[id]', params: { id: m[2] } };
  if (m?.[1] === 'returns') return { pathname: '/return/[id]', params: { id: m[2] } };
  if (link.startsWith('/app/invoices')) return '/invoices';
  if (link.startsWith('/app/orders')) return '/orders';
  if (link.startsWith('/app/returns')) return '/returns';
  if (link.startsWith('/app/account/team')) return '/team';
  if (link.startsWith('/app/account/documents')) return '/documents';
  if (link.startsWith('/app/account')) return '/account';
  return null;
}

export default function Notifications() {
  const router = useRouter();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['notifications'], queryFn: () => api<Notification[]>('notifications'), refetchInterval: 60_000 });
  const unread = (q.data ?? []).filter((n) => !n.read_at).length;
  const markRead = async (id?: string) => {
    await api('notifications/read', id ? { id } : {}).catch(() => undefined);
    qc.invalidateQueries({ queryKey: ['notifications'] });
  };

  return (
    <Screen title="Notifications" back onRefresh={() => q.refetch()} refreshing={q.isRefetching} headerRight={unread > 0 ? <Button small variant="ghost" title="Mark all read" onPress={() => markRead()} /> : undefined}>
      {q.isLoading ? (
        <LoadingState label="Loading notifications…" />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data?.length ? (
        <EmptyState title="No notifications" />
      ) : (
        <Card style={{ padding: 0, gap: 0 }}>
          {q.data.map((n, i) => (
            <Pressable
              key={n.id}
              accessibilityRole="button"
              accessibilityLabel={`${n.read_at ? '' : 'Unread. '}${n.title}`}
              onPress={() => {
                if (!n.read_at) markRead(n.id);
                const to = appRoute(n.link);
                if (to) router.push(to);
              }}
              style={({ pressed }) => [
                { padding: space.md, gap: 2, flexDirection: 'row' },
                i > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                !n.read_at && { backgroundColor: colors.accent },
                pressed && { opacity: 0.8 },
              ]}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText weight="medium">{n.title}</AppText>
                {!!n.body && (
                  <AppText size="sm" tone="muted" numberOfLines={3}>
                    {n.body}
                  </AppText>
                )}
                <AppText size="xs" tone="muted">
                  {formatDateTime(n.created_at)}
                </AppText>
              </View>
            </Pressable>
          ))}
        </Card>
      )}
    </Screen>
  );
}
