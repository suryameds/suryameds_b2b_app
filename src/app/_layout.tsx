import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SessionProvider, useSession } from '@/lib/session';
import { FlyLayer } from '@/components/fly-layer';
import { KeyboardDoneBar } from '@/components/ui';
import { ToastHost } from '@/lib/toast';

SplashScreen.preventAutoHideAsync();

/** Keeps the splash screen up until the saved login has been read, so users never see a flash of the sign-in page. */
function SplashScreenController() {
  const { isLoading } = useSession();
  if (!isLoading) SplashScreen.hide();
  return null;
}

function RootNavigator() {
  const { session } = useSession();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!!session}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false } },
      }),
  );
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <SplashScreenController />
          <StatusBar style="dark" />
          <RootNavigator />
          <FlyLayer />
          <ToastHost />
          <KeyboardDoneBar />
        </SessionProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
