import Ionicons from '@expo/vector-icons/Ionicons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { AddressForm } from '@/components/address-form';
import { AppText, Badge, Button, BusyOverlay, Card, EmptyState, ErrorState, Field, Fields, LoadingState, Notice, Row, Screen, SectionTitle, Sheet, StatusBadge, TotalRow, DONE_BAR_ID } from '@/components/ui';
import { useLayout } from '@/hooks/use-layout';
import { api } from '@/lib/api';
import { addressLine, availableQuantity, formatMoney, splitInclusive } from '@/lib/format';
import { newRequestId, useCart, useCartChange } from '@/lib/queries';
import { toast } from '@/lib/toast';
import type { Address, CheckoutValidation, Overdue, SubmitResult } from '@/lib/types';
import { colors, font, radius, space } from '@/theme';

function AddressCard({ a, active, onPress, note }: { a: Address; active?: boolean; onPress?: () => void; note?: string }) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={{ borderWidth: 1, borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.accent : colors.background, borderRadius: radius.lg, padding: space.md, gap: 4 }}>
      <Row>
        <AppText weight="medium">{a.label || a.city}</AppText>
        {a.is_default && <Badge label="Default" tone="info" />}
        {note && <Badge label={note} />}
      </Row>
      <AppText size="sm" tone="muted">
        {addressLine(a)}
      </AppText>
      {(a.contact_person || a.contact_phone) && (
        <AppText size="xs" tone="muted">
          Contact: {[a.contact_person, a.contact_phone].filter(Boolean).join(' · ')}
        </AppText>
      )}
    </Pressable>
  );
}

