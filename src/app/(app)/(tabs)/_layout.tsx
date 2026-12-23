import Ionicons from '@expo/vector-icons/Ionicons';
import { usePathname, useRouter } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { useEffect, type ComponentProps, type ComponentRef, type Ref } from 'react';
import { Animated, Pressable, View, type PressableProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/logo';
import { AppText, TabBarSpaceContext } from '@/components/ui';
import { useLayout } from '@/hooks/use-layout';
import { isActivePath, SIDEBAR } from '@/lib/nav';
import { showTabBar, tabBarHidden } from '@/lib/tab-bar';
import { colors, radius, space } from '@/theme';

type Icon = ComponentProps<typeof Ionicons>['name'];
/** Phone bar: Home, then the Menu (everything in the website's sidebar), then the main pages. */
const TABS: { name: string; href: '/' | '/menu' | '/products' | '/orders' | '/account'; label: string; icon: Icon }[] = [
  { name: 'index', href: '/', label: 'Home', icon: 'home-outline' },
  { name: 'menu', href: '/menu', label: 'Menu', icon: 'menu-outline' },
  { name: 'products', href: '/products', label: 'Products', icon: 'grid-outline' },
  { name: 'orders', href: '/orders', label: 'Orders', icon: 'cube-outline' },
  { name: 'account', href: '/account', label: 'Account', icon: 'person-outline' },
];
const TAB_BY_PATH = new Map<string, string>(TABS.map((t) => [t.href, t.name]));

/** Floating phone tab bar: height of the pill and its gap above the screen's bottom edge. */
const BAR_HEIGHT = 60;
const BAR_GAP = 12;

/**
 * One navigation item. TabTrigger (asChild) supplies onPress and its own props, including a style that
 * would replace ours, so the look lives on an inner View and the incoming style is ignored.
 */
function NavItem({
  label,
  icon,
  active,
  layout,
  badge = 0,
  ref,
  style: _ignored,
  ...rest
}: Omit<PressableProps, 'ref'> & { label: string; icon: Icon; active: boolean; layout: 'bar' | 'side'; badge?: number; ref?: Ref<ComponentRef<typeof Pressable>> }) {
  const color = active ? colors.primary : colors.textMuted;
  return (
    <Pressable
      {...rest}
      ref={ref}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={badge ? `${label}, ${badge} items` : label}
      hitSlop={layout === 'bar' ? 6 : 0}
      style={layout === 'bar' ? { flex: 1, alignItems: 'center' } : { alignSelf: 'stretch' }}>
      <View
        style={
          layout === 'bar'
            ? {
                width: 52,
                height: 40,
                borderRadius: radius.full,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: active ? colors.accent : 'transparent',
              }
            : {
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                paddingHorizontal: space.md,
                minHeight: 44,
                borderRadius: radius.lg,
                backgroundColor: active ? colors.accent : 'transparent',
              }
        }>
        <View>
          <Ionicons name={icon} size={layout === 'bar' ? 22 : 20} color={color} />
          {badge > 0 && (
            <View
              style={{
                position: 'absolute',
                top: -6,
                right: -10,
                minWidth: 16,
                height: 16,
                paddingHorizontal: 3,
                borderRadius: 8,
                backgroundColor: colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <AppText style={{ color: colors.primaryText, fontSize: 10, fontWeight: '700' }} maxFontSizeMultiplier={1}>
                {badge > 99 ? '99+' : badge}
              </AppText>
            </View>
          )}
        </View>
        {/* The floating bar shows icons only (the label is still read by screen readers). */}
        {layout === 'side' && (
          <AppText weight={active ? 'medium' : 'normal'} style={{ color }} maxFontSizeMultiplier={1.3}>
            {label}
          </AppText>
        )}
      </View>
    </Pressable>
  );
}

export default function AppLayout() {
  const { isWide, size } = useLayout();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  // A new page always starts with the bar showing.
  useEffect(() => {
    showTabBar();
  }, [pathname]);
  const barSlide = tabBarHidden.interpolate({ inputRange: [0, 1], outputRange: [0, BAR_HEIGHT + BAR_GAP + insets.bottom + 24] });

  const barItems = TABS.map((t) => (
    <TabTrigger key={t.name} name={t.name} asChild>
      <NavItem label={t.label} icon={t.icon} active={isActivePath(pathname, t.href)} layout="bar" />
    </TabTrigger>
  ));
  // Tablet/desktop sidebar: the same items as the website's sidebar. Tab pages switch in place; the
  // others (invoices, returns, favourites, saved lists) open on top.
  const sideItems = SIDEBAR.map((item) => {
    const tab = TAB_BY_PATH.get(item.path);
    const active = isActivePath(pathname, item.path);
    return tab ? (
      <TabTrigger key={item.path} name={tab} asChild>
        <NavItem label={item.label} icon={item.icon} active={active} layout="side" />
      </TabTrigger>
    ) : (
      <NavItem key={item.path} label={item.label} icon={item.icon} active={active} layout="side" onPress={() => router.push(item.to)} />
    );
  });

  return (
    <Tabs style={{ flex: 1, minHeight: 0, flexDirection: isWide ? 'row' : 'column', backgroundColor: colors.surface }}>
      {isWide && (
        <View
          accessibilityRole="tablist"
          style={{
            width: size === 'desktop' ? 240 : 200,
            paddingTop: insets.top + space.lg,
            paddingBottom: insets.bottom + space.lg,
            paddingLeft: insets.left + space.md,
            paddingRight: space.md,
            gap: space.xs,
            backgroundColor: colors.background,
            borderRightWidth: 1,
            borderRightColor: colors.border,
          }}>
          <View style={{ paddingHorizontal: space.sm, paddingBottom: space.lg }}>
            <Logo height={36} />
          </View>
          {sideItems}
        </View>
      )}

      {/* On phones, screens add bottom padding so their last row is not hidden behind the floating bar. */}
      <TabBarSpaceContext.Provider value={isWide ? 0 : BAR_HEIGHT + BAR_GAP * 2 + insets.bottom}>
        {/* minHeight 0 keeps each tab screen to the window's height, so its own scrolling and pinned footer work. */}
        <View style={{ flex: 1, minHeight: 0, minWidth: 0 }}>
          <TabSlot style={{ flex: 1, minHeight: 0 }} />
        </View>
      </TabBarSpaceContext.Provider>

      {!isWide && (
        // Slides down out of view while the page scrolls down (see lib/tab-bar.ts).
        <Animated.View
          pointerEvents="box-none"
          style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + BAR_GAP, alignItems: 'center', transform: [{ translateY: barSlide }] }}>
          <View
            accessibilityRole="tablist"
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              height: BAR_HEIGHT,
              width: '86%',
              maxWidth: 380,
              paddingHorizontal: space.sm,
              borderRadius: radius.full,
              backgroundColor: colors.background,
              borderWidth: 1,
              borderColor: colors.border,
              boxShadow: '0 8px 24px rgba(20, 27, 36, 0.12)',
            }}>
            {barItems}
          </View>
        </Animated.View>
      )}

      {/* Registers the routes; the visible navigation above switches between them. */}
      <TabList style={{ display: 'none' }}>
        {TABS.map((t) => (
          <TabTrigger key={t.name} name={t.name} href={t.href} />
        ))}
      </TabList>
    </Tabs>
  );
}
