import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { MiniProductCard, OfferTag, PriceText, ProductMedia } from '@/components/product';
import { AppText, Card, Chip, ErrorState, Grid, IconButton, LinkText, LoadingState, Notice, Screen, SearchBar, SectionTitle, StatusBadge, Tile } from '@/components/ui';
import { useLayout } from '@/hooks/use-layout';
import { api } from '@/lib/api';
import { formatDate, formatMoney } from '@/lib/format';
import { useFavouriteIds, useMe } from '@/lib/queries';
import type { CatalogItem, CatalogSort, DashboardSummary, Facets, HomeSections, ItemList, Notification } from '@/lib/types';
import { colors, radius, shadows, space, type Tint } from '@/theme';

type Icon = ComponentProps<typeof Ionicons>['name'];

function ProductStrip({ items, pricingPending, columns }: { items: CatalogItem[]; pricingPending?: boolean; columns: number }) {
  const router = useRouter();
  return (
    <Grid columns={columns} gap={space.sm}>
      {items.map((item) => (
        <Pressable
          key={item.erpProductId}
          accessibilityRole="link"
          style={{ flex: 1 }}
          onPress={() => router.push({ pathname: '/product/[id]', params: { id: item.erpProductId } })}>
          <Card style={{ gap: space.sm, flex: 1, padding: space.md }}>
            <View>
              <ProductMedia item={item} height={columns === 1 ? 96 : 110} />
              <OfferTag item={item} style={{ position: 'absolute', left: space.sm, bottom: space.sm }} />
            </View>
            {!!(item.manufacturer || item.brand) && (
              <AppText size="xs" weight="bold" numberOfLines={1} style={{ color: colors.primary, textTransform: 'uppercase', letterSpacing: 0.6 }}>
                {item.manufacturer || item.brand}
              </AppText>
            )}
            <AppText weight="bold" numberOfLines={2} style={{ color: colors.heading }}>
              {item.name}
            </AppText>
            <PriceText item={item} pending={pricingPending} />
          </Card>
        </Pressable>
      ))}
    </Grid>
  );
}

/** Sideways-scrolling row of up to 10 products, ending in a "View all" card. */
function ProductRail({ title, subtitle, items, pending, fav, onViewAll }: { title: string; subtitle: string; items: CatalogItem[]; pending?: boolean; fav: Set<string>; onViewAll: () => void }) {
  const { isPhone } = useLayout();
  const pad = isPhone ? space.lg : space.xl;
  if (!items.length) return null;
  return (
    <View style={{ gap: space.md }}>
      <SectionTitle subtitle={subtitle} action={<LinkText chevron onPress={onViewAll}>View all</LinkText>}>
        {title}
      </SectionTitle>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -pad }}
        contentContainerStyle={{ paddingHorizontal: pad, paddingVertical: 4, gap: space.md, alignItems: 'stretch' }}>
        {items.slice(0, 10).map((item) => (
          <MiniProductCard key={item.erpProductId} item={item} favourited={fav.has(item.erpProductId)} pending={pending} />
        ))}
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`View all ${title}`}
          onPress={onViewAll}
          style={({ pressed }) => ({ width: 120, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, backgroundColor: pressed ? colors.accent : colors.background, alignItems: 'center', justifyContent: 'center', gap: space.sm, padding: space.md, boxShadow: shadows.card })}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="arrow-forward" size={22} color={colors.primary} />
          </View>
          <AppText size="sm" weight="bold" tone="primary" style={{ textAlign: 'center' }}>
            View all
          </AppText>
        </Pressable>
      </ScrollView>
    </View>
  );
}

