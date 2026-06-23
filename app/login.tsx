import React, { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';

import { Button } from '../src/components/Button';
import { Field } from '../src/components/Field';
import { useApi } from '../src/api/provider';
import { useAuthStore } from '../src/store/auth';
import { isValidTokenString } from '../src/core/auth/token';
import { ApiError } from '../src/core/api/errors';
import { getGoogleNativeConfig } from '../src/runtime/config';
import { notify } from '../src/lib/dialog';
import { colors, spacing, typography } from '../src/theme';

// Native Google Sign-In needs a native module, so it runs on iOS/Android only.
// Configure once at module load when client ids are present; otherwise the
// Google button stays hidden and users sign in with an API token.
const googleConfig = getGoogleNativeConfig();
const googleEnabled = googleConfig !== null && Platform.OS !== 'web';

if (googleConfig && Platform.OS !== 'web') {
  GoogleSignin.configure({
    webClientId: googleConfig.webClientId,
    iosClientId: googleConfig.iosClientId,
    scopes: ['openid', 'email', 'profile'],
  });
}

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { auth } = useApi();
  const signIn = useAuthStore((s) => s.signIn);

  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);

  const onGoogle = useCallback(async () => {
    setBusy(true);
    try {
      await GoogleSignin.hasPlayServices();
      // Clear any cached Google session so the account picker is shown every
      // time, instead of silently re-using the previously selected account.
      await GoogleSignin.signOut().catch(() => {});
      const response = await GoogleSignin.signIn();
      if (!isSuccessResponse(response)) {
        return; // user dismissed the native sheet
      }
      const idToken = response.data.idToken;
      if (!idToken) {
        notify('Sign-in failed', 'Google did not return an ID token.');
        return;
      }
      const stored = await auth.signInWithGoogleIdToken(idToken);
      await signIn(stored);
    } catch (err) {
      if (isErrorWithCode(err) && err.code === statusCodes.SIGN_IN_CANCELLED) {
        return;
      }
      notify('Sign-in failed', describeError(err));
    } finally {
      setBusy(false);
    }
  }, [auth, signIn]);

  const onManualSignIn = useCallback(async () => {
    const trimmed = token.trim();
    if (!isValidTokenString(trimmed)) {
      notify('Invalid token', 'Paste the API token from your AgentClip dashboard.');
      return;
    }
    setBusy(true);
    try {
      // Verify the token with the API (one-off Authorization, inheriting the
      // client timeout) before storing it, so a bad token gives immediate
      // feedback instead of an instant sign-out on the first call.
      const stored = await auth.verifyToken(trimmed);
      await signIn(stored);
    } catch (err) {
      if (err instanceof ApiError && err.isAuthError) {
        notify('Invalid token', 'That token was rejected by the API. Check it and try again.');
      } else {
        notify('Sign-in failed', describeError(err));
      }
    } finally {
      setBusy(false);
    }
  }, [token, signIn, auth]);

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.container, { paddingTop: insets.top + spacing.xl }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.brand}>AgentClip</Text>
        <Text style={styles.tagline}>Capture anything. Recall it with your AI agent.</Text>

        {googleEnabled ? (
          <View style={styles.section}>
            <Button title="Continue with Google" onPress={() => void onGoogle()} loading={busy} />
            <View style={styles.divider}>
              <Text style={styles.dividerText}>or use an API token</Text>
            </View>
          </View>
        ) : (
          <Text style={styles.hint}>Sign in with an API token from your AgentClip dashboard.</Text>
        )}

        <Field
          label="API token"
          value={token}
          onChangeText={setToken}
          placeholder="ac_live_..."
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
        />
        <Button
          title="Sign in with token"
          onPress={() => void onManualSignIn()}
          variant="secondary"
          loading={busy}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function describeError(err: unknown): string {
  if (err instanceof ApiError) {
    return err.message;
  }
  if (isErrorWithCode(err)) {
    if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      return 'Google Play Services is unavailable or out of date on this device.';
    }
    // DEVELOPER_ERROR (code 10) almost always means the app's signing SHA-1 or
    // OAuth client is not configured in Google Cloud (yet).
    return `Google sign-in failed (${String(err.code)}). If this says DEVELOPER_ERROR, the app's signing SHA-1 may not be registered in Google Cloud, or registration hasn't propagated yet.`;
  }
  return 'Could not reach AgentClip. Check your connection and API endpoint.';
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  container: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  brand: {
    ...typography.title,
    fontSize: 32,
    color: colors.accent,
  },
  tagline: {
    ...typography.caption,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  section: {
    marginBottom: spacing.lg,
  },
  divider: {
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  dividerText: {
    ...typography.caption,
  },
  hint: {
    ...typography.caption,
    marginBottom: spacing.lg,
  },
});
