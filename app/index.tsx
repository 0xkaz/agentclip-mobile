import React from 'react';
import { Redirect } from 'expo-router';

import { useAuthStore } from '../src/store/auth';

/** Entry route: send the user to the app or the login flow. */
export default function Index() {
  const status = useAuthStore((s) => s.status);
  if (status === 'authenticated') {
    return <Redirect href="/(tabs)" />;
  }
  return <Redirect href="/login" />;
}
