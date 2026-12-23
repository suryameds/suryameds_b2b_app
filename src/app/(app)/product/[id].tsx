import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';

import { AvailabilityBadge, FavouriteButton, OfferTag, OrderControls, PriceText, ProductMedia } from '@/components/product';
import { AppText, Badge, Button, Card, EmptyState, ErrorState, Field, Fields, LoadingState, Notice, Screen, SectionTitle } from '@/components/ui';
import { useLayout } from '@/hooks/use-layout';
import { api } from '@/lib/api';
import { formatMoney, splitInclusive } from '@/lib/format';
import { useFavouriteIds } from '@/lib/queries';
import type { ProductDetail } from '@/lib/types';
import { colors, radius, space } from '@/theme';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isWide } = useLayout();
  const q = useQuery({ queryKey: ['catalog', 'product', id], queryFn: () => api<ProductDetail>('products/detail', { productId: id }) });
  const favIds = useFavouriteIds();

  if (q.isLoading)
    return (
      <Screen title="Product" back>
        <LoadingState label="Loading product…" variant="detail" />
      </Screen>
    );
  if (q.isError)
    return (
      <Screen title="Product" back>
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </Screen>
    );
  if (!q.data?.found)
    return (
      <Screen title="Product" back>
        <EmptyState
          title="Product unavailable"
          text="This product is no longer in the catalogue or has been discontinued."
          action={<Button title="Back to products" variant="outline" onPress={() => router.replace('/products')} />}
        />
      </Screen>
    );

  const { item, pricingPending, pricingUnavailable, availabilityUnavailable, description, storageInfo } = q.data;
  const inactive = item.status !== 'ACTIVE';

  return (
    <Screen
      title={item.name}
      back
      headerRight={<FavouriteButton productId={item.erpProductId} favourited={(favIds.data ?? []).includes(item.erpProductId)} />}
      onRefresh={() => q.refetch()}
      refreshing={q.isRefetching}>
      <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        <ProductMedia item={item} height={isWide ? 300 : 220} />
        <OfferTag item={item} style={{ position: 'absolute', left: space.md, bottom: space.md }} />
      </View>
      <View style={{ gap: space.xs }}>
        <AppText size="xl" weight="bold">
          {item.name}
        </AppText>
        <AppText tone="muted">{[item.composition, item.manufacturer].filter(Boolean).join(' · ')}</AppText>
      </View>
      {inactive && <Notice tone="warning">This product is currently unavailable and cannot be ordered.</Notice>}

      <View style={{ flexDirection: isWide ? 'row' : 'column', gap: space.lg, alignItems: 'flex-start' }}>
        <Card style={{ flex: isWide ? 2 : undefined, alignSelf: 'stretch', gap: space.md }}>
          <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, padding: space.md }}>
            <Field label="Composition" value={item.composition} />
          </View>
          <Fields>
            <Field label="SKU" value={item.sku} mono />
            <Field label="Brand" value={item.brand} />
            <Field label="Manufacturer" value={item.manufacturer} />
            <Field label="Category" value={item.category} />
            <Field label="Sub category" value={item.subcategory} />
            <Field label="Pack size" value={item.packSize} />
            <Field label="Unit of measure" value={item.uom} />
            <Field label="HSN" value={item.hsn} mono />
            <Field label="Status" value={<Badge label={inactive ? item.status : 'Active'} tone={inactive ? 'warning' : 'success'} />} />
          </Fields>
          {!!description && (
            <AppText size="sm" tone="muted">
              {description}
            </AppText>
          )}
          {!!storageInfo && (
            <AppText size="xs" tone="muted">
              Storage: {storageInfo}
            </AppText>
          )}
        </Card>

        <View style={{ flex: isWide ? 1 : undefined, alignSelf: 'stretch', gap: space.lg }}>
          <Card style={{ gap: space.md }}>
            <SectionTitle>Commercial</SectionTitle>
            <View style={{ gap: 2 }}>
              <AppText size="xs" tone="muted">
                Your price (incl. GST)
              </AppText>
              <PriceText item={item} pending={pricingPending} unavailable={pricingUnavailable} large />
            </View>
            {!pricingPending && !pricingUnavailable && <GstBreakdown price={item.price} gstRate={item.gstRate} currency={item.currency} uom={item.uom} />}
            <Fields>
              <Field label="MRP" value={item.mrp != null ? formatMoney(item.mrp, item.currency) : null} />
              <Field label="GST" value={item.gstRate != null ? `${item.gstRate}%` : null} />
              <Field label="Minimum order" value={(item.moq ?? 0) > 1 ? `${item.moq} ${item.uom ?? 'units'}` : 'No minimum'} />
              <Field label="Order multiple" value={String(item.orderMultiple)} />
            </Fields>
          </Card>
          <Card style={{ gap: space.md }}>
            <SectionTitle>Availability</SectionTitle>
            {availabilityUnavailable ? (
              <AppText size="sm" tone="muted">
                Availability could not be confirmed.
              </AppText>
            ) : (
              <AvailabilityBadge status={item.availabilityStatus} qty={item.availableQty} />
            )}
            <OrderControls item={item} pending={pricingPending || pricingUnavailable} detail />
            <AppText size="xs" tone="muted">
              Availability and pricing will be revalidated before order submission.
            </AppText>
          </Card>
        </View>
      </View>
    </Screen>
  );
}

/** Shows how the GST-inclusive price splits into taxable value and GST (half CGST, half SGST). */
function GstBreakdown({ price, gstRate, currency, uom }: { price: number | null; gstRate: number | null; currency: string; uom: string | null }) {
  const s = splitInclusive(price, gstRate);
  if (!s || gstRate == null) return null;
  const cgst = Math.round(s.gst * 50) / 100;
  const sgst = Math.round((s.gst - cgst) * 100) / 100;
  const row = (label: string, value: string, strong?: boolean) => (
    <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
      <AppText size="sm" tone={strong ? undefined : 'muted'} weight={strong ? 'bold' : undefined}>
        {label}
      </AppText>
      <AppText size="sm" weight={strong ? 'bold' : 'medium'}>
        {value}
      </AppText>
    </View>
  );
  return (
    <View style={{ gap: space.xs, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
      <AppText size="xs" tone="muted">
        How the price is worked out (per {uom || 'unit'})
      </AppText>
      {row('Taxable value', formatMoney(s.taxable, currency))}
      {row(`GST ${gstRate}% (included)`, formatMoney(s.gst, currency))}
      {row(`  CGST ${gstRate / 2}% + SGST ${gstRate / 2}%`, `${formatMoney(cgst, currency)} + ${formatMoney(sgst, currency)}`)}
      {row('Price (incl. GST)', formatMoney(s.total, currency), true)}
    </View>
  );
}
