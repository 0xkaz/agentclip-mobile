/**
 * React Query hooks for snippet CRUD + search, layered on the API provider.
 */

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { SnippetInput, SnippetPatch } from '../core/model/snippet';
import type { SearchMode } from '../core/lib/search';
import { isSearchable, normalizeQuery } from '../core/lib/search';
import { useApi } from '../api/provider';

const PAGE_SIZE = 20;

export const queryKeys = {
  list: ['snippets', 'list'] as const,
  search: (q: string, mode: SearchMode) => ['snippets', 'search', mode, q] as const,
  detail: (id: string) => ['snippets', 'detail', id] as const,
};

export function useSnippetList() {
  const { snippets } = useApi();
  return useInfiniteQuery({
    queryKey: queryKeys.list,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => snippets.list({ limit: PAGE_SIZE, cursor: pageParam }),
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });
}

export function useSnippetSearch(rawQuery: string, mode: SearchMode) {
  const { snippets } = useApi();
  const query = normalizeQuery(rawQuery);
  return useQuery({
    queryKey: queryKeys.search(query, mode),
    enabled: isSearchable(query),
    queryFn: () => snippets.search({ query, mode, limit: PAGE_SIZE }),
  });
}

export function useSnippet(id: string) {
  const { snippets } = useApi();
  return useQuery({
    queryKey: queryKeys.detail(id),
    queryFn: () => snippets.get(id),
    enabled: id.length > 0,
  });
}

export function useCreateSnippet() {
  const { snippets } = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SnippetInput) => snippets.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.list }),
  });
}

export function useUpdateSnippet(id: string) {
  const { snippets } = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: SnippetPatch) => snippets.update(id, patch),
    onSuccess: (updated) => {
      qc.setQueryData(queryKeys.detail(id), updated);
      void qc.invalidateQueries({ queryKey: queryKeys.list });
    },
  });
}

export function useDeleteSnippet() {
  const { snippets } = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => snippets.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.list }),
  });
}

export function useDecryptSnippet() {
  const { snippets } = useApi();
  return useMutation({
    mutationFn: (id: string) => snippets.decrypt(id),
  });
}
