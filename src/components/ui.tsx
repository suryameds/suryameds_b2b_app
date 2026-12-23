import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { createContext, useContext, useEffect, useRef, useState, type ComponentProps, type ComponentRef, type ReactNode, type Ref } from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  ActivityIndicator,
  Animated,
  Easing,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';

import { Logo } from '@/components/logo';
import { useLayout } from '@/hooks/use-layout';
import { statusLabel, statusTone, type BadgeTone } from '@/lib/format';
import { useHideTabBarOnScroll } from '@/lib/tab-bar';
import { colors, font, maxContentWidth, radius, shadows, space, tints, type Tint } from '@/theme';

/**
 * Buttons shown at the right of every page header (favourites and cart). The signed-in layout provides
 * them; sign-in pages provide nothing. A context keeps this file free of data imports.
 */
export const HeaderActionsContext = createContext<ReactNode>(null);

/**
 * iPhone keyboards have no "hide" key (number pads and multi-line boxes have no return key either), so
 * every text box shows this "Done" bar above the keyboard. Pass `inputAccessoryViewID={DONE_BAR_ID}`.
 * The prop is ignored on Android and web, which have their own ways to close the keyboard.
 */
export const DONE_BAR_ID = 'keyboard-done-bar';

/**
 * A round "hide keyboard" arrow that floats just above the iPhone keyboard whenever it is open, for every
 * text box (the number pad has no return key). Rendered once at the root and again inside pop-up sheets.
 */
export function KeyboardDoneBar() {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const show = Keyboard.addListener('keyboardWillShow', (e) => setHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardWillHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  if (!height) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: height + space.sm, alignItems: 'flex-end', paddingHorizontal: space.md }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Hide keyboard"
        hitSlop={8}
        onPress={() => Keyboard.dismiss()}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          height: 38,
          paddingHorizontal: space.md,
          borderRadius: radius.full,
          backgroundColor: pressed ? colors.secondary : colors.background,
          borderWidth: 1,
          borderColor: colors.border,
          boxShadow: shadows.raised,
        })}>
        <Ionicons name="chevron-down" size={20} color={colors.primary} />
        <AppText size="sm" weight="bold" tone="primary">
          Done
        </AppText>
      </Pressable>
    </View>
  );
}

/** Space to leave at the bottom of a screen for the floating phone tab bar (0 where there is none). */
export const TabBarSpaceContext = createContext(0);

type Tone = 'default' | 'muted' | 'primary' | 'danger' | 'success';
const toneColor: Record<Tone, string> = {
  default: colors.text,
  muted: colors.textMuted,
  primary: colors.primary,
  danger: colors.danger,
  success: colors.success,
};

/** Text that follows the theme and respects the user's font-size setting (capped so layouts hold). */
export function AppText({
  size = 'md',
  weight = 'normal',
  tone = 'default',
  style,
  ...rest
}: TextProps & { size?: keyof typeof font; weight?: 'normal' | 'medium' | 'bold'; tone?: Tone }) {
  return (
    <Text
      maxFontSizeMultiplier={1.6}
      style={[
        { fontSize: font[size], color: toneColor[tone], fontWeight: weight === 'bold' ? '700' : weight === 'medium' ? '600' : '400' },
        style,
      ]}
      {...rest}
    />
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  style,
  small,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'outline' | 'ghost' | 'danger';
  small?: boolean;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      onPress={off ? undefined : onPress}
      style={({ pressed }) => [
        styles.button,
        small && { minHeight: 38, paddingHorizontal: space.md },
        variant === 'primary' && { backgroundColor: colors.primary, boxShadow: small || off ? undefined : shadows.button },
        variant === 'danger' && { backgroundColor: colors.danger },
        variant === 'outline' && { borderWidth: 1, borderColor: colors.input, backgroundColor: colors.background },
        pressed && !off && { opacity: 0.85 },
        off && { opacity: 0.55 },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={variant === 'primary' || variant === 'danger' ? colors.primaryText : colors.primary} />
      ) : (
        <AppText weight="medium" size={small ? 'sm' : 'md'} style={{ color: variant === 'primary' || variant === 'danger' ? colors.primaryText : colors.primary, textAlign: 'center' }}>
          {title}
        </AppText>
      )}
    </Pressable>
  );
}

export type TextInputRef = ComponentRef<typeof TextInput>;

