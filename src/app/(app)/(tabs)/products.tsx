import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { ProductCard } from '@/components/product';
import { AppText, Button, Chip, EmptyState, ErrorState, Grid, LoadingState, Notice, Row, Screen, SearchBar, Select, Sheet } from '@/components/ui';
import { useLayout } from '@/hooks/use-layout';
import { api } from '@/lib/api';
import { useFavouriteIds } from '@/lib/queries';
import type { CatalogPage, CatalogSort, Facets } from '@/lib/types';
import { colors, space } from '@/theme';

const SORTS: { value: CatalogSort; label: string }[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'name_asc', label: 'Name A–Z' },
  { value: 'name_desc', label: 'Name Z–A' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'newest', label: 'Newest' },
  { value: 'discount', label: 'Biggest discount' },
];

type Filters = { category?: string; subcategory?: string; composition?: string; manufacturer?: string };
const ALL = '__all';
/** Products fetched from the server per page; more load as you scroll. */
const PAGE_SIZE = 40;

export default function Products() {
  const params = useLocalSearchParams<{ q?: string; category?: string; sort?: string }>();
  const sortParam = SORTS.some((x) => x.value === params.sort) ? (params.sort as CatalogSort) : undefined;
  const { size, width } = useLayout();
  const [q, setQ] = useState(params.q ?? '');
  const [query, setQuery] = useState(params.q ?? '');
  const [filters, setFilters] = useState<Filters>({ category: params.category });
  const [sort, setSort] = useState<CatalogSort>(sortParam ?? 'relevance');
  const [showFilters, setShowFilters] = useState(false);

  // Links from Home (search box, category chips) update the screen even when it is already open.
  const [seen, setSeen] = useState({ q: params.q, category: params.category, sort: params.sort });
  if (seen.q !== params.q || seen.category !== params.category || seen.sort !== params.sort) {
    setSeen({ q: params.q, category: params.category, sort: params.sort });
    if (params.sort !== seen.sort) {
      setSort(sortParam ?? 'relevance');
      if (params.category === undefined) setFilters({});
    }
    if (params.q !== undefined && params.q !== seen.q) {
      setQ(params.q);
      setQuery(params.q);
    }
    if (params.category !== undefined && params.category !== seen.category) setFilters({ category: params.category });
  }
  // Search as you type, after a short pause (as on the website).
  useEffect(() => {
    const t = setTimeout(() => {
      if (q !== query) setQuery(q);
    }, 350);
    return () => clearTimeout(t);
  }, [q, query]);

  const facets = useQuery({ queryKey: ['catalog', 'facets'], queryFn: () => api<Facets>('catalogue/facets'), staleTime: 5 * 60_000 });
  // Server pages of 40: the next page loads as you near the bottom of the list.
  const pageQ = useInfiniteQuery({
    queryKey: ['catalog', 'list', query, filters, sort],
    queryFn: ({ pageParam }) => api<CatalogPage>('catalogue', { query: query.trim() || undefined, ...filters, sort, page: pageParam, pageSize: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });
  const fetchNext = pageQ.fetchNextPage;
  const loadMore = () => {
    if (pageQ.hasNextPage && !pageQ.isFetchingNextPage && !pageQ.isFetching) void pageQ.fetchNextPage();
  };
  const favIds = useFavouriteIds();
  const fav = new Set(favIds.data ?? []);

  const setFilter = (patch: Filters) => setFilters((f) => ({ ...f, ...patch }));
  const active = [filters.category, filters.subcategory, filters.composition, filters.manufacturer].filter(Boolean).length;
  const subOptions = (facets.data?.subcategories ?? []).filter((s) => !filters.category || s.category === filters.category);
  const opt = (list: { value: string; count: number }[] = []) => [{ value: ALL, label: 'All' }, ...list.map((f) => ({ value: f.value, label: `${f.value} (${f.count})` }))];
  const cols = size === 'phone' ? (width >= 340 ? 2 : 1) : size === 'tablet' ? (width >= 840 ? 3 : 2) : width >= 1400 ? 4 : 3;

  const filterFields = (
    <>
      <Select label="Category" searchable value={filters.category ?? ALL} options={opt(facets.data?.categories)} onChange={(v) => setFilter({ category: v === ALL ? undefined : v, subcategory: undefined })} />
      <Select label="Sub category" searchable value={filters.subcategory ?? ALL} options={opt(subOptions)} onChange={(v) => setFilter({ subcategory: v === ALL ? undefined : v })} />
      <Select label="Composition" searchable value={filters.composition ?? ALL} options={opt(facets.data?.compositions)} onChange={(v) => setFilter({ composition: v === ALL ? undefined : v })} />
      <Select label="Manufacturer" searchable value={filters.manufacturer ?? ALL} options={opt(facets.data?.manufacturers)} onChange={(v) => setFilter({ manufacturer: v === ALL ? undefined : v })} />
    </>
  );

  const pages = pageQ.data?.pages ?? [];
  const first = pages[0];
  // The same product can move between pages if the catalogue changes while scrolling; show it once.
  const seenIds = new Set<string>();
  const items = pages.flatMap((pg) => pg.items).filter((it) => (seenIds.has(it.erpProductId) ? false : (seenIds.add(it.erpProductId), true)));
  const data = first && { ...first, items };
  const reloading = pageQ.isFetching && !pageQ.isFetchingNextPage;
  return (
    <Screen
      title="Products"
      onRefresh={() => pageQ.refetch()}
      refreshing={pageQ.isRefetching}
      busy={reloading && !pageQ.isLoading}
      scrollResetKey={`${query}|${sort}|${JSON.stringify(filters)}`}
      onEndReached={loadMore}
      stickyHeader={
        <>
          <SearchBar value={q} onChangeText={setQ} placeholder="Search name, brand, composition or SKU" />
          <Row>
            <Chip label={active ? `Filters (${active})` : 'Filters'} active={active > 0} onPress={() => setShowFilters(true)} />
            <View style={{ flex: 1, minWidth: 180 }}>
              <Select value={sort} options={SORTS} onChange={(v) => setSort(v as CatalogSort)} label={undefined} placeholder="Sort" />
            </View>
          </Row>
          {active > 0 && (
            <Row>
              {(['category', 'subcategory', 'composition', 'manufacturer'] as const).map((k) =>
                filters[k] ? <Chip key={k} active label={`${filters[k]}  ✕`} onPress={() => setFilter(k === 'category' ? { category: undefined, subcategory: undefined } : { [k]: undefined })} /> : null,
              )}
              <Button
                small
                variant="ghost"
                title="Clear all"
                onPress={() => setFilters({})}
              />
            </Row>
          )}
        </>
      }>
      {data?.mock && <Notice tone="warning">Demo mode: prices and stock are simulated.</Notice>}
      {data?.pricingPending && <Notice>Your pricing is being set up. You can browse products; ordering opens once your account is linked.</Notice>}
      {data?.pricingUnavailable && <Notice tone="warning">Prices are temporarily unavailable. Please try again shortly.</Notice>}

      {pageQ.isLoading ? (
        <LoadingState label="Loading products…" variant="cards" columns={cols} />
      ) : pageQ.isError ? (
        <ErrorState error={pageQ.error} onRetry={() => pageQ.refetch()} />
      ) : !data?.items.length ? (
        <EmptyState
          title="No products found"
          text="Try a different search or clear the filters."
          action={
            active || query ? (
              <Button
                title="Clear search and filters"
                variant="outline"
                onPress={() => {
                  setQ('');
                  setQuery('');
                  setFilters({});
                }}
              />
            ) : undefined
          }
        />
      ) : (
        <View style={{ gap: space.md, opacity: reloading && !pageQ.isRefetching ? 0.6 : 1 }}>
          <AppText size="sm" tone="muted">
            {data.total} product{data.total === 1 ? '' : 's'}
            {query ? ` for “${query}”` : ''}
          </AppText>
          <Grid columns={cols} gap={size === 'phone' ? space.sm : space.md}>
            {data.items.map((item) => (
              <ProductCard
                key={item.erpProductId}
                item={item}
                favourited={fav.has(item.erpProductId)}
                pricingPending={data.pricingPending}
                pricingUnavailable={data.pricingUnavailable}
              />
            ))}
          </Grid>
          <View style={{ alignItems: 'center', paddingVertical: space.md, gap: space.sm }}>
            {pageQ.isFetchingNextPage ? (
              <Row style={{ alignItems: 'center' }}>
                <ActivityIndicator color={colors.primary} />
                <AppText size="sm" tone="muted">
                  Loading more products…
                </AppText>
              </Row>
            ) : pageQ.isFetchNextPageError ? (
              <Button small variant="outline" title="Couldn’t load more. Try again" onPress={() => void fetchNext()} />
            ) : pageQ.hasNextPage ? (
              // Normally scrolling loads more; this button covers large screens where the list doesn't scroll yet.
              <Button small variant="ghost" title={`Show more (${items.length} of ${data.total})`} onPress={loadMore} />
            ) : data.total > PAGE_SIZE ? (
              <AppText size="sm" tone="muted">
                You’ve seen all {data.total} products
              </AppText>
            ) : null}
          </View>
        </View>
      )}

      <Sheet visible={showFilters} title="Filter products" onClose={() => setShowFilters(false)}>
        {filterFields}
        <Button title="Show results" onPress={() => setShowFilters(false)} />
      </Sheet>
    </Screen>
  );
}
