import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText, Badge, Card, EmptyState, ErrorState, LoadingState, Notice, Pager, Screen, SearchBar, StatusBadge } from '@/components/ui';
import { api } from '@/lib/api';
import { formatDate, formatMoney } from '@/lib/format';
import type { Invoice, Overdue, Paged } from '@/lib/types';
import { colors, space } from '@/theme';

export default function Invoices() {
  const router = useRouter();
  const [qInput, setQInput] = useState('');
  const [query, setQuery] = useState('');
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
    queryKey: ['commerce', 'invoices', query, page],
    queryFn: () => api<Paged<Invoice>>('invoices', { query: query.trim() || undefined, page }),
    placeholderData: keepPreviousData,
  });
  const overdue = useQuery({ queryKey: ['commerce', 'overdue-status'], queryFn: () => api<Overdue>('invoices/overdue') });

  return (
    <Screen title="Invoices" back onRefresh={() => q.refetch()} refreshing={q.isRefetching} busy={q.isFetching && !q.isLoading}>
      <AppText size="sm" tone="muted">
        GST invoices generated for your business orders
      </AppText>
      {overdue.data && overdue.data.totalOutstanding > 0 && (
        <Notice tone={overdue.data.blocked ? 'danger' : 'warning'}>
          Outstanding: {formatMoney(overdue.data.totalOutstanding)} across {overdue.data.bills.length} bill(s); oldest {overdue.data.maxOverdueDays} days.
          {overdue.data.blocked ? ' New orders are blocked until bills over 100 days are paid.' : ''}
        </Notice>
      )}
      <SearchBar value={qInput} onChangeText={setQInput} placeholder="Search invoice or order number" />
      {q.isLoading ? (
        <LoadingState label="Loading invoices…" />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data?.items.length ? (
        <EmptyState title="No invoices available yet" text="Invoices appear here automatically once you place an order." />
      ) : (
        <View style={{ gap: space.md, opacity: q.isFetching ? 0.6 : 1 }}>
          <Card style={{ padding: 0, gap: 0 }}>
            {q.data.items.map((inv, i) => (
              <Pressable
                key={inv.id}
                accessibilityRole="link"
                onPress={() => router.push({ pathname: '/invoice/[orderId]', params: { orderId: inv.order_id } })}
                style={({ pressed }) => [{ padding: space.md, gap: space.xs }, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }, pressed && { backgroundColor: colors.secondary }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
                  <AppText weight="bold" tone="primary" style={{ flex: 1 }}>
                    {inv.invoice_number}
                  </AppText>
                  {inv.is_mock && <Badge label="MOCK" tone="warning" />}
                  <StatusBadge status={inv.status} />
                </View>
                <AppText size="xs" tone="muted">
                  {formatDate(inv.invoice_date)} · {inv.order_number ?? 'Order'}
                </AppText>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.sm }}>
                  <AppText size="xs" tone="muted">
                    Taxable {formatMoney(Number(inv.taxable_value), inv.currency)} · GST {formatMoney(Number(inv.gst_total), inv.currency)}
                  </AppText>
                  <AppText weight="bold">{formatMoney(Number(inv.invoice_total), inv.currency)}</AppText>
                </View>
              </Pressable>
            ))}
          </Card>
          <Pager page={q.data.page} totalPages={q.data.totalPages} onChange={setPage} />
        </View>
      )}
    </Screen>
  );
}
