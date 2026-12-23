import { useEffect, useRef } from 'react';
import { Animated, Easing, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { nativeDriver } from '@/lib/motion';

/**
 * The phone tab bar hides while you scroll down and comes back when you scroll up or stop scrolling
 * (like YouTube). 0 = shown, 1 = hidden. One value for the whole app; the tab layout animates the bar from it.
 */
export const tabBarHidden = new Animated.Value(0);
let hidden = false;

function animate(to: 0 | 1) {
  if (hidden === (to === 1)) return;
  hidden = to === 1;
  Animated.timing(tabBarHidden, {
    toValue: to,
    duration: to ? 180 : 220,
    easing: to ? Easing.in(Easing.quad) : Easing.out(Easing.quad),
    useNativeDriver: nativeDriver,
  }).start();
}

export const showTabBar = () => animate(0);
export const hideTabBar = () => animate(1);

/** How long scrolling must pause before the bar comes back. */
const IDLE_MS = 450;
/** Ignore tiny movements and the bounce at the very top. */
const MIN_DELTA = 6;
const TOP_ZONE = 24;

/**
 * Scroll handlers for a scrolling list on a tab screen. Spread them onto the ScrollView / FlatList
 * (with scrollEventThrottle={16}). Pass enabled=false to leave the bar alone (tablets, inner pages).
 */
export function useHideTabBarOnScroll(enabled: boolean, onScrollY?: (y: number, e: NativeScrollEvent) => void) {
  const lastY = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      showTabBar();
    },
    [],
  );

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    onScrollY?.(y, e.nativeEvent);
    if (!enabled) return;
    const dy = y - lastY.current;
    if (Math.abs(dy) < MIN_DELTA) return;
    lastY.current = y;
    if (y <= TOP_ZONE || dy < 0) showTabBar();
    else hideTabBar();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(showTabBar, IDLE_MS);
  };

  return { onScroll, scrollEventThrottle: 16 };
}
