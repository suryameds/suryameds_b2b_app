import { useWindowDimensions } from 'react-native';

import { breakpoints } from '@/theme';

export type LayoutSize = 'phone' | 'tablet' | 'desktop';

/**
 * Current layout size from the window width. Re-renders on rotation, split-screen and window resize,
 * so screens adapt live rather than only at launch.
 */
export function useLayout() {
  const { width, height } = useWindowDimensions();
  const size: LayoutSize = width >= breakpoints.desktop ? 'desktop' : width >= breakpoints.tablet ? 'tablet' : 'phone';
  return {
    width,
    height,
    size,
    isPhone: size === 'phone',
    isWide: size !== 'phone',
    isLandscape: width > height,
    /** Product grid columns for this width. */
    gridColumns: size === 'desktop' ? (width >= 1400 ? 6 : 5) : size === 'tablet' ? (width >= 840 ? 4 : 3) : 2,
  };
}
