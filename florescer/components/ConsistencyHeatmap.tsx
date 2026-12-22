import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { Routine } from '../types/routine';
import { useTheme } from './ThemeContext';
import GlassCard from './GlassCard';
import { fontFamily } from '../constants/typography';
import { getFormattedDate } from '../utils/streak';

interface ConsistencyHeatmapProps {
  routines: Routine[];
}

const DAYS_TO_SHOW = 28; // 4 weeks

export default function ConsistencyHeatmap({ routines }: ConsistencyHeatmapProps) {
  const { theme, isDark } = useTheme();

  const completionCountMap: { [date: string]: number } = {};

  routines.forEach((routine) => {
    if (Array.isArray(routine.completedDates)) {
      routine.completedDates.forEach((dateStr) => {
        completionCountMap[dateStr] = (completionCountMap[dateStr] || 0) + 1;
      });
    } else if (routine.lastCompletedDate) {
      completionCountMap[routine.lastCompletedDate] =
        (completionCountMap[routine.lastCompletedDate] || 0) + 1;
    }
  });

  const today = new Date();
  const daysList: { dateStr: string; dayLabel: number; count: number }[] = [];

  for (let i = DAYS_TO_SHOW - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    const dateStr = getFormattedDate(d);
    daysList.push({
      dateStr,
      dayLabel: d.getDate(),
      count: completionCountMap[dateStr] || 0,
    });
  }

  // Solar-Orange & Obsidian intensity ramp
  const getCellColor = (count: number) => {
    if (count === 0) {
      return isDark ? '#22201D' : '#F2F2F2';
    }
    if (count === 1) {
      return isDark ? 'rgba(255, 176, 103, 0.35)' : '#FFE2C7';
    }
    if (count === 2) {
      return '#E85D22';
    }
    return isDark ? '#F5F4F2' : '#090807';
  };

  const getTextColor = (count: number) => {
    if (count === 0) return isDark ? '#6E6B66' : '#7A7772';
    if (count === 1) return isDark ? '#FFD8B5' : '#50261F';
    if (count === 2) return '#FFFFFF';
    return isDark ? '#090807' : '#FFFFFF';
  };

  const totalActiveDays = Object.keys(completionCountMap).length;

  return (
    <View style={styles.container}>
      <GlassCard borderRadius={24} style={styles.card}>
        <View style={styles.cardContent}>
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: theme.colors.onSurface }]}>
              Constância · 28 dias
            </Text>
            <Text style={[styles.subtext, { color: theme.colors.onSurfaceVariant }]}>
              {totalActiveDays} {totalActiveDays === 1 ? 'dia ativo' : 'dias ativos'}
            </Text>
          </View>

          <View style={styles.gridContainer}>
            {daysList.map((item) => {
              const bg = getCellColor(item.count);
              return (
                <View
                  key={item.dateStr}
                  style={[styles.cell, { backgroundColor: bg }]}
                >
                  <Text
                    style={[
                      styles.cellText,
                      {
                        color: getTextColor(item.count),
                        fontFamily: item.count > 0 ? fontFamily.semiBold : fontFamily.regular,
                      },
                    ]}
                  >
                    {item.dayLabel}
                  </Text>
                </View>
              );
            })}
          </View>

          <View style={styles.legendRow}>
            <Text style={[styles.legendLabel, { color: theme.colors.onSurfaceVariant }]}>Menos</Text>
            <View style={[styles.legendDot, { backgroundColor: isDark ? '#22201D' : '#F2F2F2' }]} />
            <View style={[styles.legendDot, { backgroundColor: '#FFE2C7' }]} />
            <View style={[styles.legendDot, { backgroundColor: '#E85D22' }]} />
            <View style={[styles.legendDot, { backgroundColor: isDark ? '#F5F4F2' : '#090807' }]} />
            <Text style={[styles.legendLabel, { color: theme.colors.onSurfaceVariant }]}>Mais</Text>
          </View>
        </View>
      </GlassCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  card: {
    width: '100%',
  },
  cardContent: {
    padding: 18,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    letterSpacing: -0.2,
  },
  subtext: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'space-between',
  },
  cell: {
    width: '12%',
    aspectRatio: 1,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellText: {
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    marginTop: 14,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  legendLabel: {
    fontFamily: fontFamily.regular,
    fontSize: 10,
  },
});