export default function Home() {
  const router = useRouter();
  const { isPhone, size } = useLayout();
  const [q, setQ] = useState('');
  const me = useMe();
  const summary = useQuery({ queryKey: ['commerce', 'dashboard-orders'], queryFn: () => api<DashboardSummary>('orders/summary') });
  const facets = useQuery({ queryKey: ['catalog', 'facets'], queryFn: () => api<Facets>('catalogue/facets'), staleTime: 5 * 60_000 });
  const recent = useQuery({ queryKey: ['catalog', 'recently-viewed'], queryFn: () => api<ItemList>('recently-viewed') });
  const favs = useQuery({ queryKey: ['catalog', 'favourites'], queryFn: () => api<ItemList>('favourites') });
  const notes = useQuery({ queryKey: ['notifications'], queryFn: () => api<Notification[]>('notifications'), refetchInterval: 60_000 });
  const sections = useQuery({ queryKey: ['catalog', 'home-sections'], queryFn: () => api<HomeSections>('home/sections'), staleTime: 2 * 60_000 });
  const favIds = useFavouriteIds();
  const fav = new Set(favIds.data ?? []);
  const browse = (params: { sort?: CatalogSort; category?: string }) => router.push({ pathname: '/products', params });
  const unread = (notes.data ?? []).filter((n) => !n.read_at).length;
  const org = me.data?.org;
  const isAdmin = me.data?.membership?.role === 'BUSINESS_ADMIN';
  const metricCols = isPhone ? 2 : size === 'desktop' ? 6 : 3;
  const stripCols = isPhone ? 2 : size === 'desktop' ? 3 : 2;

  const refresh = () => {
    summary.refetch();
    recent.refetch();
    favs.refetch();
    notes.refetch();
    me.refetch();
    sections.refetch();
  };

  const metrics: { label: string; value: number; icon: Icon; to: Href; tint: Tint }[] = summary.data
    ? [
        { label: 'Open orders', value: summary.data.openOrders, icon: 'clipboard-outline', to: '/orders', tint: 'teal' },
        { label: 'In processing', value: summary.data.inProcessing, icon: 'cube-outline', to: '/orders', tint: 'blue' },
        { label: 'In transit', value: summary.data.inTransit, icon: 'car-outline', to: '/orders', tint: 'amber' },
        { label: 'Delivered recently', value: summary.data.deliveredRecently, icon: 'checkmark-done-outline', to: '/orders', tint: 'green' },
        { label: 'Invoices available', value: summary.data.invoicesAvailable, icon: 'receipt-outline', to: '/invoices', tint: 'violet' },
        { label: 'Return requests', value: summary.data.returnRequests, icon: 'return-down-back-outline', to: '/returns', tint: 'rose' },
      ]
    : [];

  const actions: { to: Href; icon: Icon; label: string; show: boolean; tint: Tint }[] = [
    { to: '/saved-lists', icon: 'list-outline', label: 'Saved lists', show: true, tint: 'indigo' },
    { to: '/favourites', icon: 'heart-outline', label: 'Favourites', show: true, tint: 'rose' },
    { to: '/orders', icon: 'clipboard-outline', label: 'My orders', show: true, tint: 'green' },
    { to: '/invoices', icon: 'receipt-outline', label: 'Invoices', show: true, tint: 'violet' },
    { to: '/returns', icon: 'return-down-back-outline', label: 'Return requests', show: true, tint: 'amber' },
    { to: '/team', icon: 'people-outline', label: 'Manage team', show: isAdmin, tint: 'indigo' },
    { to: '/addresses', icon: 'location-outline', label: 'Addresses', show: true, tint: 'teal' },
    { to: '/documents', icon: 'document-text-outline', label: 'Documents', show: true, tint: 'slate' },
  ];

  return (
    <Screen
      brand
      onRefresh={refresh}
      refreshing={summary.isRefetching}
      headerRight={<IconButton icon="notifications-outline" label="Notifications" size={24} badge={unread} onPress={() => router.push('/notifications')} />}>
      {/* Welcome banner */}
      <View style={{ padding: space.lg, gap: space.md, borderRadius: radius.xl, backgroundColor: colors.primary, boxShadow: shadows.raised, overflow: 'hidden' }}>
        {/* soft decorative circles */}
        <View pointerEvents="none" style={{ position: 'absolute', right: -40, top: -50, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.08)' }} />
        <View pointerEvents="none" style={{ position: 'absolute', right: 40, bottom: -70, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.06)' }} />
        <View style={{ gap: 2 }}>
          <AppText size="sm" style={{ color: colors.primaryText, opacity: 0.85 }}>
            Welcome back{me.data?.profile?.full_name ? `, ${me.data.profile.full_name.split(' ')[0]}` : ''}
          </AppText>
          <AppText size="xl" weight="bold" accessibilityRole="header" numberOfLines={2} style={{ color: colors.primaryText }}>
            {org?.business_name ?? 'Dashboard'}
          </AppText>
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/products')}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.md, height: 40, borderRadius: radius.full, backgroundColor: colors.background, opacity: pressed ? 0.85 : 1 })}>
            <Ionicons name="grid-outline" size={16} color={colors.primary} />
            <AppText size="sm" weight="bold" tone="primary">
              Order products
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/orders')}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.md, height: 40, borderRadius: radius.full, backgroundColor: 'rgba(255,255,255,0.18)', opacity: pressed ? 0.85 : 1 })}>
            <Ionicons name="cube-outline" size={16} color={colors.primaryText} />
            <AppText size="sm" weight="bold" style={{ color: colors.primaryText }}>
              Track orders
            </AppText>
          </Pressable>
        </View>
      </View>

      {org?.reverification_required && <Notice tone="warning">Some verified details changed and are pending re-verification by our team.</Notice>}

      <SearchBar
        value={q}
        onChangeText={setQ}
        placeholder="Search medicines by name, brand, composition or SKU"
        onSubmit={() => q.trim() && router.push({ pathname: '/products', params: { q: q.trim() } })}
      />
      {!!facets.data?.categories.length && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
          {facets.data.categories.map((c) => (
            <Chip key={c.value} label={`${c.value} (${c.count})`} onPress={() => router.push({ pathname: '/products', params: { category: c.value } })} />
          ))}
        </ScrollView>
      )}

      {summary.isLoading ? (
        <LoadingState label="Loading dashboard…" variant="dashboard" />
      ) : summary.isError ? (
        <ErrorState error={summary.error} onRetry={() => summary.refetch()} />
      ) : (
        <View style={{ gap: space.md }}>
          <SectionTitle subtitle="Your orders at a glance">Order overview</SectionTitle>
          <Grid columns={metricCols} gap={space.md}>
            {metrics.map((m) => (
              <Tile key={m.label} icon={m.icon} tint={m.tint} value={m.value} title={m.label} onPress={() => router.push(m.to)} />
            ))}
          </Grid>
        </View>
      )}

      {!!summary.data?.recentOrders.length && (
        <View style={{ gap: space.md }}>
          <SectionTitle subtitle="Track, download and reorder" action={<LinkText chevron onPress={() => router.push('/orders')}>View all</LinkText>}>Recent orders</SectionTitle>
          <Card style={{ padding: 0, gap: 0 }}>
            {summary.data.recentOrders.map((o, i) => (
              <Pressable
                key={o.id}
                accessibilityRole="link"
                onPress={() => router.push({ pathname: '/order/[id]', params: { id: o.id } })}
                style={({ pressed }) => [
                  { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md },
                  i > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                  pressed && { backgroundColor: colors.secondary },
                ]}>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText size="sm" weight="bold">
                    {o.b2b_order_number}
                  </AppText>
                  <AppText size="xs" tone="muted" numberOfLines={1}>
                    {formatDate(o.created_at)}
                    {o.customer_po_number ? ` · PO ${o.customer_po_number}` : ''}
                  </AppText>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <StatusBadge status={o.customer_status} />
                  <AppText size="sm" weight="medium">
                    {formatMoney(Number(o.order_total), o.currency)}
                  </AppText>
                </View>
              </Pressable>
            ))}
          </Card>
        </View>
      )}

      {sections.isLoading ? (
        <LoadingState label="Loading products…" inline />
      ) : sections.data ? (
        <>
          <ProductRail title="New arrivals" subtitle="Latest products in the catalogue" items={sections.data.newArrivals} pending={sections.data.pricingPending} fav={fav} onViewAll={() => browse({ sort: 'newest' })} />
          <ProductRail title="Most discounted" subtitle="Biggest savings on MRP" items={sections.data.mostDiscounted} pending={sections.data.pricingPending} fav={fav} onViewAll={() => browse({ sort: 'discount' })} />
          {sections.data.categories.map((c) => (
            <ProductRail key={c.name} title={c.name} subtitle={`${c.total} product${c.total === 1 ? '' : 's'}`} items={c.items} pending={sections.data?.pricingPending} fav={fav} onViewAll={() => browse({ category: c.name })} />
          ))}
        </>
      ) : null}

      {!!recent.data?.items.length && (
        <View style={{ gap: space.md }}>
          <SectionTitle subtitle="Pick up where you left off">Continue ordering</SectionTitle>
          <ProductStrip items={recent.data.items.slice(0, 6)} pricingPending={recent.data.pricingPending} columns={stripCols} />
        </View>
      )}

      {!!favs.data?.items.length && (
        <View style={{ gap: space.md }}>
          <SectionTitle subtitle="Products you saved" action={<LinkText chevron onPress={() => router.push('/favourites')}>View all</LinkText>}>Favourites</SectionTitle>
          <ProductStrip items={favs.data.items.slice(0, 6)} pricingPending={favs.data.pricingPending} columns={stripCols} />
        </View>
      )}

      <View style={{ gap: space.md }}>
        <SectionTitle subtitle="Jump to any section">Quick actions</SectionTitle>
        <Grid columns={isPhone ? 3 : size === 'desktop' ? 4 : 3} gap={isPhone ? space.sm : space.md}>
          {actions
            .filter((a) => a.show)
            .map((a) => (
              <Tile key={a.label} layout={isPhone ? 'compact' : 'row'} icon={a.icon} tint={a.tint} title={a.label} onPress={() => router.push(a.to)} />
            ))}
        </Grid>
      </View>
    </Screen>
  );
}