export default function Checkout() {
  const router = useRouter();
  const qc = useQueryClient();
  const { isWide } = useLayout();
  const cartMut = useCartChange();
  const cart = useCart(true, true);
  const [shippingId, setShippingId] = useState<string | null>(null);
  const [billingId, setBillingId] = useState<string | null>(null);
  const [changing, setChanging] = useState<'shipping' | 'billing' | null>(null);
  const [editing, setEditing] = useState<Address | null>(null);
  const [savingAddr, setSavingAddr] = useState(false);
  const [acceptedVersion, setAcceptedVersion] = useState<string | null>(null);
  const [notes, setNotes] = useState<string | null>(null);
  const [requestId, setRequestId] = useState(newRequestId);
  const [couponInput, setCouponInput] = useState('');
  const [couponCode, setCouponCode] = useState<string | null>(null);

  const overdue = useQuery({ queryKey: ['commerce', 'overdue-status'], queryFn: () => api<Overdue>('invoices/overdue') });
  const q = useQuery({
    queryKey: ['commerce', 'checkout', shippingId, billingId, acceptedVersion, couponCode],
    queryFn: () =>
      api<CheckoutValidation>('checkout/validate', {
        shippingAddressId: shippingId,
        billingAddressId: billingId,
        acceptedPriceVersion: acceptedVersion,
        recordAudit: true,
        couponCode,
      }),
    placeholderData: (prev) => prev, // keep the screen while a coupon is checked
    staleTime: 0,
  });

  const accept = useMutation({
    mutationFn: (priceVersion: string) => api('checkout/accept-prices', { priceVersion }),
    onSuccess: (_r, v) => {
      setAcceptedVersion(v);
      toast('Updated prices accepted');
    },
    onError: (e) => toast(e instanceof Error ? e.message : 'Could not record price acceptance', 'danger'),
  });

  const submit = useMutation({
    mutationFn: () => {
      const ship = shippingId ?? q.data?.selectedShippingAddressId;
      const bill = billingId ?? q.data?.selectedBillingAddressId;
      if (!ship || !bill) throw new Error('Select shipping and billing addresses.');
      return api<SubmitResult>('checkout/submit', {
        shippingAddressId: ship,
        billingAddressId: bill,
        customerPoNumber: null,
        customerPoDate: null,
        buyerReference: null,
        orderNotes: notes ?? cart.data?.cart.notes ?? '',
        acceptedPriceVersion: acceptedVersion,
        requestId,
        couponCode: q.data?.coupon ? couponCode : null,
      });
    },
    onSuccess: async (res) => {
      if (res.ok && res.orderId) {
        await Promise.all([
          qc.invalidateQueries({ queryKey: ['commerce'] }),
          qc.invalidateQueries({ queryKey: ['notifications'] }),
        ]);
        toast(res.message);
        router.replace({ pathname: '/order-confirmation/[id]', params: { id: res.orderId } });
        return;
      }
      if (res.submissionState === 'FAILED') setRequestId(newRequestId()); // fresh key for a clean retry
      toast(res.message, 'danger');
      q.refetch();
    },
    onError: (e) => {
      setRequestId(newRequestId());
      toast(e instanceof Error ? e.message : "We couldn't submit your order right now. Your cart has been saved.", 'danger');
    },
  });

  if (q.isLoading)
    return (
      <Screen title="Checkout" back>
        <LoadingState label="Checking prices, stock and credit…" variant="detail" count={3} />
      </Screen>
    );
  if (q.isError || !q.data)
    return (
      <Screen title="Checkout" back>
        <ErrorState error={q.error ?? new Error("We couldn't validate checkout right now. Your cart has been saved.")} onRetry={() => q.refetch()} />
      </Screen>
    );

  const data = q.data;
  if (!data.lines.length)
    return (
      <Screen title="Checkout" back>
        <EmptyState title="Your cart is empty" text="Add products before proceeding to checkout." action={<Button title="Browse products" onPress={() => router.replace('/products')} />} />
      </Screen>
    );

  const ship = data.shippingAddresses.find((a) => a.id === (shippingId ?? data.selectedShippingAddressId));
  const bill = data.billingAddresses.find((a) => a.id === (billingId ?? data.selectedBillingAddressId));
  const busy = submit.isPending || accept.isPending || cartMut.isPending || q.isFetching;
  const blocked = Boolean(overdue.data?.blocked);
  const placeDisabled = !data.canPlaceOrder || !ship || !bill || busy || blocked;
  const cur = data.totals.currency;
  const coupon = data.coupon ?? null;
  const couponChecking = q.isFetching && !!couponCode && couponCode !== coupon?.code;
  const applyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponInput(code);
    if (code === couponCode) q.refetch();
    else setCouponCode(code);
  };
  const removeCoupon = () => {
    setCouponCode(null);
    setCouponInput('');
  };

  const fixLine = (action: 'set' | 'remove', erpProductId: string, sku: string, quantity: number) =>
    cartMut.mutate({ action, rows: [{ productId: erpProductId, sku, quantity }] }, { onSuccess: () => q.refetch() });

  const saveAddress = async (v: Record<string, string>) => {
    if (!editing) return;
    setSavingAddr(true);
    try {
      await api('org/addresses/save', { ...v, id: editing.id });
      toast('Address updated');
      setEditing(null);
      await qc.invalidateQueries({ queryKey: ['commerce', 'checkout'] });
      qc.invalidateQueries({ queryKey: ['org'] });
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not update address', 'danger');
    } finally {
      setSavingAddr(false);
    }
  };

  const couponBox = (
    <Card style={{ gap: space.sm }}>
      <Row>
        <Ionicons name="pricetag-outline" size={18} color={colors.primary} />
        <AppText weight="bold" style={{ flex: 1 }}>
          Coupon code
        </AppText>
      </Row>
      {coupon ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: colors.success,
            backgroundColor: colors.accent,
            borderRadius: radius.lg,
            padding: space.md,
          }}>
          <Ionicons name="checkmark-circle" size={22} color={colors.success} />
          <View style={{ flex: 1, gap: 2 }}>
            <AppText weight="bold">{coupon.code} applied</AppText>
            <AppText size="xs" tone="muted">
              {coupon.name} · you save {formatMoney(coupon.amount, cur)}
            </AppText>
          </View>
          <Button small variant="ghost" title="Remove" disabled={busy} onPress={removeCoupon} />
        </View>
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
            <TextInput
              accessibilityLabel="Coupon code"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={40}
              placeholder="Enter coupon code"
              placeholderTextColor={colors.textMuted}
              value={couponInput}
              onChangeText={setCouponInput}
              onSubmitEditing={applyCoupon}
              returnKeyType="done"
              style={{ flex: 1, minHeight: 44, borderWidth: 1, borderColor: colors.input, borderRadius: radius.lg, paddingHorizontal: space.md, fontSize: font.md, color: colors.text }}
            />
            <Button small title="Apply" loading={couponChecking} disabled={!couponInput.trim() || couponChecking} onPress={applyCoupon} />
          </View>
          {couponCode && data.couponError && !couponChecking && (
            <AppText size="xs" tone="danger">
              {data.couponError}
            </AppText>
          )}
        </>
      )}
    </Card>
  );

  const summary = (
    <Card style={{ gap: space.md }}>
      <AppText size="lg" weight="bold">
        Order summary
      </AppText>
      <TotalRow label="Items / packs" value={`${data.totals.items} / ${data.totals.quantity}`} />
      <TotalRow label="Taxable value" value={formatMoney(data.totals.taxableValue, cur)} />
      <TotalRow label="GST (included)" value={formatMoney(data.totals.tax, cur)} />
      {coupon && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
          <AppText size="sm" tone="success" weight="medium">
            Coupon {coupon.code}
            {coupon.type === 'PERCENT' ? ` (${coupon.pct}% off)` : ''}
          </AppText>
          <AppText size="sm" tone="success" weight="bold">
            −{formatMoney(coupon.amount, cur)}
          </AppText>
        </View>
      )}
      <View style={{ height: 1, backgroundColor: colors.border }} />
      <TotalRow label="Total (incl. GST)" value={formatMoney(data.totals.total, cur)} strong />
      <AppText size="xs" tone="muted">
        All prices include GST. The GST invoice is generated when the order is processed.
      </AppText>
      {blocked && (
        <Notice tone="danger">
          Ordering blocked (100+ days overdue). You have unpaid bill(s) overdue by {overdue.data?.maxOverdueDays} days. Please clear them before placing new orders.
        </Notice>
      )}
      <Button title={submit.isPending ? 'Submitting order…' : 'Place order'} loading={submit.isPending} disabled={placeDisabled} onPress={() => submit.mutate()} />
      <AppText size="xs" tone="muted" style={{ textAlign: 'center' }}>
        Last validated: {new Date(data.validatedAt).toLocaleTimeString()}
      </AppText>
    </Card>
  );

  return (
    <Screen
      title="Checkout"
      back
      onRefresh={() => q.refetch()}
      refreshing={q.isRefetching}
      busy={q.isFetching}
      footer={
        !isWide ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ flex: 1 }}>
              <AppText size="xs" tone="muted">
                Estimated total
              </AppText>
              <AppText size="lg" weight="bold">
                {formatMoney(data.totals.total, cur)}
              </AppText>
              {coupon && (
                <AppText size="xs" tone="success" weight="medium">
                  You save {formatMoney(coupon.amount, cur)}
                </AppText>
              )}
            </View>
            <Button title="Place order" loading={submit.isPending} disabled={placeDisabled} onPress={() => submit.mutate()} />
          </View>
        ) : undefined
      }>
      <BusyOverlay visible={submit.isPending} label="Placing your order…" />
      <AppText size="sm" tone="muted">
        Cart → <AppText size="sm" weight="bold" tone="primary">Checkout</AppText> → Confirmation
      </AppText>
      <Row>
        <Button small variant="outline" title="Revalidate order" disabled={busy} onPress={() => q.refetch()} />
      </Row>
      {data.isMock && <Notice tone="warning">Demo mode: pricing, credit and order submission are simulated.</Notice>}
      {data.blockingErrors.length > 0 && <Notice tone="danger">{`Action needed before submitting:\n• ${data.blockingErrors.join('\n• ')}`}</Notice>}
      {data.warnings.length > 0 && <Notice tone="warning">{`Order notices:\n• ${data.warnings.join('\n• ')}`}</Notice>}

      {data.priceAcceptanceRequired && data.priceChanges.length > 0 && (
        <Card style={{ borderColor: colors.warning, gap: space.md }}>
          <AppText weight="bold">
            {data.priceChanges.length === 1 ? 'Price changed since this item was added' : `${data.priceChanges.length} products have updated pricing`}
          </AppText>
          <AppText size="xs" tone="muted">
            Review the updated prices below and accept them to refresh your final order total.
          </AppText>
          {data.priceChanges.map((pc) => (
            <View key={pc.erpProductId} style={{ gap: 2 }}>
              <AppText size="sm" weight="medium">
                {pc.name} <AppText size="xs" tone="muted">({pc.sku})</AppText>
              </AppText>
              <AppText size="sm">
                <AppText size="sm" tone="muted" style={{ textDecorationLine: 'line-through' }}>
                  {formatMoney(pc.oldPrice, pc.currency)}
                </AppText>
                {'  →  '}
                <AppText size="sm" weight="bold">
                  {formatMoney(pc.newPrice, pc.currency)}
                </AppText>
              </AppText>
            </View>
          ))}
          <Button
            title={data.priceChanges.length === 1 ? 'Accept updated price' : 'Accept all updated prices'}
            loading={accept.isPending}
            onPress={() => accept.mutate(data.priceVersion)}
          />
        </Card>
      )}

      <View style={{ flexDirection: isWide ? 'row' : 'column', gap: space.lg, alignItems: 'flex-start' }}>
        <View style={{ flex: isWide ? 1 : undefined, alignSelf: 'stretch', gap: space.lg }}>
          <Card style={{ gap: space.md }}>
            <SectionTitle
              action={
                <Row>
                  {ship && <Button small variant="outline" title="Edit" onPress={() => setEditing(ship)} />}
                  {data.shippingAddresses.length > 1 && (
                    <Button small variant="outline" title={changing === 'shipping' ? 'Done' : 'Change'} onPress={() => setChanging(changing === 'shipping' ? null : 'shipping')} />
                  )}
                </Row>
              }>
              Shipping address
            </SectionTitle>
            {data.shippingAddresses.length === 0 ? (
              <View style={{ gap: space.sm }}>
                <AppText weight="medium" tone="danger">
                  No active shipping address found
                </AppText>
                <AppText size="sm" tone="muted">
                  Add a shipping address to your account before placing an order.
                </AppText>
                <Button small variant="outline" title="Add shipping address" onPress={() => router.push('/addresses')} />
              </View>
            ) : changing === 'shipping' ? (
              data.shippingAddresses.map((a) => (
                <AddressCard
                  key={a.id}
                  a={a}
                  active={a.id === ship?.id}
                  onPress={() => {
                    setShippingId(a.id);
                    setChanging(null);
                  }}
                />
              ))
            ) : (
              ship && <AddressCard a={ship} note={bill && ship.id === bill.id ? 'Same as billing' : undefined} />
            )}
          </Card>

          <Card style={{ gap: space.md }}>
            <SectionTitle
              action={
                data.billingAddresses.length > 1 ? (
                  <Button small variant="outline" title={changing === 'billing' ? 'Done' : 'Change'} onPress={() => setChanging(changing === 'billing' ? null : 'billing')} />
                ) : undefined
              }>
              Billing information
            </SectionTitle>
            {data.billingAddresses.length === 0 ? (
              <AppText size="sm" tone="danger">
                No active billing or registered address found.
              </AppText>
            ) : changing === 'billing' ? (
              data.billingAddresses.map((a) => (
                <AddressCard
                  key={a.id}
                  a={a}
                  active={a.id === bill?.id}
                  note={a.address_type}
                  onPress={() => {
                    setBillingId(a.id);
                    setChanging(null);
                  }}
                />
              ))
            ) : (
              bill && <AddressCard a={bill} note={bill.address_type} />
            )}
          </Card>

          <Card style={{ gap: space.sm }}>
            <SectionTitle>Order notes</SectionTitle>
            <AppText size="xs" tone="muted">
              PO number is auto-generated on order placement.
            </AppText>
            <TextInput
              inputAccessoryViewID={DONE_BAR_ID}
              accessibilityLabel="Delivery instructions"
              multiline
              maxLength={1000}
              placeholder="e.g. Deliver before Friday. Contact warehouse before delivery."
              placeholderTextColor={colors.textMuted}
              value={notes ?? cart.data?.cart.notes ?? ''}
              onChangeText={setNotes}
              style={{ minHeight: 80, borderWidth: 1, borderColor: colors.input, borderRadius: radius.lg, padding: space.md, fontSize: font.md, color: colors.text, textAlignVertical: 'top' }}
            />
            <AppText size="xs" tone="muted">
              Delivery instructions only — notes do not override pricing, batch allocation, credit policy, or stock rules.
            </AppText>
          </Card>

          <Card style={{ gap: space.md }}>
            <SectionTitle>Commercial terms</SectionTitle>
            {data.commercialTerms ? (
              <Fields>
                <Field label="Payment terms" value={data.commercialTerms.paymentTerms || 'Credit'} />
                <Field label="Credit period" value={`${data.commercialTerms.creditDays || 30} days`} />
                <Field label="Customer group" value={data.commercialTerms.customerGroup} />
                <Field label="Currency" value={data.commercialTerms.currency} />
                <Field label="Customer ID" value={data.commercialTerms.erpCustomerCode} mono />
              </Fields>
            ) : (
              <AppText size="sm" tone="muted">
                Commercial terms unavailable.
              </AppText>
            )}
          </Card>

          <Card style={{ gap: space.md }}>
            <SectionTitle action={data.credit ? <StatusBadge status={data.credit.availableAfterOrder < 0 ? 'UNDER_REVIEW' : data.credit.status} /> : undefined}>
              Payment & credit summary
            </SectionTitle>
            {data.credit ? (
              (() => {
                const avail = Math.max(0, data.credit.availableCredit);
                const covered = Math.min(data.credit.orderAmount, avail);
                const payNow = Math.max(0, data.credit.orderAmount - avail);
                const days = data.commercialTerms?.creditDays || 30;
                return (
                  <View style={{ gap: space.sm }}>
                    <TotalRow label="Credit limit" value={formatMoney(data.credit.creditLimit, cur)} />
                    <TotalRow label="Order total" value={formatMoney(data.credit.orderAmount, cur)} />
                    <TotalRow label={`Covered by credit (${days} days)`} value={formatMoney(covered, cur)} />
                    <TotalRow label="Pay immediately" value={formatMoney(payNow, cur)} />
                    <AppText size="xs" tone="muted">
                      {payNow > 0
                        ? `Your order exceeds your credit limit. Please pay ${formatMoney(payNow, cur)} immediately; the remaining ${formatMoney(covered, cur)} is due in ${days} days.`
                        : `This order is fully covered by your credit limit and is due in ${days} days.`}
                    </AppText>
                  </View>
                );
              })()
            ) : (
              <AppText size="sm" tone="muted">
                Credit status unavailable.
              </AppText>
            )}
          </Card>

          <Card style={{ gap: 0, padding: 0 }}>
            <View style={{ padding: space.md }}>
              <SectionTitle>Order review ({data.totals.items} products)</SectionTitle>
            </View>
            {data.lines.map((line) => {
              const maxAvail = availableQuantity(line.snapshot);
              const canFix = line.status === 'ACTIVE' && line.unitPrice != null && maxAvail >= line.moq && line.quantity > maxAvail;
              return (
                <View key={line.erpProductId} style={{ padding: space.md, gap: 4, borderTopWidth: 1, borderTopColor: colors.border }}>
                  <View style={{ flexDirection: 'row', gap: space.md }}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <AppText weight="medium">{line.name}</AppText>
                      <AppText size="xs" tone="muted">
                        {line.sku} · {line.packSize ?? '—'} · Qty {line.quantity} · Available {line.availableQty ?? '—'}
                      </AppText>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <AppText weight="medium">{formatMoney(line.lineTotal, line.currency)}</AppText>
                      <AppText size="xs" tone="muted">
                        {formatMoney(line.unitPrice, line.currency)} × {line.quantity} · incl. {line.gstRate ?? 0}% GST {formatMoney(splitInclusive(line.lineTotal, line.gstRate)?.gst, line.currency)}
                      </AppText>
                    </View>
                  </View>
                  {line.priceChanged && line.cartUnitPrice != null && line.unitPrice != null && (
                    <AppText size="xs" style={{ color: '#8a5a0c' }}>
                      Price changed: {formatMoney(line.cartUnitPrice, line.currency)} → {formatMoney(line.unitPrice, line.currency)}
                    </AppText>
                  )}
                  {line.errors.map((e) => (
                    <AppText key={e} size="xs" tone="danger">
                      {e}
                    </AppText>
                  ))}
                  {line.errors.length > 0 && (
                    <Row>
                      {canFix && <Button small variant="outline" title={`Update to ${maxAvail}`} disabled={busy} onPress={() => fixLine('set', line.erpProductId, line.sku, maxAvail)} />}
                      <Button small variant="ghost" title="Remove product" disabled={busy} onPress={() => fixLine('remove', line.erpProductId, line.sku, line.quantity)} />
                    </Row>
                  )}
                </View>
              );
            })}
          </Card>
        </View>
        <View style={{ width: isWide ? 340 : undefined, alignSelf: isWide ? 'flex-start' : 'stretch', gap: space.lg }}>
          {couponBox}
          {summary}
        </View>
      </View>

      <Sheet visible={!!editing} title="Edit address" onClose={() => setEditing(null)}>
        {editing && (
          <>
            <Row>
              <Ionicons name="information-circle-outline" size={16} color={colors.textMuted} />
              <AppText size="xs" tone="muted" style={{ flex: 1 }}>
                Only the business admin can change addresses.
              </AppText>
            </Row>
            <AddressForm initial={editing} lockType busy={savingAddr} onSubmit={(v) => saveAddress(v as unknown as Record<string, string>)} />
          </>
        )}
      </Sheet>
    </Screen>
  );
}
