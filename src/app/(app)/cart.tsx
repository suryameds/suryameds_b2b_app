import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { OfferTag, ProductMedia, SaveToListButton } from '@/components/product';
import { AppText, Badge, Button, Card, IconChip, EmptyState, ErrorState, IconButton, LoadingState, Notice, Pager, QuantityInput, Row, Screen, TotalRow, DONE_BAR_ID } from '@/components/ui';
import { useLayout } from '@/hooks/use-layout';
import { availableQuantity, canPlaceOrders, cartEstimates, formatDateTime, formatMoney, orderRules, splitInclusive } from '@/lib/format';
import { useCart, useCartChange } from '@/lib/queries';
import type { CartLine as Line } from '@/lib/types';
import { colors, font, radius, space } from '@/theme';

const PAGE = 25;

function CartLine({ line }: { line: Line }) {
  const router = useRouter();
  const [q, setQ] = useState(line.quantity);
  const mut = useCartChange();
  const p = line.snapshot;
  const lineSplit = splitInclusive(p.price == null ? null : p.price * line.quantity, p.gstRate);
  const row = { productId: p.erpProductId, sku: p.sku };
  const stock = p.availableQty;
  const rules = orderRules(p, true);
  const changed = q !== line.quantity;
  return (
    <Card style={{ gap: space.md, borderColor: line.errors.length ? colors.danger : colors.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
        <View>
          <ProductMedia item={p} height={72} width={72} />
          <OfferTag item={p} style={{ position: 'absolute', left: 4, bottom: 4, paddingHorizontal: 4 }} />
        </View>
        <Pressable accessibilityRole="link" style={{ flex: 1, gap: 2 }} onPress={() => router.push({ pathname: '/product/[id]', params: { id: p.erpProductId } })}>
          <AppText weight="bold" numberOfLines={2}>
            {p.name}
          </AppText>
          <AppText size="xs" tone="muted" numberOfLines={1}>
            {p.sku}
            {p.packSize ? ` · ${p.packSize}` : ''}
          </AppText>
          <AppText size="sm" weight="medium" style={{ color: colors.primary }}>
            {formatMoney(p.price, p.currency)} <AppText size="xs" tone="muted">per pack</AppText>
          </AppText>
        </Pressable>
        <View style={{ flexDirection: 'row', marginTop: -space.xs, marginRight: -space.xs }}>
          <SaveToListButton item={p} quantity={line.quantity} />
          <IconButton
            icon="trash-outline"
            label={`Remove ${p.name}`}
            color={colors.danger}
            disabled={mut.isPending}
            onPress={() => mut.mutate({ action: 'remove', rows: [{ ...row, quantity: line.quantity }] })}
          />
        </View>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
        <Badge tone={stock == null ? 'neutral' : stock <= 0 ? 'danger' : stock < line.quantity ? 'warning' : 'success'} label={stock == null ? 'Stock unknown' : stock <= 0 ? 'Out of stock' : `${stock.toLocaleString('en-IN')} in stock`} />
        <Badge label={`GST ${p.gstRate ?? '—'}%`} />
        {!!rules && <Badge tone="info" label={rules} />}
      </View>

      {line.errors.map((e) => (
        <Notice key={e} tone="danger">
          {e}
        </Notice>
      ))}
      {line.warnings.map((w) => (
        <Notice key={w} tone="warning">
          {w}
        </Notice>
      ))}
      {line.errors.length > 0 && availableQuantity(p) >= p.moq && (
        <Button
          small
          variant="outline"
          title={`Update to available qty (${availableQuantity(p)})`}
          disabled={mut.isPending}
          onPress={() => mut.mutate({ action: 'set', rows: [{ ...row, quantity: availableQuantity(p) }] })}
        />
      )}

      <View style={{ height: 1, backgroundColor: colors.border }} />

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <QuantityInput value={q} onChange={setQ} step={p.orderMultiple} label={`Quantity for ${p.sku}`} />
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <AppText size="lg" weight="bold" numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(lineSplit?.total, p.currency)}
          </AppText>
          <AppText size="xs" tone="muted" numberOfLines={1}>
            Incl. {p.gstRate ?? 0}% GST {formatMoney(lineSplit?.gst, p.currency)}
          </AppText>
        </View>
      </View>
      {changed && (
        <Row>
          <Button small title={`Update quantity to ${q}`} loading={mut.isPending} onPress={() => mut.mutate({ action: 'set', rows: [{ ...row, quantity: q }] })} />
          <Button small variant="ghost" title="Undo" onPress={() => setQ(line.quantity)} />
        </Row>
      )}
    </Card>
  );
}

export default function Cart() {
  const router = useRouter();
  const { isWide } = useLayout();
  const cart = useCart(true, true);
  const mut = useCartChange();
  const [clear, setClear] = useState(false);
  const [notes, setNotes] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  if (cart.isLoading)
    return (
      <Screen title="Cart" back>
        <LoadingState label="Loading cart…" count={3} />
      </Screen>
    );
  if (cart.isError || !cart.data)
    return (
      <Screen title="Cart" back>
        <ErrorState error={cart.error} onRetry={() => cart.refetch()} />
      </Screen>
    );

  const data = cart.data;
  const total = cartEstimates(data.lines);
  const invalid = data.lines.filter((l) => l.errors.length);
  const unverified = data.lines.some((l) => l.snapshot.price == null || l.snapshot.gstRate == null);
  const roleOk = canPlaceOrders(data.role);
  const canCheckout = data.lines.length > 0 && invalid.length === 0 && data.mappingReady && roleOk;
  const hint = !data.mappingReady
    ? 'Ordering setup is pending for your business.'
    : !roleOk
      ? 'Your portal role does not have permission to place orders.'
      : invalid.length
        ? 'Resolve cart issues before checkout.'
        : 'Ready for checkout';
  const money = (v: number) => (unverified ? 'Unverified' : formatMoney(v, data.cart.currency));
  const totalPages = Math.max(1, Math.ceil(data.lines.length / PAGE));

  const summary = (
    <Card style={{ gap: space.md }}>
      <AppText size="lg" weight="bold">
        Estimated order total
      </AppText>
      <TotalRow label="Taxable value" value={money(total.subtotal)} />
      <TotalRow label="GST (included)" value={money(total.tax)} />
      <View style={{ height: 1, backgroundColor: colors.border }} />
      <TotalRow label="Total (incl. GST)" value={money(total.total)} strong />
      <Row>
        <Ionicons name={canCheckout ? 'checkmark-circle' : 'alert-circle'} size={18} color={canCheckout ? colors.success : colors.warning} />
        <AppText size="sm" tone={canCheckout ? 'success' : 'muted'} style={{ flex: 1 }}>
          {hint}
        </AppText>
      </Row>
      <Button title="Proceed to checkout" disabled={!canCheckout} onPress={() => router.push('/checkout')} />
      <AppText size="xs" tone="muted" style={{ textAlign: 'center' }}>
        Last checked: {data.cart.checked_at ? formatDateTime(data.cart.checked_at) : 'Not yet checked'}
      </AppText>
    </Card>
  );

  return (
    <Screen
      title="Cart"
      back
      onRefresh={() => mut.mutate({ action: 'refresh' })}
      refreshing={mut.isPending}
      footer={
        !isWide && data.lines.length > 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ flex: 1 }}>
              <AppText size="xs" tone="muted">
                Estimated total · {total.items} {total.items === 1 ? 'product' : 'products'}
              </AppText>
              <AppText size="lg" weight="bold">
                {money(total.total)}
              </AppText>
            </View>
            <Button title="Checkout" disabled={!canCheckout} onPress={() => router.push('/checkout')} />
          </View>
        ) : undefined
      }
      headerRight={total.items > 0 ? <IconButton icon="trash-outline" label="Clear cart" onPress={() => setClear(true)} /> : undefined}>
      {data.lines.length > 0 && (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md }}>
          <IconChip icon="bag-handle-outline" tint="teal" size={44} />
          <View style={{ flex: 1 }}>
            <AppText weight="bold">
              {total.items} {total.items === 1 ? 'product' : 'products'} · {total.quantity} {total.quantity === 1 ? 'pack' : 'packs'}
            </AppText>
            <AppText size="xs" tone="muted">
              Checked {data.cart.checked_at ? formatDateTime(data.cart.checked_at) : 'not yet'} · rechecked again at checkout
            </AppText>
          </View>
          <Button small variant="outline" title="Refresh" loading={mut.isPending} onPress={() => mut.mutate({ action: 'refresh' })} />
        </Card>
      )}

      {clear && (
        <Card style={{ borderColor: colors.danger, gap: space.md }}>
          <AppText weight="medium">Remove every product from your cart?</AppText>
          <Row>
            <Button small variant="danger" title="Confirm clear" disabled={mut.isPending} onPress={() => mut.mutate({ action: 'clear' }, { onSuccess: () => setClear(false) })} />
            <Button small variant="outline" title="Cancel" onPress={() => setClear(false)} />
          </Row>
        </Card>
      )}

      {!data.lines.length ? (
        <EmptyState title="Your cart is empty" action={<Button title="Browse products" onPress={() => router.push('/products')} />} />
      ) : (
        <View style={{ gap: space.lg }}>
          {invalid.length > 0 && (
            <Notice tone="danger">
              {invalid.length} {invalid.length === 1 ? 'item needs' : 'items need'} attention: {invalid.map((l) => l.snapshot.name).join(', ')}
            </Notice>
          )}
          <View style={{ flexDirection: isWide ? 'row' : 'column', gap: space.lg, alignItems: 'flex-start' }}>
            <View style={{ flex: isWide ? 1 : undefined, alignSelf: 'stretch', gap: space.lg }}>
              <View style={{ gap: space.md }}>
                {data.lines.slice((page - 1) * PAGE, page * PAGE).map((l) => (
                  <CartLine key={`${l.id}-${l.quantity}`} line={l} />
                ))}
              </View>
              <Pager page={page} totalPages={totalPages} onChange={setPage} />
              <Card style={{ gap: space.sm }}>
                <AppText weight="bold">Order notes</AppText>
                <AppText size="xs" tone="muted">
                  Optional delivery or packing instructions for this order.
                </AppText>
                <TextInput
                  inputAccessoryViewID={DONE_BAR_ID}
                  accessibilityLabel="Order notes"
                  multiline
                  maxLength={1000}
                  value={notes ?? data.cart.notes ?? ''}
                  onChangeText={setNotes}
                  placeholder="Add delivery instructions, preferred slot, etc."
                  placeholderTextColor={colors.textMuted}
                  style={{ minHeight: 80, borderWidth: 1, borderColor: colors.input, borderRadius: radius.lg, padding: space.md, fontSize: font.md, color: colors.text, textAlignVertical: 'top' }}
                />
                <Button
                  small
                  variant="outline"
                  title="Save notes"
                  disabled={notes === null || mut.isPending}
                  onPress={() => mut.mutate({ action: 'notes', notes: notes ?? '' }, { onSuccess: () => setNotes(null) })}
                />
              </Card>
            </View>
            <View style={{ width: isWide ? 340 : undefined, alignSelf: isWide ? 'flex-start' : 'stretch' }}>{summary}</View>
          </View>
        </View>
      )}
    </Screen>
  );
}
