import Ionicons from '@expo/vector-icons/Ionicons';
import { Linking, Pressable, View } from 'react-native';

import { AppText, Card, IconChip } from '@/components/ui';
import { SUPPORT } from '@/lib/support';
import { toast } from '@/lib/toast';
import { colors, radius, space } from '@/theme';

function open(url: string) {
  Linking.openURL(url).catch(() => toast('Could not open this on your device', 'danger'));
}

function ContactRow({ icon, label, value, url }: { icon: 'call-outline' | 'mail-outline'; label: string; value: string; url: string }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${label}: ${value}`}
      onPress={() => open(url)}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: pressed ? colors.accent : colors.background })}>
      <IconChip icon={icon} tint="teal" size={40} />
      <View style={{ flex: 1 }}>
        <AppText size="xs" tone="muted">
          {label}
        </AppText>
        <AppText weight="bold" style={{ color: colors.heading }}>
          {value}
        </AppText>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

/** "Need help?" card with tap-to-call and tap-to-email. */
export function SupportCard({ title = 'Need help with anything?', text = 'Our team is happy to help with your order, delivery or account.' }: { title?: string; text?: string }) {
  return (
    <Card style={{ gap: space.md }}>
      <View style={{ gap: 2 }}>
        <AppText size="lg" weight="bold" style={{ color: colors.heading }}>
          {title}
        </AppText>
        <AppText size="sm" tone="muted">
          {text}
        </AppText>
      </View>
      <ContactRow icon="call-outline" label={`Call us · ${SUPPORT.hours}`} value={SUPPORT.phone} url={SUPPORT.phoneDial} />
      <ContactRow icon="mail-outline" label="Email us" value={SUPPORT.email} url={SUPPORT.emailLink} />
    </Card>
  );
}
