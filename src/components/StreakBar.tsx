import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SIGN } from '@/constants/theme';
import { IconFlame } from '@/components/Sign';

interface StreakBarProps {
  streak: number;
}

// Giorni di fila, come un piccolo cartello giallo.
export function StreakBar({ streak }: StreakBarProps) {
  if (streak <= 0) return null;
  return (
    <View style={styles.badge} accessibilityLabel={`${streak} ${streak === 1 ? 'giorno' : 'giorni'} di fila`}>
      <IconFlame color={SIGN.ink} />
      <Text style={styles.badgeText}>
        {streak} {streak === 1 ? 'giorno' : 'giorni'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: SIGN.yellow,
    borderWidth: 2,
    borderColor: SIGN.ink,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: { fontSize: 13, fontWeight: '700', color: SIGN.ink },
});
