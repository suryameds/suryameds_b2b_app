import { Stack } from "expo-router";
import { View } from "react-native";

import { HeaderActions } from "@/components/header-actions";
import {
  Button,
  ErrorState,
  HeaderActionsContext,
  LoadingState,
} from "@/components/ui";
import { useMe } from "@/lib/queries";
import { useSession } from "@/lib/session";
import { colors, space } from "@/theme";

/**
 * Signed-in area. Like the website, where a user lands depends on their business:
 * approved → the shop (tabs and detail screens); no business yet or a draft → registration;
 * anything else (submitted, under review, rejected, disabled…) → application status.
 */
export default function SignedInLayout() {
  const me = useMe();
  const { signOut } = useSession();

  if (me.isLoading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          backgroundColor: colors.surface,
        }}
      >
        <LoadingState label="Loading your account…" variant="spinner" />
      </View>
    );
  }
  if (me.isError || !me.data) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          padding: space.lg,
          gap: space.md,
          backgroundColor: colors.surface,
        }}
      >
        <ErrorState error={me.error} onRetry={() => me.refetch()} />
        <Button title="Sign out" variant="ghost" onPress={signOut} />
      </View>
    );
  }

  const { membership, org } = me.data;
  const active = membership?.status === "ACTIVE";
  const approved = active && org?.status === "APPROVED";
  // No membership at all (new sign-up), or an active member whose business is still a draft.
  const needsOnboarding =
    !membership || (active && (!org || org.status === "DRAFT"));
  const isAdmin = membership?.role === "BUSINESS_ADMIN";

  return (
    <HeaderActionsContext.Provider value={approved ? <HeaderActions /> : null}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={approved}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="cart" />
          <Stack.Screen name="product/[id]" />
          <Stack.Screen name="checkout" />
          <Stack.Screen name="order-confirmation/[id]" />
          <Stack.Screen name="order/[id]" />
          <Stack.Screen name="invoices" />
          <Stack.Screen name="invoice/[orderId]" />
          <Stack.Screen name="returns" />
          <Stack.Screen name="return/[id]" />
          <Stack.Screen name="return-new" />
          <Stack.Screen name="favourites" />
          <Stack.Screen name="saved-lists" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="business" />
          <Stack.Screen name="addresses" />
          <Stack.Screen name="team" />
          <Stack.Screen name="documents" />
          <Stack.Screen name="security" />
        </Stack.Protected>
        <Stack.Protected guard={!approved && !needsOnboarding}>
          <Stack.Screen name="application-status" />
        </Stack.Protected>
        <Stack.Protected
          guard={
            !approved &&
            (needsOnboarding || (org?.status === "ACTION_REQUIRED" && isAdmin))
          }
        >
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={!approved}>
          <Stack.Screen name="invite" />
        </Stack.Protected>
      </Stack>
    </HeaderActionsContext.Provider>
  );
}
