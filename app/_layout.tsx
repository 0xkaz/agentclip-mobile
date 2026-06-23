import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Stack, useRouter, useSegments } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ShareIntentProvider } from 'expo-share-intent';

import { ApiProvider } from '../src/api/provider';
import { OfflineBanner } from '../src/components/OfflineBanner';
import { ShareIntentHandler } from '../src/components/ShareIntentHandler';
import { useAuthStore } from '../src/store/auth';
import { useSettingsStore } from '../src/store/settings';
import { colors } from '../src/theme';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

/** Redirect between the auth flow and the app based on the auth status. */
function useAuthGuard() {
  const status = useAuthStore((s) => s.status);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (status === 'loading') {
      return;
    }
    const inAuthGroup = segments[0] === 'login';
    if (status === 'unauthenticated' && !inAuthGroup) {
      router.replace('/login');
    } else if (status === 'authenticated' && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [status, segments, router]);
}

export default function RootLayout() {
  const hydrateAuth = useAuthStore((s) => s.hydrate);
  const hydrateSettings = useSettingsStore((s) => s.hydrate);
  const status = useAuthStore((s) => s.status);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) {
      return;
    }
    started.current = true;
    void hydrateSettings();
    void hydrateAuth();
  }, [hydrateAuth, hydrateSettings]);

  return (
    <ShareIntentProvider options={{ scheme: 'com.agentclip', resetOnBackground: true }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ApiProvider>
            <StatusBar style="dark" />
            <OfflineBanner />
            {status === 'loading' ? (
              <View style={styles.loading}>
                <ActivityIndicator color={colors.accent} />
              </View>
            ) : (
              <GuardedStack />
            )}
          </ApiProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </ShareIntentProvider>
  );
}

function GuardedStack() {
  useAuthGuard();
  return (
    <>
      <ShareIntentHandler />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="login" />
        <Stack.Screen
          name="clip/new"
          options={{ presentation: 'modal', headerShown: true, title: 'New clip' }}
        />
        <Stack.Screen name="clip/[id]" options={{ headerShown: true, title: 'Clip' }} />
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
