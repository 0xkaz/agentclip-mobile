import React, { useCallback, useMemo } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, Stack, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { ClipCard } from '../../src/components/ClipCard';
import { EmptyState } from '../../src/components/EmptyState';
import { useSnippetList } from '../../src/hooks/snippets';
import type { Snippet } from '../../src/core/model/snippet';
import { ApiError } from '../../src/core/api/errors';
import { colors, spacing, typography } from '../../src/theme';

export default function HomeScreen() {
  const router = useRouter();
  const query = useSnippetList();

  const clips = useMemo<Snippet[]>(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  );

  const onEndReached = useCallback(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) {
      void query.fetchNextPage();
    }
  }, [query]);

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Link href="/clip/new" asChild>
              <Pressable hitSlop={12} accessibilityLabel="New clip">
                <Ionicons name="add" size={28} color={colors.accent} />
              </Pressable>
            </Link>
          ),
        }}
      />

      {query.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : query.isError ? (
        <EmptyState
          emoji="⚠️"
          title="Couldn’t load clips"
          message={
            query.error instanceof ApiError
              ? query.error.message
              : 'Check your connection and API endpoint in Settings.'
          }
        />
      ) : (
        <FlatList
          data={clips}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <Pressable onPress={() => router.push(`/clip/${item.id}`)}>
              <ClipCard snippet={item} />
            </Pressable>
          )}
          refreshing={query.isRefetching}
          onRefresh={() => void query.refetch()}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            <EmptyState
              title="No clips yet"
              message="Tap + to add one, or share text from another app into AgentClip."
            />
          }
          ListFooterComponent={
            query.isFetchingNextPage ? (
              <ActivityIndicator style={styles.footer} color={colors.accent} />
            ) : null
          }
        />
      )}

      <Link href="/clip/new" asChild>
        <Pressable style={styles.fab} accessibilityLabel="New clip">
          <Ionicons name="add" size={28} color="#fff" />
          <Text style={styles.fabText}>New</Text>
        </Pressable>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { padding: spacing.lg, paddingBottom: 96 },
  footer: { marginVertical: spacing.lg },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.xl,
    backgroundColor: colors.accent,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    height: 52,
    gap: spacing.xs,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  fabText: { ...typography.body, color: '#fff', fontWeight: '700' },
});