export function TextField({
  label,
  error,
  style,
  ref,
  icon,
  secureTextEntry,
  ...rest
}: Omit<TextInputProps, 'ref'> & { label: string; error?: string | null; ref?: Ref<TextInputRef>; icon?: IconName }) {
  const [hidden, setHidden] = useState(true);
  const plain = !icon && !secureTextEntry;
  const input = (
    <TextInput
      inputAccessoryViewID={DONE_BAR_ID}
      ref={ref}
      accessibilityLabel={label}
      placeholderTextColor={colors.textMuted}
      maxFontSizeMultiplier={1.6}
      secureTextEntry={secureTextEntry ? hidden : undefined}
      style={plain ? [styles.input, error ? { borderColor: colors.danger } : null, style] : [{ flex: 1, minHeight: 50, fontSize: font.md, color: colors.text }, style]}
      {...rest}
    />
  );
  return (
    <View style={{ gap: space.xs }}>
      <AppText size="sm" weight="medium" style={{ color: colors.textMuted }}>
        {label}
      </AppText>
      {plain ? (
        input
      ) : (
        <View style={[styles.input, { flexDirection: 'row', alignItems: 'center', gap: space.sm }, error ? { borderColor: colors.danger } : null]}>
          {icon ? <Ionicons name={icon} size={19} color={colors.textMuted} /> : null}
          {input}
          {secureTextEntry ? (
            <Pressable accessibilityRole="button" accessibilityLabel={hidden ? 'Show password' : 'Hide password'} hitSlop={8} onPress={() => setHidden((h) => !h)}>
              <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
      )}
      {error ? (
        <AppText size="xs" tone="danger">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'danger' | 'warning'; children: ReactNode }) {
  const bg = tone === 'danger' ? '#fdecec' : tone === 'warning' ? '#fdf3e2' : colors.accent;
  const fg = tone === 'danger' ? colors.danger : tone === 'warning' ? colors.warningText : colors.accentText;
  return (
    <View accessibilityRole="alert" style={[styles.notice, { backgroundColor: bg }]}>
      <AppText size="sm" style={{ color: fg }}>
        {children}
      </AppText>
    </View>
  );
}

/**
 * Page container: safe areas (notch, home bar), scrolling, pull-to-refresh, an optional header with a
 * back button, and a centred column that stops growing on wide screens so lines stay readable.
 */
export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  maxWidth = maxContentWidth,
  contentStyle,
  title,
  back,
  headerRight,
  onRefresh,
  refreshing = false,
  busy = false,
  footer,
  brand = false,
  stickyHeader,
  scrollToTop = true,
  scrollResetKey,
  onEndReached,
}: {
  children: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  maxWidth?: number;
  contentStyle?: StyleProp<ViewStyle>;
  /** Shows a header bar with this title. */
  title?: string;
  /** Adds a back button to the header (goes back, or home when there is nothing to go back to). */
  back?: boolean;
  headerRight?: ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  /** Shows a thin moving bar at the top while data is being updated in the background. */
  busy?: boolean;
  /** Pinned below the scrolling content (above the phone tab bar), e.g. a total and a checkout button. */
  footer?: ReactNode;
  /** Shows the Surya Meds logo in the header instead of a title (home page). */
  brand?: boolean;
  /** Stays fixed under the header while the page scrolls (e.g. search and filters). */
  stickyHeader?: ReactNode;
  /** Shows a round "back to top" button once the page is scrolled down. */
  scrollToTop?: boolean;
  /** When this value changes, the page scrolls back to the top (e.g. the page number of a list). */
  scrollResetKey?: unknown;
  /** Called when the page is scrolled near the bottom (e.g. to load the next page of a list). May fire more than once. */
  onEndReached?: () => void;
}) {
  const { isPhone } = useLayout();
  const tabBarSpace = useContext(TabBarSpaceContext);
  const insets = useSafeAreaInsets();
  const pad = isPhone ? space.lg : space.xl;
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [showTop, setShowTop] = useState(false);
  // On tab screens (phone), the floating tab bar hides while scrolling down.
  const scrollHandlers = useHideTabBarOnScroll(tabBarSpace > 0, (y, e) => {
    const want = y > 600;
    if (want !== showTop) setShowTop(want);
    // Start loading more about a screen before the end, so new items are ready when you get there.
    if (onEndReached && y + e.layoutMeasurement.height >= e.contentSize.height - Math.max(600, e.layoutMeasurement.height)) onEndReached();
  });
  const [resetKey, setResetKey] = useState(scrollResetKey);
  if (resetKey !== scrollResetKey) setResetKey(scrollResetKey);
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [resetKey]);
  const inner = (
    <View style={[{ width: '100%', maxWidth, alignSelf: 'center', padding: pad, paddingBottom: footer ? pad : pad + tabBarSpace, gap: space.lg }, contentStyle]}>
      {children}
    </View>
  );
  return (
    // With a header, the strip behind the clock/battery is white like the header, so the top reads as one clean bar.
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: title !== undefined || brand ? colors.background : colors.surface }}>
      {(title !== undefined || brand) && <Header title={title ?? 'Surya Meds'} back={back} right={headerRight} brand={brand} />}
      <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <BusyBar active={busy && !refreshing} />
      {stickyHeader ? (
        <View style={{ backgroundColor: colors.surface, paddingHorizontal: pad, paddingTop: space.md, paddingBottom: space.sm, borderBottomWidth: 1, borderBottomColor: colors.border, zIndex: 1 }}>
          <View style={{ width: '100%', maxWidth, alignSelf: 'center', gap: space.sm }}>{stickyHeader}</View>
        </View>
      ) : null}
      {scroll ? (
        <View style={{ flex: 1, minHeight: 0 }}>
          <ScrollView
            ref={scrollRef}
            {...scrollHandlers}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            contentContainerStyle={{ flexGrow: 1 }}
            refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} /> : undefined}>
            {inner}
          </ScrollView>
          {scrollToTop && showTop ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to top"
              hitSlop={6}
              onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
              style={({ pressed }) => ({
                position: 'absolute',
                right: pad,
                // Above the floating tab bar on tab screens; just above the pinned footer or the home indicator elsewhere.
                bottom: (footer ? 0 : tabBarSpace || insets.bottom) + space.md,
                width: 48,
                height: 48,
                borderRadius: radius.full,
                backgroundColor: colors.primary,
                opacity: pressed ? 0.85 : 1,
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 6px 16px rgba(11, 127, 116, 0.35)',
              })}>
              <Ionicons name="arrow-up" size={22} color={colors.primaryText} />
            </Pressable>
          ) : null}
        </View>
      ) : (
        inner
      )}
      {footer ? (
        <View
          style={{
            backgroundColor: colors.background,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingHorizontal: pad,
            paddingTop: space.md,
            paddingBottom: space.md + (tabBarSpace || (edges.includes('bottom') ? 0 : insets.bottom)),
          }}>
          <View style={{ width: '100%', maxWidth, alignSelf: 'center' }}>{footer}</View>
        </View>
      ) : null}
      </View>
    </SafeAreaView>
  );
}

