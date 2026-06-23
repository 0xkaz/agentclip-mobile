import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { Button } from '../../src/components/Button';
import { Field } from '../../src/components/Field';
import { useCreateSnippet, useSnippet, useUpdateSnippet } from '../../src/hooks/snippets';
import { toSnippetInput, validateSnippetForm } from '../../src/core/lib/validate';
import { ApiError } from '../../src/core/api/errors';
import { colors, spacing, typography } from '../../src/theme';

function describeSaveError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.isNetworkError) {
      return 'Could not reach the API. Check the endpoint in Settings (and CORS if on web).';
    }
    if (err.isAuthError) {
      return 'Your token was rejected (401/403). Sign in again with a valid token.';
    }
    return `Save failed: ${err.message} (status ${err.status}).`;
  }
  return 'Could not save. Please try again.';
}

/**
 * Create or edit a clip. Doubles as the share-sheet target: incoming `title`,
 * `text`/`content` and `url` params pre-fill the form.
 */
export default function ClipFormScreen() {
  const params = useLocalSearchParams<{
    id?: string;
    title?: string;
    text?: string;
    content?: string;
    url?: string;
  }>();
  const router = useRouter();
  const editingId = params.id ?? '';
  const isEditing = editingId.length > 0;

  const existing = useSnippet(editingId);
  const create = useCreateSnippet();
  const update = useUpdateSnippet(editingId);

  const [title, setTitle] = useState(params.title ?? '');
  const [content, setContent] = useState(params.content ?? params.text ?? '');
  const [tagsInput, setTagsInput] = useState('');
  const [url, setUrl] = useState(params.url ?? '');
  const [encrypted, setEncrypted] = useState(false);
  const [touched, setTouched] = useState(false);

  // Prefill from the loaded snippet when editing.
  useEffect(() => {
    const snippet = existing.data;
    if (isEditing && snippet) {
      setTitle(snippet.title);
      setContent(snippet.content);
      setTagsInput(snippet.tags.join(' '));
      setUrl(snippet.url ?? '');
      setEncrypted(snippet.encrypted);
    }
  }, [isEditing, existing.data]);

  const validation = useMemo(
    () => validateSnippetForm({ title, content, tagsInput, url, encrypted }),
    [title, content, tagsInput, url, encrypted],
  );

  const saving = create.isPending || update.isPending;

  const onSave = async () => {
    setTouched(true);
    if (!validation.valid) {
      return;
    }
    const input = toSnippetInput({ title, content, tagsInput, url, encrypted });
    try {
      if (isEditing) {
        await update.mutateAsync(input);
      } else {
        await create.mutateAsync(input);
      }
      router.back();
    } catch {
      // Surface inline; mutation errors are also shown below.
    }
  };

  const errors = touched ? validation.errors : {};
  const mutationError = create.error ?? update.error;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen options={{ title: isEditing ? 'Edit clip' : 'New clip' }} />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Field
          label="Title"
          value={title}
          onChangeText={setTitle}
          placeholder="Optional title"
          error={errors.title}
        />
        <Field
          label="Content"
          value={content}
          onChangeText={setContent}
          placeholder="Paste or write anything — Markdown supported"
          multiline
          error={errors.content}
        />
        <Field
          label="Tags"
          value={tagsInput}
          onChangeText={setTagsInput}
          placeholder="ai notes research"
          autoCapitalize="none"
          error={errors.tags}
        />
        <Field
          label="Source URL"
          value={url}
          onChangeText={setUrl}
          placeholder="https://…"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          error={errors.url}
        />

        <View style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={typography.heading}>Encrypt this clip</Text>
            <Text style={typography.caption}>Stored encrypted; shown masked until revealed.</Text>
          </View>
          <Switch value={encrypted} onValueChange={setEncrypted} />
        </View>

        {mutationError ? (
          <Text style={styles.error}>{describeSaveError(mutationError)}</Text>
        ) : null}

        <Button
          title={isEditing ? 'Save changes' : 'Save clip'}
          onPress={() => void onSave()}
          loading={saving}
          style={styles.save}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  switchText: { flex: 1, paddingRight: spacing.md },
  error: { color: colors.danger, marginBottom: spacing.md },
  save: { marginTop: spacing.sm },
});
