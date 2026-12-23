import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { AppText, BusyOverlay, Sheet } from '@/components/ui';
import { EXPORT_FORMATS, exportDocument, type ExportDoc, type ExportFormat } from '@/lib/export';
import { toast } from '@/lib/toast';
import { colors, radius, space } from '@/theme';

const wait = () => new Promise<void>((res) => setTimeout(res, Platform.OS === 'ios' ? 450 : 150));

const BUSY_LABEL: Record<ExportFormat, string> = {
  pdf: 'Making the PDF…',
  print: 'Preparing to print…',
  doc: 'Making the Word document…',
  xls: 'Making the Excel file…',
  csv: 'Making the CSV file…',
};

/**
 * "Download / export" picker: PDF, print, Word, Excel and CSV (the website's formats).
 * `getDoc` builds the document only when a format is chosen.
 */
export function ExportSheet({ visible, onClose, title, getDoc }: { visible: boolean; onClose: () => void; title: string; getDoc: () => ExportDoc | null }) {
  const [busy, setBusy] = useState<ExportFormat | null>(null);

  const run = async (format: ExportFormat) => {
    const doc = getDoc();
    if (!doc) return toast('Nothing to export yet.', 'danger');
    onClose();
    await wait(); // let the picker finish closing
    setBusy(format);
    try {
      const done = await exportDocument(doc, format, async () => {
        setBusy(null);
        await wait(); // let the loader finish closing before the share/print window opens
      });
      toast(done);
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      // Closing the share or print window is not an error.
      if (!/cancel|dismiss/i.test(msg)) toast(msg || 'Could not export. Please try again.', 'danger');
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <Sheet visible={visible} title={title} onClose={onClose}>
        <View style={{ gap: space.sm }}>
          {EXPORT_FORMATS.map((f) => (
            <Pressable
              key={f.format}
              accessibilityRole="button"
              accessibilityLabel={`${f.label}. ${f.hint}`}
              onPress={() => run(f.format)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                padding: space.md,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: pressed ? colors.secondary : colors.background,
              })}>
              <View style={{ width: 40, height: 40, borderRadius: radius.lg, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={f.icon} size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText weight="medium">{f.label}</AppText>
                <AppText size="xs" tone="muted">
                  {f.hint}
                </AppText>
              </View>
              <Ionicons name="download-outline" size={18} color={colors.textMuted} />
            </Pressable>
          ))}
        </View>
      </Sheet>
      <BusyOverlay visible={busy !== null} label={busy ? BUSY_LABEL[busy] : ''} />
    </>
  );
}
