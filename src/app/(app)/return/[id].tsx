import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AppText, Badge, Button, BusyOverlay, Card, EmptyState, ErrorState, Field, Fields, LoadingState, Notice, Row, Screen, SectionTitle, StatusBadge } from '@/components/ui';
import { api } from '@/lib/api';
import { shareDocument } from '@/lib/files';
import { formatDate, formatDateTime, formatMoney, returnReasonLabel } from '@/lib/format';
import { toast } from '@/lib/toast';
import type { DocPayload, ReturnItem, ReturnRequest } from '@/lib/types';
import { colors, space } from '@/theme';

export default function ReturnDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [refresh, setRefresh] = useState(false);
  const q = useQuery({
    queryKey: ['commerce', 'return-detail', id, refresh],
    queryFn: () => api<{ ret: ReturnRequest; items: ReturnItem[] } | null>('returns/detail', { returnId: id, refresh }),
    placeholderData: keepPreviousData,
  });

  const [cnBusy, setCnBusy] = useState(false);
  const downloadCn = async () => {
    setCnBusy(true);
    try {
      const doc = await api<DocPayload>('credit-notes/pdf', { returnId: id });
      if (!doc) return toast('Credit note document is not available yet.', 'danger');
      await shareDocument(doc);
    } catch {
      toast('Could not download credit note.', 'danger');
    } finally {
      setCnBusy(false);
    }
  };

  if (q.isLoading)
    return (
      <Screen title="Return" back>
        <LoadingState label="Loading return…" variant="detail" />
      </Screen>
    );
  if (q.isError)
    return (
      <Screen title="Return" back>
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </Screen>
    );
  if (!q.data)
    return (
      <Screen title="Return" back>
        <EmptyState title="Return request not found" action={<Button title="Back to returns" onPress={() => router.replace('/returns')} />} />
      </Screen>
    );

  const { ret, items } = q.data;
  return (
    <Screen
      title={ret.return_number}
      back
      onRefresh={() => {
        setRefresh(true);
        q.refetch();
      }}
      refreshing={q.isRefetching}
      busy={q.isFetching}>
      <BusyOverlay visible={cnBusy} label="Getting the credit note PDF…" />
      <Row>
        <StatusBadge status={ret.status} />
        {ret.is_mock && <Badge label="MOCK" tone="warning" />}
        <Button
          small
          variant="outline"
          title="Refresh status"
          onPress={() => {
            setRefresh(true);
            q.refetch();
          }}
        />
        <Button small variant="outline" title="View order" onPress={() => router.push({ pathname: '/order/[id]', params: { id: ret.order_id } })} />
      </Row>
      {ret.status === 'REJECTED' && ret.rejection_reason && <Notice tone="danger">Rejected: {ret.rejection_reason}</Notice>}

      <Card style={{ gap: space.md }}>
        <SectionTitle>Return details</SectionTitle>
        <Fields>
          <Field label="Return number" value={ret.return_number} mono />
          <Field label="ERP return ref" value={ret.erp_return_number} mono />
          <Field label="Order" value={ret.b2b_order_number} mono />
          <Field label="Invoice" value={ret.invoice_number} mono />
          <Field label="Reason" value={returnReasonLabel(ret.reason)} />
          <Field label="Submitted" value={formatDateTime(ret.created_at)} />
          <Field label="Last updated" value={formatDateTime(ret.updated_at)} />
        </Fields>
        {!!ret.notes && (
          <AppText size="sm" tone="muted">
            Notes: {ret.notes}
          </AppText>
        )}
      </Card>

      <Card style={{ gap: 0, padding: 0 }}>
        <View style={{ padding: space.md }}>
          <SectionTitle>Products ({items.length})</SectionTitle>
        </View>
        {items.map((it) => (
          <View key={it.id} style={{ flexDirection: 'row', gap: space.md, padding: space.md, borderTopWidth: 1, borderTopColor: colors.border }}>
            <View style={{ flex: 1 }}>
              <AppText weight="medium">{it.product_name}</AppText>
              <AppText size="xs" tone="muted">
                {it.sku} · Qty {it.quantity}
                {it.reason ? ` · ${returnReasonLabel(it.reason)}` : ''}
              </AppText>
            </View>
            <AppText size="sm">{formatMoney(Number(it.unit_price) * it.quantity)}</AppText>
          </View>
        ))}
      </Card>

      <Card style={{ gap: space.md }}>
        <SectionTitle>Credit note</SectionTitle>
        {ret.credit_note_number ? (
          <>
            <Fields>
              <Field label="Credit note number" value={ret.credit_note_number} mono />
              <Field label="Date" value={formatDate(ret.credit_note_date)} />
              <Field label="Credit amount" value={formatMoney(Number(ret.credit_note_amount ?? 0), 'INR')} />
            </Fields>
            <Button small variant="outline" title="Download credit note" onPress={downloadCn} />
          </>
        ) : (
          <AppText size="sm" tone="muted">
            No credit note generated yet. Credit notes are issued by the ERP once the return is approved and received.
          </AppText>
        )}
      </Card>
    </Screen>
  );
}
