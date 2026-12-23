import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import { AppText, Badge, Button, BusyOverlay, Card, IconButton, Row, Select, TextField } from '@/components/ui';
import { api } from '@/lib/api';
import { openStoredFile, pickAndUpload } from '@/lib/files';
import { DOCUMENT_TYPES, docTypeLabel, formatDate, statusLabel, statusTone } from '@/lib/format';
import { toast } from '@/lib/toast';
import type { BusinessDocument, Licence } from '@/lib/types';
import { checkLicence, licenceStatus, type Errors } from '@/lib/validation';
import { colors, space } from '@/theme';

/** Drug licences: list, and for the admin during registration, add and remove. */
export function LicenceList({ licences, editable }: { licences: Licence[]; editable?: boolean }) {
  const qc = useQueryClient();
  const [v, setV] = useState({ licence_number: '', licence_type: '', issue_date: '', expiry_date: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: ['org'] });
  const add = async () => {
    const e = checkLicence(v);
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await api('org/licences/add', { ...v, licence_number: v.licence_number.trim(), licence_type: v.licence_type.trim() || undefined, issue_date: v.issue_date || undefined });
      setV({ licence_number: '', licence_type: '', issue_date: '', expiry_date: '' });
      toast('Licence added');
      refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not add licence', 'danger');
    } finally {
      setBusy(false);
    }
  };
  const remove = async (id: string) => {
    try {
      await api('org/licences/delete', { id });
      refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not remove licence', 'danger');
    }
  };
  return (
    <View style={{ gap: space.md }}>
      {licences.length === 0 && (
        <AppText size="sm" tone="muted">
          No licences added yet.
        </AppText>
      )}
      {licences.map((l) => {
        const st = licenceStatus(l.expiry_date);
        return (
          <View key={l.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: space.md }}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText weight="medium">{l.licence_number}</AppText>
              <AppText size="xs" tone="muted">
                {[l.licence_type, l.issue_date ? `Issued ${formatDate(l.issue_date)}` : null, `Expires ${formatDate(l.expiry_date)}`].filter(Boolean).join(' · ')}
              </AppText>
            </View>
            <Badge label={statusLabel(st)} tone={statusTone(st)} />
            {editable && <IconButton icon="trash-outline" label={`Remove licence ${l.licence_number}`} color={colors.textMuted} onPress={() => remove(l.id)} />}
          </View>
        );
      })}
      {editable && (
        <Card style={{ gap: space.md, backgroundColor: colors.surface }}>
          <AppText weight="medium">Add a licence</AppText>
          <TextField label="Licence number *" value={v.licence_number} onChangeText={(t) => setV({ ...v, licence_number: t })} error={errors.licence_number} maxLength={60} autoCapitalize="characters" />
          <TextField label="Licence type" placeholder="e.g. 20B / 21B" value={v.licence_type} onChangeText={(t) => setV({ ...v, licence_type: t })} maxLength={60} />
          <TextField label="Issue date (YYYY-MM-DD)" placeholder="2024-04-01" value={v.issue_date} onChangeText={(t) => setV({ ...v, issue_date: t })} error={errors.issue_date} maxLength={10} />
          <TextField label="Expiry date (YYYY-MM-DD) *" placeholder="2029-03-31" value={v.expiry_date} onChangeText={(t) => setV({ ...v, expiry_date: t })} error={errors.expiry_date} maxLength={10} />
          <Button title="Add licence" variant="outline" loading={busy} onPress={add} />
        </Card>
      )}
    </View>
  );
}

/** Business documents: view current files, and upload or replace them (admin). */
export function DocumentList({ documents, editable }: { documents: BusinessDocument[]; editable?: boolean }) {
  const qc = useQueryClient();
  const [type, setType] = useState<string>('GST_CERTIFICATE');
  const [busy, setBusy] = useState(false);
  const current = documents.filter((d) => d.is_current);
  const upload = async () => {
    try {
      const f = await pickAndUpload('document', () => setBusy(true));
      if (!f) return;
      const r = await api<{ replaced: boolean }>('org/documents/add', { path: f.path, documentType: type, originalFilename: f.name, mimeType: f.mimeType, sizeBytes: f.size });
      toast(r.replaced ? 'Document replaced' : 'Document uploaded');
      qc.invalidateQueries({ queryKey: ['org'] });
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not upload document', 'danger');
    } finally {
      setBusy(false);
    }
  };
  const open = async (path: string) => {
    try {
      await openStoredFile(path);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not open file', 'danger');
    }
  };
  return (
    <View style={{ gap: space.md }}>
      {editable && (
        <Card style={{ gap: space.md, backgroundColor: colors.surface }}>
          <Select label="Document type" value={type} options={DOCUMENT_TYPES} onChange={setType} />
          <Button title="Choose file and upload" variant="outline" loading={busy} onPress={upload} />
          <BusyOverlay visible={busy} label="Uploading your document…" />
          <AppText size="xs" tone="muted">
            PDF, JPG or PNG, up to 10 MB.
          </AppText>
        </Card>
      )}
      {current.length === 0 ? (
        <AppText size="sm" tone="muted">
          No documents uploaded yet.
        </AppText>
      ) : (
        current.map((d) => (
          <View key={d.id} style={{ gap: space.xs, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: space.md }}>
            <Row>
              <AppText weight="medium" style={{ flex: 1 }}>
                {docTypeLabel(d.document_type)}
              </AppText>
              <Badge label={statusLabel(d.status)} tone={statusTone(d.status)} />
            </Row>
            <AppText size="xs" tone="muted" numberOfLines={1}>
              {d.original_filename} · {formatDate(d.uploaded_at)}
            </AppText>
            {!!d.reviewer_comment && (
              <AppText size="xs" tone="danger">
                Reviewer: {d.reviewer_comment}
              </AppText>
            )}
            <Button small variant="ghost" title="View file" onPress={() => open(d.file_path)} />
          </View>
        ))
      )}
    </View>
  );
}
