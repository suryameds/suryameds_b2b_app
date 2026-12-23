/**
 * "Fly to cart / favourites": a small icon travels from the button that was tapped to the cart or
 * heart in the header, which then gives a little bounce. Header buttons register where they are;
 * the FlyLayer (rendered once at the root) draws the flights.
 */
import type { ComponentRef } from 'react';
import type { View } from 'react-native';

export type ViewRef = ComponentRef<typeof View>;

export type FlyKind = 'cart' | 'fav';
export type Point = { x: number; y: number };
export type Flight = { id: number; kind: FlyKind; from: Point; to: Point };

const targets: Partial<Record<FlyKind, Point>> = {};
const flightListeners = new Set<(f: Flight) => void>();
const bumpListeners = new Set<(k: FlyKind) => void>();
let nextId = 1;

export function setFlyTarget(kind: FlyKind, p: Point) {
  targets[kind] = p;
}

/** Start a flight from the centre of `node` (a View) to the header target. */
export function flyFrom(node: ViewRef | null, kind: FlyKind) {
  const to = targets[kind];
  if (!node || !to) return bump(kind);
  node.measureInWindow((x: number, y: number, w: number, h: number) => {
    if (!w && !h) return bump(kind);
    const f: Flight = { id: nextId++, kind, from: { x: x + w / 2, y: y + h / 2 }, to };
    if (!flightListeners.size) return bump(kind);
    flightListeners.forEach((l) => l(f));
  });
}

export function bump(kind: FlyKind) {
  bumpListeners.forEach((l) => l(kind));
}

export function onFlight(l: (f: Flight) => void) {
  flightListeners.add(l);
  return () => {
    flightListeners.delete(l);
  };
}

export function onBump(l: (k: FlyKind) => void) {
  bumpListeners.add(l);
  return () => {
    bumpListeners.delete(l);
  };
}
