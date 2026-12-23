import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';

import { ProductCard } from '@/components/product';
import { Button, EmptyState, ErrorState, Grid, LoadingState, Screen } from '@/components/ui';
import { useLayout } from '@/hooks/use-layout';
import { api } from '@/lib/api';
import type { ItemList } from '@/lib/types';

export default function Favourites() {
  const router = useRouter();
  const { size } = useLayout();
  const q = useQuery({ queryKey: ['catalog', 'favourites'], queryFn: () => api<ItemList>('favourites') });
  const cols = size === 'phone' ? 1 : size === 'tablet' ? 2 : 3;
  return (
    <Screen title="Favourites" back onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      {q.isLoading ? (
        <LoadingState label="Loading favourites…" variant="cards" columns={cols} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data?.items.length ? (
        <EmptyState title="No favourites yet" text="Tap the heart on any product to save it here." action={<Button title="Browse products" onPress={() => router.push('/products')} />} />
      ) : (
        <Grid columns={cols}>
          {q.data.items.map((item) => (
            <ProductCard key={item.erpProductId} item={item} favourited pricingPending={q.data.pricingPending} />
          ))}
        </Grid>
      )}
    </Screen>
  );
}