/**
 * Page header: back button, title (or the logo), the page's own buttons, then the favourites and cart
 * buttons that stay in the same place on every signed-in page.
 */
export function Header({ title, back, right, brand }: { title: string; back?: boolean; right?: ReactNode; brand?: boolean }) {
  const router = useRouter();
  const actions = useContext(HeaderActionsContext);
  return (
    <View style={styles.header}>
      {back && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={6}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={({ pressed }) => ({ width: 40, height: 40, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: pressed ? colors.secondary : colors.background, alignItems: 'center', justifyContent: 'center', marginRight: space.xs })}>
          <Ionicons name="chevron-back" size={20} color={colors.heading} />
        </Pressable>
      )}
      <View style={{ flex: 1, minWidth: 0, justifyContent: 'center', paddingLeft: back ? 0 : space.xs }}>
        {brand ? (
          <Logo height={36} />
        ) : (
          <AppText size="lg" weight="bold" numberOfLines={1} accessibilityRole="header" style={{ color: colors.heading }}>
            {title}
          </AppText>
        )}
      </View>
      {right ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>{right}</View> : null}
      {actions}
    </View>
  );
}

type IconName = ComponentProps<typeof Ionicons>['name'];

export function IconButton({
  icon,
  label,
  onPress,
  color = colors.text,
  disabled,
  size = 22,
  badge,
}: {
  icon: IconName;
  label: string;
  onPress?: () => void;
  color?: string;
  disabled?: boolean;
  size?: number;
  badge?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge}` : label}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={6}
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [styles.iconButton, pressed && { backgroundColor: colors.secondary }, disabled && { opacity: 0.45 }]}>
      <Ionicons name={icon} size={size} color={color} />
      {!!badge && (
        <View style={styles.badgeDot}>
          <Text style={{ color: colors.primaryText, fontSize: 10, fontWeight: '700' }}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

const badgeColors: Record<BadgeTone, { bg: string; fg: string }> = {
  success: { bg: '#e3f4e8', fg: colors.success },
  warning: { bg: '#fdf3e2', fg: '#8a5a0c' },
  danger: { bg: '#fdecec', fg: colors.danger },
  info: { bg: '#e6f0f8', fg: colors.info },
  neutral: { bg: colors.secondary, fg: colors.textMuted },
};

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: BadgeTone }) {
  const c = badgeColors[tone];
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: c.bg, borderRadius: radius.full, paddingHorizontal: space.sm, paddingVertical: 2 }}>
      <Text maxFontSizeMultiplier={1.4} style={{ color: c.fg, fontSize: font.xs, fontWeight: '600' }}>
        {label}
      </Text>
    </View>
  );
}

export function StatusBadge({ status, label }: { status: string | null | undefined; label?: string }) {
  return <Badge label={label ?? statusLabel(status)} tone={statusTone(status)} />;
}

/** A label above a value, used for detail facts. */
export function Field({ label, value, mono, style }: { label: string; value: ReactNode; mono?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ gap: 2, minWidth: 130, flexGrow: 1, flexBasis: 140 }, style]}>
      <AppText size="xs" tone="muted" style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
        {label}
      </AppText>
      {typeof value === 'string' || typeof value === 'number' || value == null ? (
        <AppText size="sm" weight="medium" style={mono ? { fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }) } : undefined}>
          {value === '' || value == null ? '—' : value}
        </AppText>
      ) : (
        value
      )}
    </View>
  );
}

/** Wrapping row of Fields. */
export function Fields({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>{children}</View>;
}

export function SectionTitle({ children, action, subtitle }: { children: ReactNode; action?: ReactNode; subtitle?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: space.sm, marginTop: space.xs }}>
      <View style={{ flexShrink: 1, gap: 2 }}>
        <AppText size="xl" weight="bold" style={{ color: colors.heading, letterSpacing: -0.3 }} accessibilityRole="header">
          {children}
        </AppText>
        {subtitle ? (
          <AppText size="sm" tone="muted">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {action}
    </View>
  );
}

export function LinkText({ children, onPress, chevron }: { children: ReactNode; onPress: () => void; chevron?: boolean }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      <AppText size="sm" weight={chevron ? 'bold' : 'medium'} tone="primary">
        {children}
      </AppText>
      {chevron ? <Ionicons name="chevron-forward" size={15} color={colors.primary} /> : null}
    </Pressable>
  );
}

/* ---------- Loaders ---------- */

/** One shared pulse so every skeleton on screen breathes in step (and only one animation runs). */
const pulse = new Animated.Value(0.55);
let pulseStarted = false;
function startPulse() {
  if (pulseStarted) return;
  pulseStarted = true;
  AccessibilityInfo.isReduceMotionEnabled()
    .then((reduce) => {
      if (reduce) return;
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== 'web' }),
          Animated.timing(pulse, { toValue: 0.55, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== 'web' }),
        ]),
      ).start();
    })
    .catch(() => {});
}

/** A grey placeholder block shaped like the content that is on its way. */
export function Skeleton({ width = '100%', height = 14, round = radius.sm, style }: { width?: number | `${number}%`; height?: number; round?: number; style?: StyleProp<ViewStyle> }) {
  useEffect(startPulse, []);
  return <Animated.View style={[{ width, height, borderRadius: round, backgroundColor: colors.border, opacity: pulse }, style]} />;
}

export function LoadingState({
  label = 'Loading…',
  inline = false,
}: {
  label?: string;
  /** Older screens pass a layout hint; the loader is always a centred circle now. */
  variant?: 'list' | 'cards' | 'detail' | 'dashboard' | 'form' | 'spinner';
  count?: number;
  columns?: number;
  /** Smaller, for a loader inside a section of a page rather than the whole page. */
  inline?: boolean;
}) {
  const { height } = useWindowDimensions();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 10000);
    return () => clearTimeout(t);
  }, []);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      style={{ minHeight: inline ? 180 : Math.max(280, height * 0.6), alignItems: 'center', justifyContent: 'center', gap: space.md, paddingVertical: space.xl }}>
      <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', boxShadow: shadows.raised }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
      <AppText size="sm" weight="medium" tone="muted" style={{ textAlign: 'center' }}>
        {label}
      </AppText>
      {slow ? (
        <View style={{ maxWidth: 360 }}>
          <Notice tone="warning">This is taking longer than usual. Please check your internet connection; it will keep trying.</Notice>
        </View>
      ) : null}
    </View>
  );
}

/** A thin bar that slides across the top while data refreshes in the background. */
export function BusyBar({ active }: { active: boolean }) {
  const [x] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!active) return;
    x.setValue(0);
    const anim = Animated.loop(Animated.timing(x, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: false }));
    anim.start();
    return () => anim.stop();
  }, [active, x]);
  return (
    <View style={{ height: 3, overflow: 'hidden', backgroundColor: active ? colors.accent : 'transparent' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {active && (
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            width: '35%',
            backgroundColor: colors.primary,
            left: x.interpolate({ inputRange: [0, 1], outputRange: ['-35%', '100%'] }),
          }}
        />
      )}
    </View>
  );
}

/**
 * Blocks the screen with a clear message during actions that take a few seconds and must not be
 * repeated (placing an order, uploading a file, making a PDF).
 */
export function BusyOverlay({ visible, label }: { visible: boolean; label: string }) {
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={() => {}}>
      <View style={{ flex: 1, backgroundColor: 'rgba(20,27,36,0.35)', alignItems: 'center', justifyContent: 'center', padding: space.xl }}>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={label}
          accessibilityLiveRegion="polite"
          style={{ backgroundColor: colors.background, borderRadius: radius.xl, paddingVertical: space.xl, paddingHorizontal: space.xxl, alignItems: 'center', gap: space.md, minWidth: 220, maxWidth: 320 }}>
          <ActivityIndicator color={colors.primary} size="large" />
          <AppText weight="medium" style={{ textAlign: 'center' }}>
            {label}
          </AppText>
          <AppText size="xs" tone="muted" style={{ textAlign: 'center' }}>
            Please keep the app open.
          </AppText>
        </View>
      </View>
    </Modal>
  );
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: space.xxl }}>
      <Ionicons name="file-tray-outline" size={32} color={colors.textMuted} />
      <AppText weight="medium" style={{ textAlign: 'center' }}>
        {title}
      </AppText>
      {text ? (
        <AppText size="sm" tone="muted" style={{ textAlign: 'center' }}>
          {text}
        </AppText>
      ) : null}
      {action}
    </Card>
  );
}

export function ErrorState({ error, onRetry }: { error?: unknown; onRetry?: () => void }) {
  const msg = error instanceof Error ? error.message : 'Something went wrong. Please try again.';
  return (
    <Card style={{ alignItems: 'center', paddingVertical: space.xl }}>
      <Ionicons name="alert-circle-outline" size={32} color={colors.danger} />
      <AppText size="sm" style={{ textAlign: 'center' }}>
        {msg}
      </AppText>
      {onRetry && <Button title="Try again" variant="outline" onPress={onRetry} />}
    </Card>
  );
}

/** A small rounded choice, for filters. */
export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        active && { backgroundColor: colors.accent, borderColor: colors.primary },
        pressed && { opacity: 0.8 },
      ]}>
      <AppText size="sm" weight={active ? 'medium' : 'normal'} style={{ color: active ? colors.accentText : colors.textMuted }} numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

export type Option = { value: string; label: string };

/** A dropdown: shows the current choice and opens a searchable list. */
export function Select({
  label,
  value,
  options,
  onChange,
  placeholder = 'Choose…',
  error,
  searchable,
  disabled,
}: {
  label?: string;
  value: string | null | undefined;
  options: Option[];
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string | null;
  searchable?: boolean;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const current = options.find((o) => o.value === value);
  const shown = q ? options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())) : options;
  return (
    <View style={{ gap: space.xs }}>
      {label ? (
        <AppText size="sm" weight="medium">
          {label}
        </AppText>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label ?? 'Choose'}: ${current?.label ?? placeholder}`}
        onPress={disabled ? undefined : () => setOpen(true)}
        style={[styles.input, styles.selectBox, error ? { borderColor: colors.danger } : null, disabled && { opacity: 0.55 }]}>
        <AppText numberOfLines={1} tone={current ? 'default' : 'muted'} style={{ flex: 1 }}>
          {current?.label ?? placeholder}
        </AppText>
        <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
      </Pressable>
      {error ? (
        <AppText size="xs" tone="danger">
          {error}
        </AppText>
      ) : null}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Close">
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <AppText weight="bold" style={{ flex: 1 }}>
                {label ?? 'Choose'}
              </AppText>
              <IconButton icon="close" label="Close" onPress={() => setOpen(false)} />
            </View>
            {(searchable || options.length > 12) && (
              <TextInput
                inputAccessoryViewID={DONE_BAR_ID}
                value={q}
                onChangeText={setQ}
                placeholder="Search"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Search options"
                style={styles.input}
              />
            )}
            <FlatList
              data={shown}
              keyExtractor={(o) => o.value}
              keyboardShouldPersistTaps="handled"
              style={{ maxHeight: 420 }}
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: item.value === value }}
                  onPress={() => {
                    onChange(item.value);
                    setOpen(false);
                    setQ('');
                  }}
                  style={({ pressed }) => [styles.option, (pressed || item.value === value) && { backgroundColor: colors.accent }]}>
                  <AppText style={{ flex: 1 }}>{item.label}</AppText>
                  {item.value === value && <Ionicons name="checkmark" size={18} color={colors.primary} />}
                </Pressable>
              )}
              ListEmptyComponent={
                <AppText size="sm" tone="muted" style={{ padding: space.md }}>
                  No matches
                </AppText>
              }
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

