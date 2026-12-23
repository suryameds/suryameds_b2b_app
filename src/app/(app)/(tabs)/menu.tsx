import Ionicons from '@expo/vector-icons/Ionicons';
import { usePathname, useRouter } from 'expo-router';
import { View } from 'react-native';

import { AppText, Button, Grid, Screen, SectionTitle, Tile } from '@/components/ui';
import { useLayout } from '@/hooks/use-layout';
import { roleLabel, statusLabel } from '@/lib/format';
import { isActivePath, MORE, SIDEBAR } from '@/lib/nav';
import { useCart, useMe } from '@/lib/queries';
import { useSession } from '@/lib/session';
import { colors, radius, shadows, space } from '@/theme';

/** Everything the website's sidebar offers, as tiles, plus the remaining account shortcuts. */
export default function Menu() {
  const router = useRouter();
  const pathname = usePathname();
  const { isPhone, size } = useLayout();
  const { session, signOut } = useSession();
  const me = useMe();
  const cartCount = useCart().data?.lines.length ?? 0;
  const org = me.data?.org;
  const role = me.data?.membership?.role;
  const columns = isPhone ? 2 : size === 'desktop' ? 4 : 3;

  return (
    <Screen title="Menu">
      {/* Business banner */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.md,
          padding: space.lg,
          borderRadius: radius.xl,
          backgroundColor: colors.primary,
          boxShadow: shadows.raised,
        }}>
        <View style={{ width: 48, height: 48, borderRadius: radius.full, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="business" size={24} color={colors.primaryText} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <AppText size="lg" weight="bold" numberOfLines={1} style={{ color: colors.primaryText }}>
            {org?.business_name ?? 'Your business'}
          </AppText>
          <AppText size="xs" numberOfLines={1} style={{ color: colors.primaryText, opacity: 0.85 }}>
            {session?.user.email}
          </AppText>
          <View style={{ flexDirection: 'row', gap: space.xs, marginTop: space.xs, flexWrap: 'wrap' }}>
            {role ? <Pill text={roleLabel(role)} /> : null}
            {org?.status ? <Pill text={statusLabel(org.status)} /> : null}
          </View>
        </View>
      </View>

      <View style={{ gap: space.md }}>
        <SectionTitle>Navigate</SectionTitle>
        <Grid columns={columns} gap={space.md}>
          {SIDEBAR.map((item) => (
            <Tile
              key={item.path}
              icon={item.icon}
              tint={item.tint}
              title={item.label}
              subtitle={item.sub}
              active={isActivePath(pathname, item.path)}
              onPress={() => router.navigate(item.to)}
            />
          ))}
        </Grid>
      </View>

      <View style={{ gap: space.md }}>
        <SectionTitle>More</SectionTitle>
        <Grid columns={isPhone ? 1 : 2} gap={space.sm}>
          {MORE.map((item) => (
            <Tile
              key={item.path}
              layout="row"
              icon={item.icon}
              tint={item.tint}
              title={item.label}
              badge={item.path === '/cart' ? cartCount : undefined}
              onPress={() => router.push(item.to)}
            />
          ))}
        </Grid>
      </View>

      <Button title="Sign out" variant="outline" onPress={signOut} />
    </Screen>
  );
}

function Pill({ text }: { text: string }) {
  return (
    <View style={{ paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.full, backgroundColor: 'rgba(255,255,255,0.2)' }}>
      <AppText size="xs" weight="medium" style={{ color: colors.primaryText }}>
        {text}
      </AppText>
    </View>
  );
}
