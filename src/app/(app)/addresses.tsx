import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import { AddressForm } from '@/components/address-form';
import { AppText, Badge, Button, Card, EmptyState, ErrorState, LoadingState, Row, Screen, SectionTitle, Sheet } from '@/components/ui';
import { api } from '@/lib/api';
import { addressLine } from '@/lib/format';
import { useOrg } from '@/lib/queries';
import { toast } from '@/lib/toast';
import type { Address } from '@/lib/types';
import { space } from '@/theme';

export default function Addresses() {
  const qc = useQueryClient();
  const q = useOrg();
  const [editing, setEditing] = useState<Address | 'new' | null>(null);
  const [busy, setBusy] = useState(false);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['org'] });
    qc.invalidateQueries({ queryKey: ['commerce', 'checkout'] });
  };
  const act = async (path: string, body: Record<string, unknown>, msg: string) => {
    try {
      await api(path, body);
      toast(msg);
      refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Something went wrong.', 'danger');
    }
  };

  if (q.isLoading)
    return (
      <Screen title="Addresses" back>
        <LoadingState label="Loading addresses…" count={2} />
      </Screen>
    );
  if (q.isError || !q.data)
    return (
      <Screen title="Addresses" back>
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </Screen>
    );

  const canEdit = q.data.role === 'BUSINESS_ADMIN';
  const groups = (['REGISTERED', 'BILLING', 'SHIPPING'] as const).map((t) => ({ t, items: q.data.addresses.filter((a) => a.address_type === t) }));

  return (
    <Screen title="Addresses" back onRefresh={() => q.refetch()} refreshing={q.isRefetching} headerRight={canEdit ? <Button small title="Add" onPress={() => setEditing('new')} /> : undefined}>
      {groups.map(({ t, items }) => (
        <View key={t} style={{ gap: space.sm }}>
          <SectionTitle>{`${t.toLowerCase()} addresses`}</SectionTitle>
          {items.length === 0 ? (
            <EmptyState title={`No ${t.toLowerCase()} addresses`} />
          ) : (
            items.map((a) => (
              <Card key={a.id} style={{ gap: space.sm, opacity: a.is_active ? 1 : 0.6 }}>
                <Row>
                  <AppText weight="medium">{a.label || a.city}</AppText>
                  {a.is_default && <Badge label="Default" tone="info" />}
                  {!a.is_active && <Badge label="Inactive" />}
                </Row>
                <AppText size="sm" tone="muted">
                  {addressLine(a)}, {a.country}
                </AppText>
                {!!a.contact_person && (
                  <AppText size="xs" tone="muted">
                    {a.contact_person} · {a.contact_phone}
                  </AppText>
                )}
                {canEdit && (
                  <Row>
                    <Button small variant="outline" title="Edit" onPress={() => setEditing(a)} />
                    {a.address_type !== 'REGISTERED' && a.is_active && !a.is_default && (
                      <Button small variant="outline" title="Set default" onPress={() => act('org/addresses/default', { id: a.id }, 'Default updated')} />
                    )}
                    {a.address_type !== 'REGISTERED' && (
                      <Button
                        small
                        variant="ghost"
                        title={a.is_active ? 'Deactivate' : 'Activate'}
                        onPress={() => act('org/addresses/active', { id: a.id, active: !a.is_active }, a.is_active ? 'Address deactivated' : 'Address activated')}
                      />
                    )}
                  </Row>
                )}
              </Card>
            ))
          )}
        </View>
      ))}
      <Sheet visible={!!editing} title={editing === 'new' ? 'Add address' : 'Edit address'} onClose={() => setEditing(null)}>
        {editing && (
          <AddressForm
            busy={busy}
            lockType={editing !== 'new'}
            initial={editing === 'new' ? { address_type: 'SHIPPING' } : editing}
            onSubmit={async (v) => {
              setBusy(true);
              try {
                await api('org/addresses/save', editing === 'new' ? v : { ...v, id: editing.id });
                toast('Address saved');
                setEditing(null);
                refresh();
              } catch (e) {
                toast(e instanceof Error ? e.message : 'Could not save address', 'danger');
              } finally {
                setBusy(false);
              }
            }}
          />
        )}
      </Sheet>
    </Screen>
  );
}
