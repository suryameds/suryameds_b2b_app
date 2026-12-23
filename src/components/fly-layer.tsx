import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';

import { bump, onFlight, type Flight } from '@/lib/fly';
import { colors, shadows } from '@/theme';
import { nativeDriver } from '@/lib/motion';

const SIZE = 34;

function Flyer({ flight, onDone }: { flight: Flight; onDone: (id: number) => void }) {
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!alive) return;
      Animated.timing(t, { toValue: 1, duration: reduce ? 1 : 620, easing: Easing.inOut(Easing.cubic), useNativeDriver: nativeDriver }).start(() => {
        bump(flight.kind);
        onDone(flight.id);
      });
    });
    return () => {
      alive = false;
    };
  }, [t, flight, onDone]);
  const { from, to } = flight;
  const peak = Math.min(from.y, to.y) - 90;
  const translateX = t.interpolate({ inputRange: [0, 1], outputRange: [from.x - SIZE / 2, to.x - SIZE / 2] });
  const translateY = t.interpolate({ inputRange: [0, 0.45, 1], outputRange: [from.y - SIZE / 2, peak, to.y - SIZE / 2] });
  const scale = t.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.6, 1.15, 0.45] });
  const opacity = t.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] });
  const fav = flight.kind === 'fav';
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: SIZE,
        height: SIZE,
        borderRadius: SIZE / 2,
        backgroundColor: fav ? colors.danger : colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: shadows.raised,
        opacity,
        transform: [{ translateX }, { translateY }, { scale }],
      }}>
      <Ionicons name={fav ? 'heart' : 'bag-add'} size={17} color={colors.primaryText} />
    </Animated.View>
  );
}

/** Draws "fly to cart / favourites" flights above everything. Render once at the root. */
export function FlyLayer() {
  const [flights, setFlights] = useState<Flight[]>([]);
  const [done] = useState(() => (id: number) => setFlights((fs) => fs.filter((f) => f.id !== id)));
  useEffect(() => onFlight((f) => setFlights((fs) => [...fs.slice(-4), f])), []);
  if (!flights.length) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {flights.map((f) => (
        <Flyer key={f.id} flight={f} onDone={done} />
      ))}
    </View>
  );
}
