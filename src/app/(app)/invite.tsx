import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { AppText, Button, Card, Field, Fields, Notice, Screen, TextField } from '@/components/ui';
import { api } from '@/lib/api';
import { roleLabel, statusLabel } from '@/lib/format';
import { toast } from '@/lib/toast';
import { maxFormWidth, space } from '@/theme';

type Invite = { email: string; expires_at: string; organization_name: string; role: string; status: string } | null;

/** Accepts a colleague's invitation: paste the link (or its code) and join their business account. */
export default function AcceptInvite() {
  const params = useLocalSearchParams<{ token?: string }>();
  const qc = useQueryClient();
  const [link, setLink] = useState(params.token ?? '');
  const [invite, setInvite] = useState<Invite | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const token = (link.trim().match(/invite\/([^/?#\s]+)/)?.[1] ?? link.trim()).slice(0, 200);

  const check = async () => {
    if (token.length < 8) return toast('Paste the full invitation link.', 'danger');
    setBusy(true);
    try {
      setInvite(await api<Invite>('invitations/get', { token }));
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not check the invitation.', 'danger');
    } finally {
      setBusy(false);
    }
  };
  const accept = async () => {
    setBusy(true);
    try {
      await api('invitations/accept', { token });
      toast('Welcome aboard!');
      await qc.invalidateQueries();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not accept the invitation.', 'danger');
      setBusy(false);
    }
  };
  const expired = invite && (invite.status !== 'PENDING' || new Date(invite.expires_at) < new Date());

  return (
    <Screen title="Join a business" back maxWidth={maxFormWidth + 120}>
      <Card style={{ gap: space.md }}>
        <AppText tone="muted">Paste the invitation link your colleague shared with you. Sign in with the same email the invitation was sent to.</AppText>
        <TextField label="Invitation link" value={link} onChangeText={(t) => { setLink(t); setInvite(undefined); }} autoCapitalize="none" autoCorrect={false} />
        <Button title="Check invitation" variant="outline" loading={busy && invite === undefined} onPress={check} />
      </Card>
      {invite === null && <Notice tone="danger">This invitation was not found. Ask your administrator for a new link.</Notice>}
      {invite && (
        <Card style={{ gap: space.md }}>
          <Fields>
            <Field label="Business" value={invite.organization_name} />
            <Field label="Role" value={roleLabel(invite.role)} />
            <Field label="For" value={invite.email} />
            <Field label="Status" value={expired ? 'Expired' : statusLabel(invite.status)} />
          </Fields>
          {expired ? (
            <Notice tone="warning">This invitation is no longer valid. Ask your administrator for a new one.</Notice>
          ) : (
            <Button title="Accept invitation" loading={busy} onPress={accept} />
          )}
        </Card>
      )}
    </Screen>
  );
}
