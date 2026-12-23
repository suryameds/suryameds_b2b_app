import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { AppText, Button, BusyOverlay, Card, LoadingState, Notice, QuantityInput, Screen, Select, TextField, DONE_BAR_ID } from '@/components/ui';
import { api } from '@/lib/api';
import { pickAndUpload } from '@/lib/files';
import { formatDate, RETURN_REASONS } from '@/lib/format';
import { newRequestId } from '@/lib/queries';
import { toast } from '@/lib/toast';
import type { Order, OrderDetail, Paged, ReturnableItem, ReturnRequest } from '@/lib/types';
import { colors, font, radius, space } from '@/theme';

export default function NewReturn() {
  const params = useLocalSearchParams<{ orderId?: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const [orderId, setOrderId] = useState(params.orderId ?? '');
  const [invoiceChoice, setInvoiceChoice] = useState<string | null>(null);
  const [dispatchChoice, setDispatchChoice] = useState<string | null>(null);
  const [reason, setReason] = useState('EXPIRY');
  const [customReason, setCustomReason] = useState('');
  const [notes, setNotes] = useState('');
  const [qty, setQty] = useState<Record<string, number>>({});
  const [docs, setDocs] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [requestId, setRequestId] = useState(newRequestId);

  const orders = useQuery({ queryKey: ['commerce', 'orders-for-return'], queryFn: () => api<Paged<Order>>('orders', { page: 1 }) });
  const detail = useQuery({
    queryKey: ['commerce', 'return-order-detail', orderId],
    queryFn: () => api<OrderDetail>('orders/detail', { orderId }),
    enabled: !!orderId,
  });
  const invoiceId = invoiceChoice ?? detail.data?.invoices[0]?.id ?? '';
  const dispatchId = dispatchChoice ?? detail.data?.dispatches[0]?.id ?? '';
  const chooseOrder = (id: string) => {
    setOrderId(id);
    setInvoiceChoice(null);
    setDispatchChoice(null);
    setQty({});
  };
  const elig = useQuery({
    queryKey: ['commerce', 'return-eligibility', orderId, invoiceId],
    queryFn: () => api<ReturnableItem[]>('returns/eligibility', { orderId, invoiceId: invoiceId || null }),
    enabled: !!orderId,
  });

  const upload = async () => {
    if (docs.length >= 5) return toast('Up to 5 files can be attached.', 'danger');
    try {
      const f = await pickAndUpload('return', () => setUploading(true));
      if (f) {
        setDocs((d) => [...d, f.path]);
        toast('Supporting file uploaded');
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not upload file', 'danger');
    } finally {
      setUploading(false);
    }
  };

  const submit = useMutation({
    mutationFn: () => {
      const items = (elig.data ?? []).filter((e) => (qty[e.erpProductId] ?? 0) > 0).map((e) => ({ erpProductId: e.erpProductId, sku: e.sku, quantity: qty[e.erpProductId] }));
      if (!items.length) throw new Error('Enter return quantity for at least one eligible product.');
      if (reason === 'OTHER' && !customReason.trim()) throw new Error('Please enter your custom return reason.');
      return api<{ ok: boolean; message: string; returnRequest?: ReturnRequest }>('returns/submit', {
        orderId,
        invoiceId: invoiceId || null,
        dispatchId: dispatchId || null,
        reason: reason === 'OTHER' ? customReason.trim().slice(0, 60) : reason,
        notes,
        documentPaths: docs,
        items,
        requestId,
      });
    },
    onSuccess: async (res) => {
      if (!res.ok || !res.returnRequest) return toast(res.message, 'danger');
      toast(res.message);
      setRequestId(newRequestId());
      await qc.invalidateQueries({ queryKey: ['commerce', 'returns'] });
      router.replace({ pathname: '/return/[id]', params: { id: res.returnRequest.id } });
    },
    onError: (e) => toast(e instanceof Error ? e.message : 'Could not submit return request.', 'danger'),
  });

  const eligibleOrders = (orders.data?.items ?? []).filter((o) => o.submission_state === 'SUBMITTED' && !['CANCELLED', 'REJECTED'].includes(o.customer_status));

  return (
    <Screen title="Request return" back>
      <BusyOverlay visible={uploading || submit.isPending} label={submit.isPending ? 'Sending your return request…' : 'Uploading your file…'} />
      <Card style={{ gap: space.md }}>
        <Select
          label="Order"
          searchable
          value={orderId}
          placeholder={orders.isLoading ? 'Loading orders…' : 'Choose an order'}
          options={eligibleOrders.map((o) => ({ value: o.id, label: `${o.b2b_order_number} (${formatDate(o.created_at)})` }))}
          onChange={chooseOrder}
        />
        {detail.isFetching && <LoadingState label="Loading order items…" count={2} />}
        {detail.data && detail.data.invoices.length > 0 && (
          <Select label="Invoice" value={invoiceId} options={detail.data.invoices.map((i) => ({ value: i.id, label: i.invoice_number }))} onChange={setInvoiceChoice} />
        )}
        {detail.data && detail.data.dispatches.length > 0 && (
          <Select label="Dispatch (optional)" value={dispatchId} options={detail.data.dispatches.map((d) => ({ value: d.id, label: d.dispatch_number }))} onChange={setDispatchChoice} />
        )}
        {detail.data && detail.data.invoices.length === 0 && (
          <Notice tone="warning">This order has no tax invoice yet. Returns can be requested once the invoice is issued.</Notice>
        )}
      </Card>

      {elig.data && (
        <Card style={{ gap: space.md }}>
          <AppText weight="bold">Eligible products</AppText>
          {elig.data.length === 0 ? (
            <AppText size="sm" tone="muted">
              No delivered products are eligible for return on this order.
            </AppText>
          ) : (
            elig.data.map((item) => (
              <View key={item.erpProductId} style={{ gap: space.sm, paddingVertical: space.xs, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                <AppText weight="medium">{item.name}</AppText>
                <AppText size="xs" tone="muted">
                  {item.sku} · Delivered {item.deliveredQty} · Eligible {item.eligibleQty}
                </AppText>
                {item.eligibleQty > 0 ? (
                  <QuantityInput
                    min={0}
                    value={qty[item.erpProductId] ?? 0}
                    label={`Return quantity for ${item.sku}`}
                    onChange={(n) => setQty((p) => ({ ...p, [item.erpProductId]: Math.max(0, Math.min(item.eligibleQty, n)) }))}
                  />
                ) : (
                  <AppText size="xs" tone="muted">
                    Nothing left to return.
                  </AppText>
                )}
              </View>
            ))
          )}
        </Card>
      )}

      <Card style={{ gap: space.md }}>
        <Select label="Return reason" value={reason} options={RETURN_REASONS} onChange={setReason} />
        {reason === 'OTHER' && <TextField label="Custom reason" maxLength={60} placeholder="Enter custom return reason…" value={customReason} onChangeText={setCustomReason} />}
        <View style={{ gap: space.xs }}>
          <AppText size="sm" weight="medium">
            Supporting photo / PDF (optional)
          </AppText>
          <Button variant="outline" title={uploading ? 'Uploading…' : `Attach file (${docs.length} attached)`} loading={uploading} onPress={upload} />
        </View>
        <View style={{ gap: space.xs }}>
          <AppText size="sm" weight="medium">
            Description / notes
          </AppText>
          <TextInput
            inputAccessoryViewID={DONE_BAR_ID}
            accessibilityLabel="Description or notes"
            multiline
            maxLength={1000}
            value={notes}
            onChangeText={setNotes}
            placeholder="Describe damage, batch/expiry details, or discrepancy"
            placeholderTextColor={colors.textMuted}
            style={{ minHeight: 90, borderWidth: 1, borderColor: colors.input, borderRadius: radius.lg, padding: space.md, fontSize: font.md, color: colors.text, textAlignVertical: 'top' }}
          />
        </View>
        <AppText size="xs" tone="muted">
          Submitting creates a return request for ERP compliance review. Stock and credit notes are issued only after ERP approval.
        </AppText>
        <Button title={submit.isPending ? 'Submitting return request…' : 'Submit return request'} loading={submit.isPending} disabled={!orderId || !invoiceId} onPress={() => submit.mutate()} />
      </Card>
    </Screen>
  );
}
