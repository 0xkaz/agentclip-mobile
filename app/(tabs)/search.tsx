import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ClipCard } from '../../src/components/ClipCard';
import { EmptyState } from '../../src/components/EmptyState';
import { SearchBar } from '../../src/components/SearchBar';
import { SegmentedToggle } from '../../src/components/SegmentedToggle';
import { useSnippetSearch } from '../../src/hooks/snippets';
import { isSearchable, type SearchMode } from '../../src/core/lib/search';
import { useSettingsStore } from '../../src/store/settings';
import { colors, spacing } from '../../src/theme';

const SEGMENTS: ReadonlyArray<{ value: SearchMode; label: string }> = [
  { value: 'keyword', label: 'Keyword' },
  { value: 'semantic', label: 'Semantic' },
];

export default function SearchScreen() {
  const router = useRouter();
  const mode = useSettingsStore((s) => s.searchMode);
  const setMode = useSettingsStore((s) => s.setSearchMode);
  const [text, setText] = useState('');

  const search = useSnippetSearch(text, mode);
  const results = search.data?.items ?? [];
  const ready = isSearchable(text);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <SearchBar value={text} onChangeText={setText} onSubmit={() => void search.refetch()} />
        <View style={styles.toggle}>
          <SegmentedToggle segments={SEGMENTS} value={mode} onChange={setMode} />
        </View>
      </View>

      {!ready ? (
        <EmptyState
          emoji="🔍"
          title="Search your clips"
          message="Switch to Semantic to find clips by meaning, not just keywords."
        />
      ) : search.isFetching ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <Pressable onPress={() => router.push(`/clip/${item.id}`)}>
              <ClipCard snippet={item} />
            </Pressable>
          )}
          ListEmptyComponent={
            <EmptyState
              emoji="🤔"
              title="No matches"
              message="Try different words or Semantic mode."
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: spacing.lg, gap: spacing.md },
  toggle: { marginTop: spacing.xs },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
});
