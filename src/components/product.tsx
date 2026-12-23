import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText, Badge, Button, Card, IconButton, QuantityInput, Select, Sheet, TextField } from '@/components/ui';
import { api } from '@/lib/api';
import { flyFrom, type ViewRef } from '@/lib/fly';
import { AVAILABILITY_LABELS, formatMoney, orderRules, validateQuantity } from '@/lib/format';
import { useCartChange, useToggleFavourite } from '@/lib/queries';
import { toast } from '@/lib/toast';
import type { CatalogItem, SavedList } from '@/lib/types';
import { colors, radius, space } from '@/theme';

export function AvailabilityBadge({ status, qty }: { status: string | null; qty?: number | null }) {
  if (!status)
    return (
      <AppText size="xs" tone="muted">
        Availability unavailable
      </AppText>
    );
  const tone = status === 'IN_STOCK' ? 'success' : status === 'LOW_STOCK' ? 'warning' : 'danger';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
      <Badge label={AVAILABILITY_LABELS[status] ?? status} tone={tone} />
      {qty != null && (
        <AppText size="xs" tone="muted">
          {qty.toLocaleString('en-IN')} available
        </AppText>
      )}
    </View>
  );
}

export function PriceText({ item, pending, unavailable, large }: { item: CatalogItem; pending?: boolean; unavailable?: boolean; large?: boolean }) {
  if (pending)
    return (
      <AppText size="xs" tone="muted">
        Pricing setup pending
      </AppText>
    );
  if (unavailable || item.price == null)
    return (
      <AppText size="xs" tone="muted">
        {unavailable ? 'Price temporarily unavailable' : 'Price unavailable'}
      </AppText>
    );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm, flexWrap: 'wrap' }}>
      <AppText size={large ? 'xl' : 'md'} weight="bold">
        {formatMoney(item.price, item.currency)}
      </AppText>
      {item.mrp != null && item.mrp > item.price && (
        <AppText size="xs" tone="muted" style={{ textDecorationLine: 'line-through' }}>
          {formatMoney(item.mrp, item.currency)}
        </AppText>
      )}
    </View>
  );
}

export function FavouriteButton({ productId, favourited }: { productId: string; favourited: boolean }) {
  const mut = useToggleFavourite();
  const ref = useRef<ViewRef>(null);
  return (
    <View ref={ref} collapsable={false}>
      <IconButton
        icon={favourited ? 'heart' : 'heart-outline'}
        color={favourited ? colors.danger : colors.textMuted}
        label={favourited ? 'Remove from favourites' : 'Add to favourites'}
        disabled={mut.isPending}
        onPress={() => {
          if (!favourited) flyFrom(ref.current, 'fav');
          mut.mutate(productId);
        }}
      />
    </View>
  );
}

/** The smallest allowed quantity for a product (its minimum, rounded up to its multiple). */
export function firstQuantity(item: CatalogItem) {
  const step = Math.max(1, item.orderMultiple || 1);
  return Math.max(step, Math.ceil((item.moq || 0) / step) * step);
}

/** One-tap "+ Add" for product rows on Home: adds the smallest allowed quantity and flies to the cart. */
export function QuickAddButton({ item, pending }: { item: CatalogItem; pending?: boolean }) {
  const mut = useCartChange();
  const ref = useRef<ViewRef>(null);
  const qty = firstQuantity(item);
  const blocked = pending || item.price == null || item.availabilityStatus === 'OUT_OF_STOCK';
  return (
    <View ref={ref} collapsable={false}>
      <Button
        small
        title={item.availabilityStatus === 'OUT_OF_STOCK' ? 'Out of stock' : qty > 1 ? `+ Add ${qty}` : '+ Add'}
        disabled={blocked}
        onPress={() => {
          flyFrom(ref.current, 'cart');
          mut.mutate({ action: 'add', rows: [{ productId: item.erpProductId, sku: item.sku, quantity: qty }], items: [item] }, { onSuccess: () => toast(`${item.name} added to cart`) });
        }}
      />
    </View>
  );
}

