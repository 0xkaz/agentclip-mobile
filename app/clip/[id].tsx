import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import Markdown from 'react-native-markdown-display';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { TagPill } from '../../src/components/TagPill';
import { useDecryptSnippet, useDeleteSnippet, useSnippet } from '../../src/hooks/snippets';
import { displayContent } from '../../src/core/lib/mask';
import { relativeTime } from '../../src/core/lib/format';
import { confirmAction, notify } from '../../src/lib/dialog';
import { colors, spacing, typography } from '../../src/theme';

export default function ClipDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const clipId = id ?? '';
  const router = useRouter();

  const query = useSnippet(clipId);
  const del = useDeleteSnippet();
  const decrypt = useDecryptSnippet();

  const [revealed, setRevealed] = useState(false);
  const [decrypted, setDecrypted] = useState<string | null>(null);

  const snippet = query.data;

  const onReveal = async () => {
    if (!snippet) return;
    if (revealed) {
      setRevealed(false);
      return;
    }
    try {
      const content = await decrypt.mutateAsync(snippet.id);
      setDecrypted(content);
      setRevealed(true);
    } catch {
      notify('Could not decrypt', 'The server refused to decrypt this clip.');
    }
  };

  const onDelete = async () => {
    if (!snippet) return;
    const ok = await confirmAction({
      title: 'Delete clip',
      message: 'This cannot be undone.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await del.mutateAsync(snippet.id);
      router.back();
    } catch {
      notify('Could not delete', 'The clip could not be deleted. Please try again.');
    }
  };

  if (query.isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  if (query.isError || !snippet) {
    return <EmptyState emoji="⚠️" title="Clip not found" message="It may have been deleted." />;
  }

  const body = displayContent({
    content: revealed && decrypted !== null ? decrypted : snippet.content,
    encrypted: snippet.encrypted,
    revealed,
  });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen
        options={{
          title: snippet.title.trim() || 'Clip',
          headerRight: () => (
            <Button
              title="Edit"
              variant="secondary"
              style={styles.editBtn}
              onPress={() => router.push(`/clip/new?id=${snippet.id}`)}
            />
          ),
        }}
      />

      <Text style={styles.title}>{snippet.title.trim() || 'Untitled clip'}</Text>
      <Text style={styles.meta}>Updated {relativeTime(snippet.updatedAt)}</Text>

      {snippet.tags.length > 0 ? (
        <View style={styles.tags}>
          {snippet.tags.map((tag) => (
            <TagPill key={tag} label={tag} />
          ))}
        </View>
      ) : null}

      {snippet.encrypted ? (
        <Button
          title={revealed ? 'Hide content' : 'Reveal content'}
          variant="secondary"
          loading={decrypt.isPending}
          onPress={() => void onReveal()}
          style={styles.revealBtn}
        />
      ) : null}

      <View style={styles.body}>
        {snippet.encrypted && !revealed ? (
          <Text style={styles.masked}>{body}</Text>
        ) : (
          <Markdown style={markdownStyles}>{body}</Markdown>
        )}
      </View>

      {snippet.url ? <Text style={styles.source}>Source: {snippet.url}</Text> : null}

      <Button
        title="Delete clip"
        variant="danger"
        onPress={() => void onDelete()}
        loading={del.isPending}
        style={styles.deleteBtn}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { ...typography.title },
  meta: { ...typography.caption, marginTop: spacing.xs },
  tags: { flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing.sm },
  revealBtn: { marginTop: spacing.lg },
  body: { marginTop: spacing.lg },
  masked: { ...typography.body, color: colors.textMuted, letterSpacing: 1 },
  source: { ...typography.caption, marginTop: spacing.lg },
  editBtn: { minHeight: 36, paddingHorizontal: spacing.md },
  deleteBtn: { marginTop: spacing.xl },
});

const markdownStyles = {
  body: { color: colors.text, fontSize: 16, lineHeight: 24 },
  code_inline: { backgroundColor: colors.surface, color: colors.text },
  link: { color: colors.accent },
} as const;
