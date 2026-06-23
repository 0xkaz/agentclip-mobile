import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '../theme';

export function TagPill({ label }: { label: string }) {
  return (
    <View style={styles.pill}>
      <Text style={styles.text} numberOfLines={1}>
        #{label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    backgroundColor: colors.pill,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    marginRight: spacing.xs,
    marginTop: spacing.xs,
  },
  text: {
    color: colors.pillText,
    fontSize: 12,
    fontWeight: '600',
  },
});