/** "Add to saved list": pick one of your lists or name a new one. */
export function SaveToListButton({ item, quantity }: { item: CatalogItem; quantity: number }) {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const lists = useQuery({ queryKey: ['commerce', 'lists'], queryFn: () => api<SavedList[]>('saved-lists'), enabled: open });
  const save = async () => {
    setBusy(true);
    try {
      let listId = id;
      if (!listId) listId = (await api<{ id: string }>('saved-lists/edit', { action: 'create', name: name.trim() })).id;
      await api('saved-lists/edit', { action: 'item', id: listId, productId: item.erpProductId, sku: item.sku, quantity: Math.max(1, quantity) });
      qc.invalidateQueries({ queryKey: ['commerce', 'lists'] });
      toast('Product saved');
      setOpen(false);
      setName('');
      setId('');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save product', 'danger');
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <IconButton icon="list-outline" label="Add to saved list" onPress={() => setOpen(true)} color={colors.primary} />
      <Sheet visible={open} title="Add to saved list" onClose={() => setOpen(false)}>
        <AppText size="sm" tone="muted">
          {item.name}
        </AppText>
        <Select
          label="Existing list"
          value={id}
          placeholder={lists.isLoading ? 'Loading lists…' : 'Choose an existing list'}
          options={(lists.data ?? []).filter((l) => l.owned).map((l) => ({ value: l.id, label: l.name }))}
          onChange={(v) => {
            setId(v);
            setName('');
          }}
        />
        <TextField
          label="Or create a new list"
          value={name}
          maxLength={100}
          onChangeText={(t) => {
            setName(t);
            setId('');
          }}
        />
        <Button title="Save product" loading={busy} disabled={!id && !name.trim()} onPress={save} />
      </Sheet>
    </>
  );
}

/** Quantity stepper plus "Add to cart", using the product's minimum and multiple like the website. */
export function OrderControls({ item, pending, detail, compact }: { item: CatalogItem; pending?: boolean; detail?: boolean; compact?: boolean }) {
  const step = Math.max(1, item.orderMultiple || 1);
  const [qty, setQty] = useState(() => firstQuantity(item));
  const mut = useCartChange();
  const addRef = useRef<ViewRef>(null);
  const errors = validateQuantity(item, qty);
  const add = () => {
    flyFrom(addRef.current, 'cart');
    mut.mutate({ action: 'add', rows: [{ productId: item.erpProductId, sku: item.sku, quantity: qty }], items: [item] }, { onSuccess: () => toast(`${item.name} added to cart`) });
  };
  return (
    <View style={{ gap: space.sm }}>
      {compact ? (
        <View style={{ gap: space.sm }}>
          <QuantityInput stretch value={qty} onChange={setQty} step={step} label={`Quantity for ${item.sku}`} />
          <View ref={addRef} collapsable={false}>
            <Button small title="+ Add" disabled={pending || errors.length > 0} onPress={add} />
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
          <QuantityInput value={qty} onChange={setQty} step={step} label={`Quantity for ${item.sku}`} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, flexGrow: 1 }}>
            <View ref={addRef} collapsable={false} style={{ flexGrow: 1 }}>
              <Button small title="Add to cart" disabled={pending || errors.length > 0} onPress={add} />
            </View>
            <SaveToListButton item={item} quantity={qty} />
          </View>
        </View>
      )}
      {pending ? (
        <AppText size="xs" tone="muted">
          Ordering setup is pending for your account.
        </AppText>
      ) : errors.length > 0 ? (
        <AppText size="xs" tone="danger">
          {errors[0]}
        </AppText>
      ) : detail ? (
        <AppText size="xs" tone="muted">
          Estimated line value: {formatMoney((item.price ?? 0) * qty, item.currency)}
        </AppText>
      ) : null}
    </View>
  );
}

/**
 * Default pictures by category, for products that have no photo yet. Matched on words in the category
 * name so new categories with similar names pick a sensible picture; anything else gets the general one.
 */
const CATEGORY_ART: { match: RegExp; image: number }[] = [
  { match: /respir|cough|cold|asthma|allerg/i, image: require('@/assets/categories/respiratory.png') },
  { match: /cardi|heart|blood pressure|hypertens/i, image: require('@/assets/categories/cardiac.png') },
  { match: /antibio|infect|antisept/i, image: require('@/assets/categories/antibiotics.png') },
  { match: /vitamin|supplement|nutri|mineral/i, image: require('@/assets/categories/vitamins.png') },
  { match: /analges|pain|antipyret|fever/i, image: require('@/assets/categories/analgesics.png') },
  { match: /gastro|digest|antacid|stomach|liver/i, image: require('@/assets/categories/gastro.png') },
  { match: /diabet|insulin|glucose/i, image: require('@/assets/categories/diabetes.png') },
];
const DEFAULT_ART: number = require('@/assets/categories/default.png');

export function categoryImage(category: string | null | undefined) {
  return (category && CATEGORY_ART.find((a) => a.match.test(category))?.image) || DEFAULT_ART;
}

/** Product photo, or the default picture for its category when there is no photo yet. */
export function ProductMedia({ item, height = 120, width }: { item: CatalogItem; height?: number; width?: number }) {
  return (
    <View style={{ height, width, alignSelf: width ? undefined : 'stretch', borderRadius: radius.lg, backgroundColor: colors.surface, overflow: 'hidden' }}>
      <Image
        source={item.imageUrl ? { uri: item.imageUrl } : categoryImage(item.category)}
        placeholder={item.imageUrl ? categoryImage(item.category) : undefined}
        contentFit={item.imageUrl ? 'contain' : 'cover'}
        transition={150}
        style={{ width: '100%', height: '100%' }}
        accessibilityLabel={item.name}
      />
    </View>
  );
}

