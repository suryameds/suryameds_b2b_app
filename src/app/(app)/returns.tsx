import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText, Badge, Button, Card, EmptyState, ErrorState, LoadingState, Pager, Screen, SearchBar, Select, StatusBadge } from '@/components/ui';
import { api } from '@/lib/api';
import { formatDate, RETURN_STATUSES, returnReasonLabel, statusLabel } from '@/lib/format';
import type { Paged, ReturnRequest } from '@/lib/types';
import { colors, space } from '@/theme';

export default function Returns() {
  const router = useRouter();
  const [qInput, setQInput] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => {
    const t = setTimeout(() => {
      if (qInput !== query) {
        setQuery(qInput);
        setPage(1);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [qInput, query]);

  const q = useQuery({
    queryKey: ['commerce', 'returns', query, status, page],
    queryFn: () => api<Paged<ReturnRequest>>('returns', { query: query.trim() || undefined, status: status || undefined, page }),
    placeholderData: keepPreviousData,
  });

  return (
    <Screen title="Return requests" back onRefresh={() => q.refetch()} refreshing={q.isRefetching} busy={q.isFetching && !q.isLoading} headerRight={<Button small title="New" onPress={() => router.push('/return-new')} />}>
      <AppText size="sm" tone="muted">
        Submit return requests for your orders and track credit adjustments
      </AppText>
      <SearchBar value={qInput} onChangeText={setQInput} placeholder="Search return number or ERP return #" />
      <Select
        label="Status"
        value={status || '__all'}
        options={[{ value: '__all', label: 'All statuses' }, ...RETURN_STATUSES.map((s) => ({ value: s, label: statusLabel(s) }))]}
        onChange={(v) => {
          setStatus(v === '__all' ? '' : v);
          setPage(1);
        }}
      />
      {q.isLoading ? (
        <LoadingState label="Loading returns…" />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data?.items.length ? (
        <EmptyState title="No return requests yet" text="Start a return request from a delivered order or tap New." action={<Button title="Request return" onPress={() => router.push('/return-new')} />} />
      ) : (
        <View style={{ gap: space.md, opacity: q.isFetching ? 0.6 : 1 }}>
          <Card style={{ padding: 0, gap: 0 }}>
            {q.data.items.map((r, i) => (
              <Pressable
                key={r.id}
                accessibilityRole="link"
                onPress={() => router.push({ pathname: '/return/[id]', params: { id: r.id } })}
                style={({ pressed }) => [{ padding: space.md, gap: space.xs }, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }, pressed && { backgroundColor: colors.secondary }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
                  <AppText weight="bold" style={{ flex: 1 }}>
                    {r.return_number}
                  </AppText>
                  {r.is_mock && <Badge label="MOCK" tone="warning" />}
                  {r.credit_note_number && <Badge label={`CN: ${r.credit_note_number}`} tone="success" />}
                  <StatusBadge status={r.status} />
                </View>
                <AppText size="xs" tone="muted">
                  Order {r.b2b_order_number ?? '—'} {r.invoice_number ? `· Invoice ${r.invoice_number}` : ''} · {returnReasonLabel(r.reason)} · {formatDate(r.created_at)}
                </AppText>
              </Pressable>
            ))}
          </Card>
          <Pager page={q.data.page} totalPages={q.data.totalPages} onChange={setPage} />
        </View>
      )}
    </Screen>
  );
}
