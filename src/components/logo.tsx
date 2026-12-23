import { Image } from 'expo-image';

const wide = require('@/assets/brand/logo-wide.png');
const square = require('@/assets/brand/logo-square.png');

/** Surya Meds logo. The wide logo is about 3:1. */
export function Logo({ variant = 'wide', height = 40 }: { variant?: 'wide' | 'square'; height?: number }) {
  return (
    <Image
      source={variant === 'wide' ? wide : square}
      accessibilityLabel="Surya Meds"
      contentFit="contain"
      style={{ height, width: variant === 'wide' ? height * 3 : height }}
    />
  );
}
