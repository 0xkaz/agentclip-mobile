import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';

import { Button } from '../../src/components/Button';
import { Field } from '../../src/components/Field';
import { useApi } from '../../src/api/provider';
import { useAuthStore } from '../../src/store/auth';
import { useSettingsStore } from '../../src/store/settings';
import { isLikelyUrl } from '../../src/core/lib/validate';
import { ApiError } from '../../src/core/api/errors';
import { confirmAction, notify } from '../../src/lib/dialog';
import { colors, spacing, typography } from '../../src/theme';

export default function SettingsScreen() {
  const { baseUrl, auth } = useApi();
  const signOut = useAuthStore((s) => s.signOut);
  const override = useSettingsStore((s) => s.apiBaseUrlOverride);
  const setOverride = useSettingsStore((s) => s.setApiBaseUrlOverride);

  const [draft, setDraft] = useState(override ?? '');
  const [error, setError] = useState<string | undefined>();
  const [deleting, setDeleting] = useState(false);

  const saveEndpoint = async () => {
    const trimmed = draft.trim();
    if (trimmed.length > 0 && !isLikelyUrl(trimmed)) {
      setError('Enter a valid http(s) URL, or leave blank to use the default.');
      return;
    }
    setError(undefined);
    await setOverride(trimmed.length > 0 ? trimmed : null);
    notify('Saved', 'API endpoint updated.');
  };

  const confirmLogout = async () => {
    const ok = await confirmAction({
      title: 'Log out',
      message: 'Remove the stored token from this device?',
      confirmLabel: 'Log out',
      destructive: true,
    });
    if (ok) {
      await signOut();
    }
  };

  const confirmDeleteAccount = async () => {
    const ok = await confirmAction({
      title: 'Delete account',
      message:
        'This permanently deletes your AgentClip account and all of your clips, tags and tokens from the server. This cannot be undone.',
      confirmLabel: 'Delete account',
      destructive: true,
    });
    if (!ok) {
      return;
    }
    setDeleting(true);
    try {
      await auth.deleteAccount();
      await signOut();
      notify('Account deleted', 'Your account and data have been removed.');
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Could not reach the API. Please try again when online.';
      notify('Could not delete account', message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.sectionLabel}>API endpoint</Text>
      <Text style={styles.current}>Currently using: {baseUrl}</Text>
      <Field
        label="Override base URL"
        value={draft}
        onChangeText={setDraft}
        placeholder="https://agentclip.0xkaz.com"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        error={error}
      />
      <Button title="Save endpoint" onPress={() => void saveEndpoint()} variant="secondary" />

      <View style={styles.spacer} />

      <Text style={styles.sectionLabel}>Account</Text>
      <Text style={styles.help}>
        Your API token is stored encrypted on this device. To rotate it, revoke and re-issue a token
        in the AgentClip web dashboard, then sign in again.
      </Text>
      <Button title="Log out" onPress={() => void confirmLogout()} variant="secondary" />

      <View style={styles.spacer} />

      <Text style={styles.sectionLabel}>Danger zone</Text>
      <Text style={styles.help}>
        Permanently delete your account and all server-side data (clips, tags and API tokens). This
        action cannot be undone.
      </Text>
      <Button
        title="Delete account"
        onPress={() => void confirmDeleteAccount()}
        variant="danger"
        loading={deleting}
      />

      <View style={styles.spacer} />
      <Text style={styles.version}>
        AgentClip Mobile · v{Constants.expoConfig?.version ?? '1.0.0'}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg },
  sectionLabel: { ...typography.heading, marginBottom: spacing.sm },
  current: { ...typography.caption, marginBottom: spacing.md },
  help: { ...typography.caption, marginBottom: spacing.md, lineHeight: 18 },
  spacer: { height: spacing.xl },
  version: { ...typography.caption, textAlign: 'center', color: colors.textMuted },
});