/** Orange "% OFF" tag when the price is below MRP. */
export function OfferTag({ item, style }: { item: CatalogItem; style?: object }) {
  if (item.mrp == null || item.price == null || item.mrp <= item.price) return null;
  const pct = Math.round(((item.mrp - item.price) / item.mrp) * 100);
  if (pct < 1) return null;
  return (
    <View style={[{ backgroundColor: colors.offer, borderRadius: radius.md, paddingHorizontal: 7, paddingVertical: 2 }, style]}>
      <AppText size="xs" weight="bold" style={{ color: colors.primaryText }} maxFontSizeMultiplier={1.3}>
        {pct}% OFF
      </AppText>
    </View>
  );
}

type CardProps = { item: CatalogItem; favourited: boolean; pricingPending?: boolean; pricingUnavailable?: boolean; showOrder?: boolean };

/** Product card for grids, in the retail app's style, with the website's ordering rules. */
export function ProductCard({ item, favourited, pricingPending, pricingUnavailable, showOrder = true }: CardProps) {
  const router = useRouter();
  const open = () => router.push({ pathname: '/product/[id]', params: { id: item.erpProductId } });
  const maker = item.manufacturer || item.brand;
  const low = item.availabilityStatus === 'LOW_STOCK';
  const out = item.availabilityStatus === 'OUT_OF_STOCK';
  return (
    <Card style={{ flex: 1, padding: space.md, gap: space.sm }}>
      <Pressable accessibilityRole="link" accessibilityLabel={`Open ${item.name}`} onPress={open} style={{ gap: space.sm }}>
        <View>
          <ProductMedia item={item} />
          <OfferTag item={item} style={{ position: 'absolute', left: space.sm, bottom: space.sm }} />
          <View style={{ position: 'absolute', top: 0, right: 0 }}>
            <FavouriteButton productId={item.erpProductId} favourited={favourited} />
          </View>
        </View>
        <View style={{ gap: 2 }}>
          {!!maker && (
            <AppText size="xs" weight="bold" numberOfLines={1} style={{ color: colors.primary, textTransform: 'uppercase', letterSpacing: 0.6 }}>
              {maker}
            </AppText>
          )}
          <AppText weight="bold" numberOfLines={2} style={{ color: colors.heading, minHeight: 40 }}>
            {item.name}
          </AppText>
          <AppText size="xs" tone="muted" numberOfLines={1}>
            {[item.packSize, item.composition].filter(Boolean).join(' · ') || item.sku}
          </AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
            <Ionicons name={out ? 'close-circle-outline' : low ? 'alert-circle-outline' : 'checkmark-circle-outline'} size={14} color={out ? colors.danger : low ? colors.warning : colors.success} />
            <AppText size="xs" weight="medium" numberOfLines={1} style={{ color: out ? colors.danger : low ? colors.warning : colors.success }}>
              {item.availabilityStatus ? (AVAILABILITY_LABELS[item.availabilityStatus] ?? item.availabilityStatus) : 'Stock unknown'}
            </AppText>
          </View>
        </View>
      </Pressable>
      <View style={{ height: 1, backgroundColor: colors.border }} />
      <View style={{ gap: 2 }}>
        <PriceText item={item} pending={pricingPending} unavailable={pricingUnavailable} />
        {orderRules(item) ? (
          <AppText size="xs" tone="muted" numberOfLines={1}>
            {orderRules(item)}
          </AppText>
        ) : null}
      </View>
      {showOrder && <OrderControls item={item} pending={pricingPending || pricingUnavailable} compact />}
    </Card>
  );
}

/** A fixed-width product card for sideways-scrolling rows on Home. */
export function MiniProductCard({ item, favourited, pending, width = 168 }: { item: CatalogItem; favourited: boolean; pending?: boolean; width?: number }) {
  const router = useRouter();
  const maker = item.manufacturer || item.brand;
  return (
    <Card style={{ width, padding: space.sm, gap: space.xs }}>
      <Pressable accessibilityRole="link" accessibilityLabel={`Open ${item.name}`} onPress={() => router.push({ pathname: '/product/[id]', params: { id: item.erpProductId } })} style={{ gap: space.xs }}>
        <View>
          <ProductMedia item={item} height={104} />
          <OfferTag item={item} style={{ position: 'absolute', left: 6, bottom: 6 }} />
          <View style={{ position: 'absolute', top: -2, right: -2 }}>
            <FavouriteButton productId={item.erpProductId} favourited={favourited} />
          </View>
        </View>
        {!!maker && (
          <AppText size="xs" weight="bold" numberOfLines={1} style={{ color: colors.primary, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 2 }}>
            {maker}
          </AppText>
        )}
        <AppText size="sm" weight="bold" numberOfLines={2} style={{ color: colors.heading, minHeight: 36 }}>
          {item.name}
        </AppText>
        <PriceText item={item} pending={pending} />
      </Pressable>
      <View style={{ marginTop: 'auto' }}>
        <QuickAddButton item={item} pending={pending} />
      </View>
    </Card>
  );
}
