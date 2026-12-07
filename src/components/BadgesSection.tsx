import { useEffect, useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { spacing, radius, DISPLAY_FONT } from '@/constants/theme';
import { BadgeSign } from '@/components/BadgeSign';
import { useTheme } from '@/contexts/ThemeContext';
import { ALL_BADGES, BadgeDef } from '@/lib/badges';
import { getUnlockedBadges } from '@/lib/storage';

// Sezione badge, mostrata in fondo alla scheda Progressi.
export function BadgesSection({ refreshKey }: { refreshKey?: number }) {
  const { colors } = useTheme();
  const [unlockedIds, setUnlockedIds] = useState<string[]>([]);

  const load = useCallback(async () => {
    const ids = await getUnlockedBadges();
    setUnlockedIds(ids);
  }, []);

  useEffect(() => {
    load();
  }, [refreshKey]);

  const unlocked = ALL_BADGES.filter((b) => unlockedIds.includes(b.id));
  const locked = ALL_BADGES.filter((b) => !unlockedIds.includes(b.id));

  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <View style={styles.container}>
      <Text style={styles.sectionLabel}>BADGE · {unlocked.length} DI {ALL_BADGES.length}</Text>

      {unlocked.length > 0 && (
        <>
          <View style={styles.badgesGrid}>
            {unlocked.map((badge) => (
              <BadgeCard key={badge.id} badge={badge} unlocked colors={colors} />
            ))}
          </View>
        </>
      )}

      {locked.length > 0 && (
        <>
          {unlocked.length > 0 && <Text style={styles.subLabel}>DA CONQUISTARE</Text>}
          <View style={styles.badgesGrid}>
            {locked.map((badge) => (
              <BadgeCard key={badge.id} badge={badge} unlocked={false} colors={colors} />
            ))}
          </View>
        </>
      )}
    </View>
  );
}

function BadgeCard({
  badge,
  unlocked,
  colors,
}: {
  badge: BadgeDef;
  unlocked: boolean;
  colors: ReturnType<typeof useTheme>['colors'];
}) {
  return (
    <View
      style={[
        badgeCardStyles.badgeCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
      accessible
      accessibilityLabel={`Badge ${badge.name}${unlocked ? '' : ', da conquistare'}: ${badge.description}`}
    >
      <BadgeSign id={badge.id} size={52} locked={!unlocked} />
      <Text style={[badgeCardStyles.badgeName, { color: unlocked ? colors.textPrimary : colors.textMuted }]}>{badge.name}</Text>
      <Text style={[badgeCardStyles.badgeDesc, { color: colors.textDim }]}>{badge.description}</Text>
    </View>
  );
}

const badgeCardStyles = StyleSheet.create({
  badgeCard: {
    width: '47%',
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    gap: 6,
  },
  badgeName: {
    textAlign: 'center',
    fontFamily: DISPLAY_FONT,
    fontSize: 15,
  },
  badgeDesc: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
});

function makeStyles(colors: ReturnType<typeof useTheme>['colors']) {
  return StyleSheet.create({
    container: {
      gap: spacing.lg,
      marginTop: spacing.lg,
    },
    title: {
      fontSize: 22,
      fontWeight: '500',
      color: colors.textPrimary,
      lineHeight: 32,
    },
    sectionLabel: {
      fontSize: 12,
      fontWeight: '600',
      letterSpacing: 0.8,
      color: colors.textMuted,
    },
    subLabel: {
      fontSize: 11,
      fontWeight: '600',
      letterSpacing: 0.8,
      color: colors.textDim,
      marginBottom: -spacing.sm,
    },
    badgesGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.md,
    },
  });
}
