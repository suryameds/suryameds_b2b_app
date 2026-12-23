import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';

import { SupportCard } from '@/components/support-card';
import { AppText, Button, Card, EmptyState, ErrorState, Field, Fields, LoadingState, Screen, StatusBadge } from '@/components/ui';
import { api } from '@/lib/api';
import { addressLine, formatDateTime, formatMoney, orderItemName } from '@/lib/format';
import type { Order, OrderItem } from '@/lib/types';
import { colors, radius, shadows, space } from '@/theme';

export default function OrderConfirmation() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const q = useQuery({ queryKey: ['commerce', 'confirmation', id], queryFn: () => api<{ order: Order; items: OrderItem[] } | null>('orders/confirmation', { orderId: id }) });

  if (q.isLoading)
    return (
      <Screen title="Order placed" back>
        <LoadingState label="Loading your order…" variant="detail" />
      </Screen>
    );
  if (q.isError)
    return (
      <Screen title="Order placed" back>
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </Screen>
    );
  if (!q.data)
    return (
      <Screen title="Order placed" back>
        <EmptyState title="Order not found" action={<Button title="My orders" onPress={() => router.replace('/orders')} />} />
      </Screen>
    );

  const { order, items } = q.data;
  const pending = order.submission_state === 'ERP_CONFIRMATION_PENDING';
  const shopMore = () => router.dismissTo('/');
  return (
    <Screen title="Order placed" maxWidth={760}>
      {/* Thank-you hero */}
      <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xl, paddingHorizontal: space.lg, borderRadius: radius.xl, backgroundColor: colors.background, boxShadow: shadows.card, overflow: 'hidden' }}>
        <View pointerEvents="none" style={{ position: 'absolute', top: -60, left: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: colors.accent, opacity: 0.6 }} />
        <View pointerEvents="none" style={{ position: 'absolute', bottom: -70, right: -50, width: 180, height: 180, borderRadius: 90, backgroundColor: colors.accent, opacity: 0.5 }} />
        <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: pending ? colors.warning : colors.success, alignItems: 'center', justifyContent: 'center', boxShadow: shadows.raised }}>
          <Ionicons name={pending ? 'time' : 'checkmark'} size={56} color={colors.primaryText} />
        </View>
        <AppText weight="bold" style={{ fontSize: 28, lineHeight: 34, textAlign: 'center', color: colors.heading }}>
          Thank you!
        </AppText>
        <AppText style={{ textAlign: 'center', color: colors.textMuted }}>
          {pending
            ? 'We have received your order. Confirmation from our team is pending; we will update you shortly.'
            : 'Your order has been placed successfully. We will keep you updated as it is packed and dispatched.'}
        </AppText>
        <View style={{ alignItems: 'center', gap: space.xs, marginTop: space.xs }}>
          <AppText size="xs" tone="muted">
            Order number
          </AppText>
          <AppText size="lg" weight="bold" style={{ color: colors.primary, letterSpacing: 0.5 }}>
            {order.b2b_order_number}
          </AppText>
          <StatusBadge status={order.customer_status} />
        </View>
      </View>

      <Card style={{ gap: space.md }}>
        <AppText size="lg" weight="bold" style={{ color: colors.heading }}>
          Order summary
        </AppText>
        <Fields>
          <Field label="Order date" value={formatDateTime(order.created_at)} />
          <Field label="Order amount (est.)" value={formatMoney(Number(order.order_total), order.currency)} />
          <Field label="ERP order reference" value={order.erp_order_number} mono />
          <Field label="Customer PO" value={order.customer_po_number} mono />
          <Field label="Payment terms" value={order.payment_terms} />
          <Field label="Items" value={`${items.length} product${items.length === 1 ? '' : 's'}`} />
        </Fields>
        <View style={{ gap: 2, paddingTop: space.sm, borderTopWidth: 1, borderTopColor: colors.border }}>
          <AppText size="xs" tone="muted">
            Delivering to
          </AppText>
          <AppText weight="medium">{order.shipping_address_snapshot?.label || order.shipping_address_snapshot?.city}</AppText>
          <AppText size="sm" tone="muted">
            {addressLine(order.shipping_address_snapshot)}
          </AppText>
        </View>
        <View style={{ gap: space.sm, paddingTop: space.sm, borderTopWidth: 1, borderTopColor: colors.border }}>
          {items.slice(0, 5).map((it) => (
            <View key={it.id} style={{ flexDirection: 'row', gap: space.md }}>
              <AppText size="sm" style={{ flex: 1 }} numberOfLines={1}>
                {orderItemName(it)} × {it.quantity}
              </AppText>
              <AppText size="sm" weight="medium">
                {formatMoney(Number(it.line_total), order.currency)}
              </AppText>
            </View>
          ))}
          {items.length > 5 && (
            <AppText size="xs" tone="muted">
              + {items.length - 5} more
            </AppText>
          )}
        </View>
      </Card>

      <SupportCard title="Need help with this order?" text="Call or email us any time about your order, delivery or invoice." />

      <View style={{ gap: space.sm }}>
        <Button title="Shop more" onPress={shopMore} />
        <Button title="View order details" variant="outline" onPress={() => router.replace({ pathname: '/order/[id]', params: { id: order.id } })} />
      </View>
    </Screen>
  );
}