/** A centred dialog for short forms and confirmations. */
export function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
          <Pressable style={[styles.sheet, { maxHeight: '90%' }]} onPress={() => undefined}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <AppText size="lg" weight="bold" style={{ flex: 1 }} accessibilityRole="header">
                {title}
              </AppText>
              <IconButton icon="close" label="Close" onPress={onClose} />
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: space.md, paddingBottom: space.md }}>
              {children}
            </ScrollView>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
      <KeyboardDoneBar />
    </Modal>
  );
}

/** Minus / number / plus, stepping by the product's order multiple. */
export function QuantityInput({ value, onChange, step = 1, label = 'Quantity', min = 1, stretch }: { value: number; onChange: (n: number) => void; step?: number; label?: string; min?: number; stretch?: boolean }) {
  return (
    <View style={[styles.qty, stretch && { alignSelf: 'stretch', justifyContent: 'space-between' }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Decrease ${label}`} onPress={() => onChange(Math.max(min, value - step))} style={styles.qtyBtn}>
        <Ionicons name="remove" size={18} color={colors.primaryText} />
      </Pressable>
      <TextInput
        inputAccessoryViewID={DONE_BAR_ID}
        accessibilityLabel={label}
        keyboardType="number-pad"
        value={Number.isFinite(value) ? String(value) : ''}
        onChangeText={(t) => onChange(Number(t.replace(/[^0-9]/g, '')) || 0)}
        maxFontSizeMultiplier={1.4}
        style={styles.qtyInput}
      />
      <Pressable accessibilityRole="button" accessibilityLabel={`Increase ${label}`} onPress={() => onChange(value + step)} style={styles.qtyBtn}>
        <Ionicons name="add" size={18} color={colors.primaryText} />
      </Pressable>
    </View>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 }}>
      <AppText style={{ flex: 1 }}>{label}</AppText>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={label} trackColor={{ true: colors.primary, false: colors.input }} thumbColor={colors.background} />
    </View>
  );
}

export function CheckBox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} accessibilityLabel={label} onPress={() => onChange(!checked)} hitSlop={8}>
      <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={24} color={checked ? colors.primary : colors.textMuted} />
    </Pressable>
  );
}

export function Pager({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md }}>
      <Button title="Previous" variant="outline" disabled={page <= 1} onPress={() => onChange(page - 1)} />
      <AppText size="sm" tone="muted">
        Page {page} of {totalPages}
      </AppText>
      <Button title="Next" variant="outline" disabled={page >= totalPages} onPress={() => onChange(page + 1)} />
    </View>
  );
}

export function SearchBar({ value, onChangeText, placeholder, onSubmit }: { value: string; onChangeText: (t: string) => void; placeholder: string; onSubmit?: () => void }) {
  return (
    <View style={[styles.input, { flexDirection: 'row', alignItems: 'center', gap: space.sm }]}>
      <Ionicons name="search" size={18} color={colors.textMuted} />
      <TextInput
        inputAccessoryViewID={DONE_BAR_ID}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        onSubmitEditing={onSubmit}
        autoCorrect={false}
        autoCapitalize="none"
        maxFontSizeMultiplier={1.6}
        style={{ flex: 1, fontSize: font.md, color: colors.text, minHeight: 46 }}
      />
      {!!value && <IconButton icon="close-circle" label="Clear search" size={18} color={colors.textMuted} onPress={() => onChangeText('')} />}
    </View>
  );
}

/** Splits children into equal columns that wrap; column count follows the screen width. */
export function Grid({ columns, children, gap = space.md }: { columns: number; children: ReactNode[]; gap?: number }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -gap / 2 }}>
      {children.map((c, i) => (
        <View key={i} style={{ width: `${100 / columns}%`, paddingHorizontal: gap / 2, paddingBottom: gap }}>
          {c}
        </View>
      ))}
    </View>
  );
}

/** A rounded square holding an icon in one of the theme's soft colours. */
export function IconChip({ icon, tint = 'teal', size = 40, solid }: { icon: IconName; tint?: Tint; size?: number; solid?: boolean }) {
  const t = tints[tint];
  return (
    <View style={{ width: size, height: size, borderRadius: radius.lg, backgroundColor: solid ? t.fg : t.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={Math.round(size * 0.5)} color={solid ? colors.primaryText : t.fg} />
    </View>
  );
}

/**
 * The one tile used for dashboards, menus and shortcuts, so they all look the same.
 * - stack: icon chip, optional big value, title, then a two-line subtitle (room for both lines is
 *   always kept, so every tile in a row has the same height).
 * - row: icon chip beside the title, for compact shortcut lists.
 * Tiles fill their grid cell, so a row of tiles always lines up.
 */
export function Tile({
  icon,
  tint = 'teal',
  title,
  subtitle,
  value,
  onPress,
  layout = 'stack',
  active,
  badge,
  chevron = true,
}: {
  icon: IconName;
  tint?: Tint;
  title: string;
  subtitle?: string;
  value?: string | number;
  onPress?: () => void;
  layout?: 'stack' | 'row' | 'compact';
  active?: boolean;
  badge?: number;
  /** Row tiles: show the trailing arrow (turn off in narrow grids so labels keep their room). */
  chevron?: boolean;
}) {
  const t = tints[tint];
  const row = layout === 'row';
  if (layout === 'compact') {
    return (
      <Pressable
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={title}
        onPress={onPress}
        style={({ pressed }) => ({
          flex: 1,
          alignItems: 'center',
          gap: space.sm,
          paddingVertical: space.md,
          paddingHorizontal: space.xs,
          minHeight: 96,
          borderRadius: radius.xl,
          borderWidth: 1,
          borderColor: active ? t.fg : colors.border,
          backgroundColor: active ? t.bg : colors.background,
          boxShadow: shadows.card,
          transform: [{ scale: pressed ? 0.97 : 1 }],
          opacity: pressed ? 0.9 : 1,
        })}>
        <IconChip icon={icon} tint={tint} size={42} />
        <AppText size="xs" weight="medium" numberOfLines={2} style={{ textAlign: 'center' }}>
          {title}
        </AppText>
      </Pressable>
    );
  }
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={value !== undefined ? `${title}: ${value}` : title}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        flexDirection: row ? 'row' : 'column',
        alignItems: row ? 'center' : 'flex-start',
        gap: row ? space.md : space.sm,
        padding: space.md,
        minHeight: row ? 64 : undefined,
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: active ? t.fg : colors.border,
        backgroundColor: active ? t.bg : colors.background,
        boxShadow: shadows.card,
        transform: [{ scale: pressed ? 0.98 : 1 }],
        opacity: pressed ? 0.9 : 1,
      })}>
      <View style={row ? undefined : { flexDirection: 'row', alignSelf: 'stretch', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <IconChip icon={icon} tint={tint} size={row ? 38 : 40} />
        {!row && onPress ? <Ionicons name="arrow-forward" size={16} color={colors.textMuted} style={{ marginTop: 4 }} /> : null}
      </View>
      <View style={{ flex: row ? 1 : undefined, alignSelf: 'stretch', justifyContent: row ? 'center' : undefined, gap: 2 }}>
        {value !== undefined && (
          <AppText size="xxl" weight="bold" style={{ color: t.fg, lineHeight: 34 }} numberOfLines={1}>
            {value}
          </AppText>
        )}
        <AppText weight={value !== undefined ? 'medium' : 'bold'} size={value !== undefined || row ? 'sm' : 'md'} numberOfLines={row ? 2 : value !== undefined ? 2 : 1} style={value !== undefined && !row ? { minHeight: 36 } : undefined}>
          {title}
        </AppText>
        {subtitle !== undefined && (
          <AppText size="xs" tone="muted" numberOfLines={2} style={row ? undefined : { minHeight: 34 }}>
            {subtitle}
          </AppText>
        )}
      </View>
      {row && !!badge && (
        <View style={{ minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 11, backgroundColor: t.fg, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: colors.primaryText, fontSize: 11, fontWeight: '700' }}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      )}
      {row && onPress && chevron ? <Ionicons name="chevron-forward" size={18} color={colors.textMuted} /> : null}
    </Pressable>
  );
}

/** A square shortcut (icon over a short label) for a row of page actions. Lay several out with ActionRow. */
export function ActionTile({ icon, label, onPress, loading, disabled, primary }: { icon: IconName; label: string; onPress: () => void; loading?: boolean; disabled?: boolean; primary?: boolean }) {
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      onPress={off ? undefined : onPress}
      style={({ pressed }) => ({
        flex: 1,
        minWidth: 72,
        alignItems: 'center',
        gap: space.xs,
        paddingVertical: space.md,
        paddingHorizontal: space.xs,
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: primary ? colors.primary : colors.border,
        backgroundColor: pressed ? colors.secondary : primary ? colors.accent : colors.background,
        opacity: disabled ? 0.5 : 1,
      })}>
      <View style={{ width: 36, height: 36, borderRadius: radius.full, backgroundColor: primary ? colors.primary : colors.accent, alignItems: 'center', justifyContent: 'center' }}>
        {loading ? <ActivityIndicator size="small" color={primary ? colors.primaryText : colors.primary} /> : <Ionicons name={icon} size={18} color={primary ? colors.primaryText : colors.primary} />}
      </View>
      <AppText size="xs" weight="medium" numberOfLines={2} style={{ textAlign: 'center' }}>
        {label}
      </AppText>
    </Pressable>
  );
}

/** Equal-width action tiles in one row (wraps on very narrow screens). */
export function ActionRow({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>{children}</View>;
}

/** A tappable list row with a chevron. */
export function ListRow({ title, subtitle, right, onPress, icon, tint = 'teal' }: { title: string; subtitle?: string; right?: ReactNode; onPress?: () => void; icon?: IconName; tint?: Tint }) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      style={({ pressed }) => [styles.listRow, pressed && onPress && { backgroundColor: colors.secondary }]}>
      {icon && <IconChip icon={icon} tint={tint} size={36} />}
      <View style={{ flex: 1, gap: 2 }}>
        <AppText weight="medium" numberOfLines={2}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText size="xs" tone="muted" numberOfLines={2}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right}
      {onPress && <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />}
    </Pressable>
  );
}

export const Divider = () => <View style={{ height: 1, backgroundColor: colors.border }} />;

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }, style]}>{children}</View>;
}

/** Label on the left, value on the right (totals). */
export function TotalRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
      <AppText size={strong ? 'lg' : 'sm'} weight={strong ? 'bold' : 'normal'} tone={strong ? 'default' : 'muted'}>
        {label}
      </AppText>
      <AppText size={strong ? 'lg' : 'sm'} weight={strong ? 'bold' : 'medium'}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50, // comfortable touch target
    paddingHorizontal: space.lg,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.lg,
    paddingHorizontal: space.md,
    fontSize: font.md,
    color: colors.text,
    backgroundColor: colors.background,
  },
  card: {
    backgroundColor: colors.background,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    gap: space.sm,
    boxShadow: shadows.card,
  },
  notice: { borderRadius: radius.lg, padding: space.md },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: 56,
    paddingHorizontal: space.md,
    backgroundColor: colors.background,
    // A soft fade instead of a hard line, like the retail app.
    boxShadow: '0 4px 12px rgba(15, 26, 42, 0.04)',
    zIndex: 1,
  },
  iconButton: { width: 40, height: 40, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  badgeDot: {
    position: 'absolute',
    top: 2,
    right: 0,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    borderRadius: 8,
    backgroundColor: colors.offer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    minHeight: 36,
    paddingHorizontal: space.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    justifyContent: 'center',
    maxWidth: 260,
  },
  selectBox: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  backdrop: { flex: 1, backgroundColor: 'rgba(20, 27, 36, 0.45)', justifyContent: 'center', alignItems: 'center', padding: space.lg },
  sheet: { width: '100%', maxWidth: 560, backgroundColor: colors.background, borderRadius: radius.xl, padding: space.lg, gap: space.md },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingHorizontal: space.md, borderRadius: radius.lg },
  qty: { flexDirection: 'row', alignItems: 'center', height: 42, borderRadius: radius.lg, backgroundColor: colors.primary, alignSelf: 'flex-start', overflow: 'hidden' },
  qtyBtn: { width: 40, height: 42, alignItems: 'center', justifyContent: 'center' },
  qtyInput: { width: 56, height: 34, textAlign: 'center', fontSize: font.md, fontWeight: '700', color: colors.text, backgroundColor: colors.background, borderRadius: radius.md },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.sm, paddingHorizontal: space.md },
});
