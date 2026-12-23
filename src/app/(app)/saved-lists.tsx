import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText, Button, Card, CheckBox, EmptyState, ErrorState, IconButton, LoadingState, QuantityInput, Row, Screen, Select, Sheet, TextField } from '@/components/ui';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { useCartChange } from '@/lib/queries';
import { toast } from '@/lib/toast';
import type { CatalogItem, SavedList, ValidatedRow } from '@/lib/types';
import { colors, space } from '@/theme';

function ListDetail({ list }: { list: SavedList }) {
  const qc = useQueryClient();
  const cart = useCartChange();
  const [selected, setSelected] = useState<string[]>([]);
  const [confirm, setConfirm] = useState(false);
  const q = useQuery({
    queryKey: ['commerce', 'list-values', list.id, list.saved_list_items],
    queryFn: () =>
      api<{ rows: ValidatedRow[]; items: CatalogItem[] }>(
        'order-rows/validate',
        list.saved_list_items.map((i) => ({ productId: i.erp_product_id, sku: i.sku, quantity: i.quantity })),
      ),
    staleTime: 0,
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ['commerce', 'lists'] });
  const edit = async (body: Record<string, unknown>, fail: string) => {
    try {
      await api('saved-lists/edit', body);
      refresh();
    } catch {
      toast(fail, 'danger');
    }
  };
  const commit = async (all: boolean) => {
    const rows = (q.data?.rows ?? []).filter((r) => all || selected.includes(r.productId ?? ''));
    if (rows.some((r) => r.errors.length)) return toast('Resolve the selected product errors before adding to cart.', 'danger');
    if (!rows.length) return;
    await cart.mutateAsync({ action: 'add', rows: rows.map((r) => ({ productId: r.productId, sku: r.sku, quantity: r.quantity })) });
    toast('List products added to cart');
  };

  return (
    <View style={{ gap: space.md, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space.md }}>
      <Row>
        <Button small title="Add all to cart" disabled={cart.isPending || !q.data?.rows.length} onPress={() => commit(true)} />
        <Button small variant="outline" title="Add selected" disabled={cart.isPending || !selected.length} onPress={() => commit(false)} />
        {list.owned && <Button small variant="ghost" title="Delete list" onPress={() => setConfirm(true)} />}
      </Row>
      {confirm && (
        <Row>
          <AppText size="sm">Delete this saved list?</AppText>
          <Button small variant="danger" title="Confirm delete" onPress={() => edit({ action: 'delete', id: list.id }, 'Could not delete list')} />
          <Button small variant="outline" title="Cancel" onPress={() => setConfirm(false)} />
        </Row>
      )}
      {q.isFetching && (
        <AppText size="xs" tone="muted">
          Checking current prices & availability…
        </AppText>
      )}
      {q.isError && (
        <AppText size="sm" tone="danger">
          Validation pending. Please reopen the list to retry.
        </AppText>
      )}
      {list.saved_list_items.length === 0 && (
        <AppText size="sm" tone="muted">
          No products in this list.
        </AppText>
      )}
      {list.saved_list_items.map((i) => {
        const row = q.data?.rows.find((r) => r.productId === i.erp_product_id);
        const p = row?.item;
        return (
          <View key={i.id} style={{ gap: space.sm, paddingBottom: space.sm, borderBottomWidth: 1, borderBottomColor: colors.border }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
              <CheckBox
                label={`Select ${i.sku}`}
                checked={selected.includes(i.erp_product_id)}
                onChange={(v) => setSelected((s) => (v ? [...s, i.erp_product_id] : s.filter((x) => x !== i.erp_product_id)))}
              />
              <View style={{ flex: 1, gap: 2 }}>
                <AppText size="sm" weight="medium">
                  {p?.name ?? i.sku}
                </AppText>
                <AppText size="xs" tone="muted">
                  {i.sku} · {p?.packSize ?? '—'} · {p?.availableQty ?? '—'} available · {p ? formatMoney(p.price, p.currency) : '—'}
                </AppText>
                {row?.errors.map((e) => (
                  <AppText key={e} size="xs" tone="danger">
                    {e}
                  </AppText>
                ))}
              </View>
              {list.owned && (
                <IconButton icon="trash-outline" label={`Remove ${i.sku} from list`} color={colors.textMuted} onPress={() => edit({ action: 'removeItem', id: list.id, productId: i.erp_product_id }, 'Could not remove product')} />
              )}
            </View>
            {list.owned ? (
              <QuantityInput
                label={`Default quantity ${i.sku}`}
                value={i.quantity}
                step={p?.orderMultiple ?? 1}
                onChange={(quantity) => quantity > 0 && edit({ action: 'item', id: list.id, productId: i.erp_product_id, sku: i.sku, quantity }, 'Could not save quantity')}
              />
            ) : (
              <AppText size="sm">Qty {i.quantity}</AppText>
            )}
          </View>
        );
      })}
    </View>
  );
}

export default function SavedLists() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['commerce', 'lists'], queryFn: () => api<SavedList[]>('saved-lists'), staleTime: 0 });
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<'PRIVATE' | 'SHARED'>('PRIVATE');
  const [active, setActive] = useState('');
  const [busy, setBusy] = useState(false);

  const create = async () => {
    setBusy(true);
    try {
      await api('saved-lists/edit', { action: 'create', name: name.trim(), description, visibility });
      qc.invalidateQueries({ queryKey: ['commerce', 'lists'] });
      setOpen(false);
      setName('');
      setDescription('');
    } catch {
      toast('Could not create list', 'danger');
    } finally {
      setBusy(false);
    }
  };
  const copy = async (l: SavedList) => {
    try {
      await api('saved-lists/edit', { action: 'copy', id: l.id, name: `${l.name.slice(0, 90)} — copy` });
      qc.invalidateQueries({ queryKey: ['commerce', 'lists'] });
      toast('List copied');
    } catch {
      toast('Could not copy list', 'danger');
    }
  };

  return (
    <Screen title="Saved lists" back onRefresh={() => q.refetch()} refreshing={q.isRefetching} headerRight={<Button small title="Create" onPress={() => setOpen(true)} />}>
      <AppText size="sm" tone="muted">
        Reusable procurement groups
      </AppText>
      {q.isLoading ? (
        <LoadingState label="Loading saved lists…" count={3} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data?.length ? (
        <EmptyState title="No saved lists yet" action={<Button title="Create list" onPress={() => setOpen(true)} />} />
      ) : (
        q.data.map((l) => (
          <Card key={l.id} style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: active === l.id }} style={{ flex: 1, gap: 2 }} onPress={() => setActive(active === l.id ? '' : l.id)}>
                <AppText weight="bold">{l.name}</AppText>
                <Row>
                  <Ionicons name={l.visibility === 'SHARED' ? 'people-outline' : 'lock-closed-outline'} size={12} color={colors.textMuted} />
                  <AppText size="xs" tone="muted">
                    {l.visibility === 'SHARED' ? 'Organization shared' : 'Private'} · {l.saved_list_items.length} products
                  </AppText>
                </Row>
              </Pressable>
              <IconButton icon="copy-outline" label={`Copy ${l.name}`} onPress={() => copy(l)} />
              <Ionicons name={active === l.id ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
            </View>
            {!!l.description && (
              <AppText size="sm" tone="muted">
                {l.description}
              </AppText>
            )}
            {active === l.id && <ListDetail list={l} />}
          </Card>
        ))
      )}
      <Sheet visible={open} title="Create saved list" onClose={() => setOpen(false)}>
        <TextField label="List name" maxLength={100} value={name} onChangeText={setName} />
        <TextField label="Description (optional)" maxLength={500} value={description} onChangeText={setDescription} multiline />
        <Select
          label="Visibility"
          value={visibility}
          options={[
            { value: 'PRIVATE', label: 'Private' },
            { value: 'SHARED', label: 'Organization shared' },
          ]}
          onChange={(v) => setVisibility(v as 'PRIVATE' | 'SHARED')}
        />
        <Button title="Create list" loading={busy} disabled={!name.trim()} onPress={create} />
      </Sheet>
    </Screen>
  );
}
