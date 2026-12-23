import type Ionicons from '@expo/vector-icons/Ionicons';
import type { Href } from 'expo-router';
import type { ComponentProps } from 'react';

import type { Tint } from '@/theme';

export type NavIcon = ComponentProps<typeof Ionicons>['name'];
export type NavItem = { label: string; to: Href; path: string; icon: NavIcon; sub?: string; tint: Tint };

/** The website's sidebar, in the same order (Home, Products, My Orders, Invoices, Returns, Favourites, Saved Lists, Account). */
export const SIDEBAR: NavItem[] = [
  { label: 'Home', to: '/', path: '/', icon: 'home-outline', sub: 'Dashboard and quick actions', tint: 'teal' },
  { label: 'Products', to: '/products', path: '/products', icon: 'grid-outline', sub: 'Browse and order medicines', tint: 'blue' },
  { label: 'My Orders', to: '/orders', path: '/orders', icon: 'cube-outline', sub: 'Track, reorder and download', tint: 'green' },
  { label: 'Invoices', to: '/invoices', path: '/invoices', icon: 'receipt-outline', sub: 'GST invoices and outstanding bills', tint: 'violet' },
  { label: 'Returns', to: '/returns', path: '/returns', icon: 'return-down-back-outline', sub: 'Return requests and credit notes', tint: 'amber' },
  { label: 'Favourites', to: '/favourites', path: '/favourites', icon: 'heart-outline', sub: 'Products you saved', tint: 'rose' },
  { label: 'Saved Lists', to: '/saved-lists', path: '/saved-lists', icon: 'list-outline', sub: 'Reusable order lists', tint: 'indigo' },
  { label: 'Account', to: '/account', path: '/account', icon: 'person-outline', sub: 'Business, team and settings', tint: 'slate' },
];

/** Extra shortcuts shown under the sidebar items on the Menu screen. */
export const MORE: NavItem[] = [
  { label: 'Cart', to: '/cart', path: '/cart', icon: 'bag-handle-outline', tint: 'blue' },
  { label: 'Notifications', to: '/notifications', path: '/notifications', icon: 'notifications-outline', tint: 'amber' },
  { label: 'Business profile', to: '/business', path: '/business', icon: 'business-outline', tint: 'teal' },
  { label: 'Addresses', to: '/addresses', path: '/addresses', icon: 'location-outline', tint: 'green' },
  { label: 'Team', to: '/team', path: '/team', icon: 'people-outline', tint: 'indigo' },
  { label: 'Documents', to: '/documents', path: '/documents', icon: 'document-text-outline', tint: 'violet' },
  { label: 'Profile & security', to: '/security', path: '/security', icon: 'shield-checkmark-outline', tint: 'slate' },
  { label: 'Policies & help', to: '/policies', path: '/policies', icon: 'document-lock-outline', tint: 'rose' },
];

export const isActivePath = (pathname: string, path: string) => (path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`));
