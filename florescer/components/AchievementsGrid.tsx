import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { useTheme } from './ThemeContext';
import GlassCard from './GlassCard';
import { MicroPetalBadge, TenDotMeter } from './BloomArtwork';
import { fontFamily } from '../constants/typography';
import { computeAchievements } from '../constants/achievements';
import { Routine } from '../types/routine';

interface AchievementsGridProps {
  routines: Routine[];
}

export default function AchievementsGrid({ routines }: AchievementsGridProps) {
  const { theme, isDark } = useTheme();
  const achievements = computeAchievements(routines);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: theme.colors.onSurfaceVariant }]}>
          Conquistas
        </Text>
        <Text style={[styles.countBadge, { color: '#E85D22' }]}>
          {unlockedCount} de {achievements.length}
        </Text>
      </View>

      <View style={styles.grid}>
        {achievements.map((item) => {
          return (
            <GlassCard
              key={item.id}
              borderRadius={22}
              inverted={item.unlocked}
              style={[
                styles.badgeCard,
                !item.unlocked && { opacity: 0.78 },
              ]}
            >
              <View style={styles.cardContent}>
                <MicroPetalBadge active={item.unlocked} isDark={isDark} size={38} />

                <View style={styles.infoCol}>
                  <View style={styles.titleRow}>
                    <Text
                      style={[
                        styles.title,
                        { color: item.unlocked ? '#FFFFFF' : theme.colors.onSurface },
                      ]}
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={[
                        styles.progressText,
                        { color: item.unlocked ? '#FFB067' : theme.colors.onSurfaceVariant },
                      ]}
                    >
                      {item.progressText}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.description,
                      { color: item.unlocked ? '#A8A6A2' : theme.colors.onSurfaceVariant },
                    ]}
                    numberOfLines={2}
                  >
                    {item.description}
                  </Text>

                  <TenDotMeter
                    ratio={item.progressRatio}
                    inverted={item.unlocked}
                    isDark={isDark}
                  />
                </View>
              </View>
            </GlassCard>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    letterSpacing: 0.2,
  },
  countBadge: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
  },
  grid: {
    gap: 8,
  },
  badgeCard: {
    width: '100%',
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    gap: 12,
  },
  infoCol: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  title: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
  },
  description: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 8,
  },
  progressText: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
  },
});
