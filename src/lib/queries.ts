import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';

import { api } from './api';
import { useSession } from './session';
import { toast } from './toast';
import type { CartAction, CartState, CatalogItem, OrderRow, OrgBundle } from './types';

/** Matches MyContext from the website's /api/mobile/me (src/lib/session.ts there). */
export type Me = {
  userId: string;
  email: string;
  isAdmin: boolean;
  profile: { full_name: string | null; phone: string | null } | null;
  membership: { role: string; status: string; organization_id: string } | null;
  org: {
    id: string;
    business_name: string;
    status: string;
    application_ref: string | null;
    org_code: string | null;
    business_type: string | null;
    gstin: string | null;
    onboarding_step: number;
    submitted_at: string | null;
    action_required_comment: string | null;
    action_required_areas: string[] | null;
    rejection_reason: string | null;
    reverification_required: boolean | null;
  } | null;
};

/** The signed-in user, their business and its approval status. */
export function useMe() {
  const { session } = useSession();
  return useQuery({
    queryKey: ['me', session?.user.id],
    queryFn: () => api<Me>('me'),
    enabled: !!session,
    staleTime: 30_000,
  });
}

/** Full organisation record with licences, addresses and documents. */
export function useOrg(enabled = true) {
  return useQuery({ queryKey: ['org'], queryFn: () => api<OrgBundle>('org'), enabled });
}

export const orgStatusLabel: Record<string, string> = {
  DRAFT: 'Application not submitted',
  SUBMITTED: 'Application submitted',
  UNDER_REVIEW: 'Under review',
  ACTION_REQUIRED: 'Action required',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  SUSPENDED: 'Suspended',
  BLOCKED: 'Blocked',
};

export const newRequestId = () => randomUUID();

/** The cart. Header badges reuse a cached copy for a short while; the cart screen asks for a fresh one (`fresh`). */
export function useCart(enabled = true, fresh = false) {
  return useQuery({ queryKey: ['commerce', 'cart'], queryFn: () => api<CartState>('cart'), staleTime: fresh ? 0 : 60_000, enabled });
}

type CartChange = { action: CartAction; rows?: OrderRow[]; notes?: string; /** Products being added, so the cart can update on screen straight away. */ items?: CatalogItem[] };

/**
 * Changes the cart the same way the website does; each change carries a fresh request id so retries
 * never double up. Adding a product shows in the cart (and its badge) at once, then the server's answer
 * replaces it; if the server refuses, the cart goes back to how it was.
 */
export function useCartChange() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ items: _items, ...data }: CartChange) =>
      api<CartState>('cart/change', { ...data, rows: data.rows ?? [], requestId: newRequestId() }),
    onMutate: async (v) => {
      if (v.action !== 'add' || !v.items?.length) return undefined;
      await qc.cancelQueries({ queryKey: ['commerce', 'cart'] });
      const before = qc.getQueryData<CartState>(['commerce', 'cart']);
      if (before) {
        const lines = [...before.lines];
        for (const row of v.rows ?? []) {
          const item = v.items.find((i) => i.erpProductId === row.productId);
          const at = lines.findIndex((l) => l.erp_product_id === row.productId);
          if (at >= 0) lines[at] = { ...lines[at], quantity: lines[at].quantity + row.quantity };
          else if (item) lines.push({ id: `pending-${row.productId}`, erp_product_id: row.productId ?? '', quantity: row.quantity, snapshot: item, errors: [], warnings: [], notes: '' });
        }
        qc.setQueryData<CartState>(['commerce', 'cart'], { ...before, lines });
      }
      return { before };
    },
    onSuccess: (r) => {
      qc.setQueryData(['commerce', 'cart'], r);
    },
    onError: (e, _v, ctx) => {
      if (ctx?.before) qc.setQueryData(['commerce', 'cart'], ctx.before);
      toast(e instanceof Error ? e.message : 'Cart could not be saved.', 'danger');
    },
  });
}

export function useFavouriteIds() {
  return useQuery({ queryKey: ['catalog', 'favourite-ids'], queryFn: () => api<string[]>('favourites/ids') });
}

/** Favourite on/off. The heart and the header count change at once; the saved list refreshes quietly after. */
export function useToggleFavourite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (productId: string) => api<{ favourited: boolean }>('favourites/toggle', { productId }),
    onMutate: async (productId) => {
      await qc.cancelQueries({ queryKey: ['catalog', 'favourite-ids'] });
      const before = qc.getQueryData<string[]>(['catalog', 'favourite-ids']);
      const ids = before ?? [];
      const adding = !ids.includes(productId);
      qc.setQueryData<string[]>(['catalog', 'favourite-ids'], adding ? [...ids, productId] : ids.filter((id) => id !== productId));
      toast(adding ? 'Added to favourites' : 'Removed from favourites');
      return { before };
    },
    onSuccess: (r, productId) => {
      // Keep the server's answer, then refresh only the favourites list (not every product list).
      const ids = qc.getQueryData<string[]>(['catalog', 'favourite-ids']) ?? [];
      const has = ids.includes(productId);
      if (has !== r.favourited) qc.setQueryData<string[]>(['catalog', 'favourite-ids'], r.favourited ? [...ids, productId] : ids.filter((id) => id !== productId));
      qc.invalidateQueries({ queryKey: ['catalog', 'favourites'] });
    },
    onError: (_e, _id, ctx) => {
      if (ctx?.before) qc.setQueryData(['catalog', 'favourite-ids'], ctx.before);
      toast('Could not update favourites', 'danger');
    },
  });
}
