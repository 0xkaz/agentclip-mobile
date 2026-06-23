import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Snippet } from '../core/model/snippet';
import { previewLine } from '../core/lib/mask';
import { relativeTime } from '../core/lib/format';
import { colors, radius, spacing, typography } from '../theme';
import { TagPill } from './TagPill';

interface ClipCardProps {
  snippet: Snippet;
}

export function ClipCard({ snippet }: ClipCardProps) {
  const title = snippet.title.trim() || 'Untitled clip';
  const preview = snippet.encrypted
    ? 'Encrypted clip — tap to reveal'
    : previewLine(snippet.content);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {snippet.encrypted ? <Text style={styles.lock}>🔒</Text> : null}
      </View>
      <Text style={styles.preview} numberOfLines={2}>
        {preview}
      </Text>
      <View style={styles.footer}>
        <View style={styles.tags}>
          {snippet.tags.slice(0, 3).map((tag) => (
            <TagPill key={tag} label={tag} />
          ))}
        </View>
        <Text style={styles.time}>{relativeTime(snippet.updatedAt)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...typography.heading,
    flex: 1,
  },
  lock: {
    marginLeft: spacing.sm,
    fontSize: 14,
  },
  preview: {
    ...typography.caption,
    marginTop: spacing.xs,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    flex: 1,
  },
  time: {
    ...typography.caption,
    marginLeft: spacing.sm,
  },
});
