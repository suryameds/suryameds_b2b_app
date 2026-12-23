import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Share, View } from 'react-native';

import { AppText, Button, Card, Divider, EmptyState, ErrorState, LoadingState, Row, Screen, SectionTitle, Select, StatusBadge, TextField } from '@/components/ui';
import { api } from '@/lib/api';
import { useMe } from '@/lib/queries';
import { config } from '@/lib/config';
import { formatDate, PORTAL_ROLES, roleLabel } from '@/lib/format';
import { toast } from '@/lib/toast';
import type { Team as TeamData } from '@/lib/types';
import { isEmail, type Errors } from '@/lib/validation';
import { space } from '@/theme';

const inviteLink = (token: string) => `${config.portalUrl}/invite/${token}`;

export default function Team() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['team'], queryFn: () => api<TeamData>('team') });
  const meQ = useMe();
  const [v, setV] = useState({ full_name: '', email: '', role: 'BUYER' });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: ['team'] });

  const call = async (path: string, body: Record<string, unknown>, ok: string) => {
    try {
      await api(path, body);
      toast(ok);
      refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Something went wrong.', 'danger');
    }
  };
  const shareLink = async (token: string, name?: string) => {
    const link = inviteLink(token);
    await Clipboard.setStringAsync(link);
    toast('Invitation link copied');
    Share.share({ message: `${name ? `Hi ${name}, ` : ''}you're invited to our Surya Meds business account: ${link}` }).catch(() => undefined);
  };
  const invite = async () => {
    const e: Errors = {};
    if (v.full_name.trim().length < 2) e.full_name = 'Enter a name';
    if (!isEmail(v.email)) e.email = 'Enter a valid email';
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const r = await api<{ token: string }>('team/invite', { full_name: v.full_name.trim(), email: v.email.trim(), role: v.role });
      toast('Invitation created — share the link with your colleague');
      if (r.token) await shareLink(r.token, v.full_name.trim());
      setV({ full_name: '', email: '', role: 'BUYER' });
      refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not create invitation', 'danger');
    } finally {
      setBusy(false);
    }
  };

  if (q.isLoading)
    return (
      <Screen title="Team" back>
        <LoadingState label="Loading team…" count={3} />
      </Screen>
    );
  if (q.isError || !q.data)
    return (
      <Screen title="Team" back>
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </Screen>
    );
  const { me, isAdmin, members, invitations } = q.data;

  return (
    <Screen title="Team" back onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      <Card style={{ padding: 0, gap: 0 }}>
        <View style={{ padding: space.md }}>
          <SectionTitle>Team members</SectionTitle>
        </View>
        {members.map((m) => {
          const self = m.user_id === me;
          return (
            <View key={m.id}>
              <Divider />
              <View style={{ padding: space.md, gap: space.sm }}>
                <Row>
                  <View style={{ flex: 1, minWidth: 160 }}>
                    <AppText weight="medium">
                      {m.profile?.full_name || m.profile?.email || (self ? meQ.data?.profile?.full_name || meQ.data?.email : null) || 'Team member'}
                      {self ? <AppText tone="muted"> (you)</AppText> : null}
                    </AppText>
                    <AppText size="xs" tone="muted">
                      {[m.profile?.full_name ? m.profile.email : null, m.joined_at ? `Joined ${formatDate(m.joined_at)}` : null].filter(Boolean).join(' · ')}
                    </AppText>
                  </View>
                  <StatusBadge status={m.status} />
                </Row>
                {isAdmin && !self ? (
                  <Row>
                    <View style={{ flex: 1, minWidth: 180 }}>
                      <Select value={m.role} options={PORTAL_ROLES} onChange={(r) => call('team/member', { id: m.id, role: r }, 'Updated')} />
                    </View>
                    <Button
                      small
                      variant="ghost"
                      title={m.status === 'ACTIVE' ? 'Disable' : 'Enable'}
                      onPress={() => call('team/member', { id: m.id, status: m.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' }, 'Updated')}
                    />
                  </Row>
                ) : (
                  <AppText size="sm">{roleLabel(m.role)}</AppText>
                )}
              </View>
            </View>
          );
        })}
      </Card>

      {isAdmin && (
        <>
          <Card style={{ gap: space.md }}>
            <SectionTitle>Invite a user</SectionTitle>
            <TextField label="Name" value={v.full_name} onChangeText={(t) => setV({ ...v, full_name: t })} error={errors.full_name} maxLength={100} />
            <TextField label="Email" value={v.email} onChangeText={(t) => setV({ ...v, email: t })} error={errors.email} keyboardType="email-address" autoCapitalize="none" maxLength={255} />
            <Select label="Role" value={v.role} options={PORTAL_ROLES} onChange={(r) => setV({ ...v, role: r })} />
            <Button title="Create invitation" loading={busy} onPress={invite} />
            <AppText size="xs" tone="muted">
              Invitations are valid for 7 days. Share the link with your colleague — they set their own password.
            </AppText>
          </Card>
          <Card style={{ padding: 0, gap: 0 }}>
            <View style={{ padding: space.md }}>
              <SectionTitle>Invitations</SectionTitle>
            </View>
            {!invitations.length ? (
              <View style={{ padding: space.md }}>
                <EmptyState title="No invitations yet" />
              </View>
            ) : (
              invitations.map((i) => {
                const st = i.status === 'PENDING' && new Date(i.expires_at) < new Date() ? 'EXPIRED' : i.status;
                return (
                  <View key={i.id}>
                    <Divider />
                    <View style={{ padding: space.md, gap: space.sm }}>
                      <Row>
                        <View style={{ flex: 1, minWidth: 160 }}>
                          <AppText weight="medium">{i.full_name}</AppText>
                          <AppText size="xs" tone="muted">
                            {i.email} · {roleLabel(i.role)} · expires {formatDate(i.expires_at)}
                          </AppText>
                        </View>
                        <StatusBadge status={st} />
                      </Row>
                      {st === 'PENDING' && (
                        <Row>
                          <Button small variant="outline" title="Copy / share link" onPress={() => shareLink(i.token, i.full_name)} />
                          <Button small variant="ghost" title="Cancel" onPress={() => call('team/invite/cancel', { id: i.id }, 'Invitation cancelled')} />
                        </Row>
                      )}
                    </View>
                  </View>
                );
              })
            )}
          </Card>
        </>
      )}
    </Screen>
  );
}
