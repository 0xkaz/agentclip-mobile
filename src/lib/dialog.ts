/**
 * Cross-platform dialogs.
 *
 * `Alert.alert` from react-native is a no-op on react-native-web, so buttons /
 * confirmations silently do nothing in the browser. These helpers fall back to
 * the DOM `window.confirm` / `window.alert` on web and use the native Alert on
 * iOS / Android, exposing a promise-based API.
 */

import { Alert, Platform } from 'react-native';

function joinMessage(title: string, message?: string): string {
  return message ? `${title}\n\n${message}` : title;
}

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

/** Ask the user to confirm an action. Resolves true when confirmed. */
export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  if (Platform.OS === 'web') {
    const ok =
      typeof window !== 'undefined' && typeof window.confirm === 'function'
        ? window.confirm(joinMessage(options.title, options.message))
        : true;
    return Promise.resolve(ok);
  }

  return new Promise((resolve) => {
    Alert.alert(options.title, options.message, [
      { text: options.cancelLabel ?? 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      {
        text: options.confirmLabel ?? 'OK',
        style: options.destructive ? 'destructive' : 'default',
        onPress: () => resolve(true),
      },
    ]);
  });
}

/** Show a simple informational message. */
export function notify(title: string, message?: string): void {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && typeof window.alert === 'function') {
      window.alert(joinMessage(title, message));
    }
    return;
  }
  Alert.alert(title, message);
}
