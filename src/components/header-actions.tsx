import { usePathname, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';

import { IconButton } from '@/components/ui';
import { onBump, setFlyTarget, type FlyKind, type ViewRef } from '@/lib/fly';
import { useCart, useFavouriteIds } from '@/lib/queries';
import { nativeDriver } from '@/lib/motion';

/** One header button that tells the fly layer where it is and bounces when something lands. */
function Target({ kind, children }: { kind: FlyKind; children: React.ReactNode }) {
  const ref = useRef<ViewRef>(null);
  const [scale] = useState(() => new Animated.Value(1));
  const measure = () => ref.current?.measureInWindow((x: number, y: number, w: number, h: number) => w && setFlyTarget(kind, { x: x + w / 2, y: y + h / 2 }));
  useEffect(
    () =>
      onBump((k) => {
        if (k !== kind) return;
        Animated.sequence([
          Animated.spring(scale, { toValue: 1.3, useNativeDriver: nativeDriver, speed: 40, bounciness: 12 }),
          Animated.spring(scale, { toValue: 1, useNativeDriver: nativeDriver, speed: 20, bounciness: 10 }),
        ]).start();
      }),
    [kind, scale],
  );
  return (
    <Animated.View ref={ref} onLayout={measure} style={{ transform: [{ scale }] }}>
      {children}
    </Animated.View>
  );
}

/** Favourites and cart buttons with counts, shown at the right of every signed-in page header. */
export function HeaderActions() {
  const router = useRouter();
  const pathname = usePathname();
  const cartCount = useCart().data?.lines.length ?? 0;
  const favCount = useFavouriteIds().data?.length ?? 0;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Target kind="fav">
        <IconButton
          icon={pathname === '/favourites' ? 'heart' : 'heart-outline'}
          label="Favourites"
          size={24}
          badge={favCount}
          onPress={() => pathname !== '/favourites' && router.push('/favourites')}
        />
      </Target>
      <Target kind="cart">
        <IconButton
          icon={pathname === '/cart' ? 'bag-handle' : 'bag-handle-outline'}
          label="Cart"
          size={24}
          badge={cartCount}
          onPress={() => pathname !== '/cart' && router.push('/cart')}
        />
      </Target>
    </View>
  );
}
