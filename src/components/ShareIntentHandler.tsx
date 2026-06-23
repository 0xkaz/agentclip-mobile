import { useEffect } from 'react';
import { useRootNavigationState, useRouter } from 'expo-router';
import { useShareIntentContext } from 'expo-share-intent';

import { useAuthStore } from '../store/auth';
import { mapSharedContentToClip } from '../core/lib/shareMapping';

/**
 * Watches for an incoming OS share intent (text / URL shared from another app)
 * and routes it into the clip editor with the fields pre-filled. Renders
 * nothing. Must live inside both the navigation tree and the
 * `ShareIntentProvider`.
 */
export function ShareIntentHandler() {
  const router = useRouter();
  const status = useAuthStore((s) => s.status);
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext();
  // When the app is cold-started *by* a share, the root navigator may not be
  // mounted yet. `useRootNavigationState().key` is set once it is; navigating
  // before then throws "navigate before mounting the Root Layout".
  const rootNavigationState = useRootNavigationState();

  useEffect(() => {
    if (!hasShareIntent) {
      return;
    }
    // Defer until the user is authenticated; the intent persists until then.
    if (status !== 'authenticated') {
      return;
    }
    // Defer until the navigation tree is mounted.
    if (!rootNavigationState?.key) {
      return;
    }

    const prefill = mapSharedContentToClip({
      webUrl: shareIntent.webUrl,
      text: shareIntent.text,
      metaTitle: shareIntent.meta?.title,
    });
    const params: Record<string, string> = {};
    if (prefill.title) params.title = prefill.title;
    if (prefill.content) params.content = prefill.content;
    if (prefill.url) params.url = prefill.url;

    router.push({ pathname: '/clip/new', params });
    resetShareIntent();
  }, [hasShareIntent, shareIntent, status, rootNavigationState?.key, router, resetShareIntent]);

  return null;
}
