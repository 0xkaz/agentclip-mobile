import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNetInfo } from '@react-native-community/netinfo';

import { colors, spacing } from '../theme';

/** Thin banner shown when the device reports no connectivity. */
export function OfflineBanner() {
  const net = useNetInfo();
  const offline = net.isConnected === false;
  if (!offline) {
    return null;
  }
  return (
    <View style={styles.banner}>
      <Text style={styles.text}>You’re offline — showing cached clips</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.text,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.lg,
  },
  text: {
    color: '#fff',
    fontSize: 12,
    textAlign: 'center',
  },
});
