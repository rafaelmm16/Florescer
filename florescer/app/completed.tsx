import React, { useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, Text, TouchableOpacity, Share, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoutineStore } from '../store/useRoutineStore';
import RoutineItem from '../components/RoutineItem';
import Header from '../components/Header';
import { useTheme } from '../components/ThemeContext';
import GlassCard from '../components/GlassCard';
import GlassBackground from '../components/GlassBackground';
import { HalftoneBloom, MicroPetalBadge, TenDotMeter } from '../components/BloomArtwork';
import ConsistencyHeatmap from '../components/ConsistencyHeatmap';
import AchievementsGrid from '../components/AchievementsGrid';
import HabitNoteModal from '../components/HabitNoteModal';
import { HABIT_CATEGORIES } from '../constants/categories';
import { fontFamily } from '../constants/typography';
import { triggerLightHaptic, triggerSuccessHaptic } from '../utils/haptics';
import { getTodayDateString } from '../utils/streak';
import { Routine } from '../types/routine';

export default function CompletedScreen() {
  const { theme, isDark } = useTheme();
  const { routines, loadRoutines, updateRoutine, deleteRoutine } = useRoutineStore();

  const [expandedRoutines, setExpandedRoutines] = useState<Set<string>>(new Set());
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const [journalRoutine, setJournalRoutine] = useState<Routine | null>(null);

  const completedRoutines = routines.filter((r) => r.isCompleted);

  useFocusEffect(
    useCallback(() => {
      loadRoutines();
    }, [])
  );

  const highestStreak = Math.max(
    0,
    ...routines.map((r) => Math.max(r.streak || 0, r.bestStreak || 0))
  );

  const totalCompletions = routines.reduce(
    (acc, r) =>
      acc + (Array.isArray(r.completedDates) ? r.completedDates.length : r.isCompleted ? 1 : 0),
    0
  );

  const completionRate =
    routines.length > 0
      ? Math.round((completedRoutines.length / routines.length) * 100)
      : 0;

  // Consistency score out of 10 (Mindset score style)
  const mindsetScore =
    routines.length > 0
      ? Math.min(10, Math.round(((completionRate / 10) * 0.75 + Math.min(highestStreak, 10) * 0.25) * 10) / 10)
      : 0;

  const bloomPetals4 = Math.min(4, Math.max(mindsetScore > 0 ? 1 : 0, Math.round((mindsetScore / 10) * 4)));

  const toggleExpand = (id: string) => {
    triggerLightHaptic();
    setExpandedRoutines((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSaveNote = async (routineId: string, text: string) => {
    const target = routines.find((r) => r.id === routineId);
    if (!target) return;

    const newNote = {
      id: Date.now().toString(),
      date: getTodayDateString(),
      text,
    };

    const updatedNotes = [...(target.notes || []), newNote];
    await updateRoutine({
      ...target,
      notes: updatedNotes,
    });
  };

  const handleShareAchievements = async () => {
    triggerLightHaptic();
    try {
      await Share.share({
        title: 'Meus Insights no Florescer',
        message: `Florescer | Pontuação de constância: ${mindsetScore.toFixed(1)} de 10\nRecorde de ofensiva: ${highestStreak} dias\nTotal de conclusões: ${totalCompletions}\nProgresso de hoje: ${completionRate}%`,
      });
      triggerSuccessHaptic();
    } catch {}
  };

  // Category scores (out of 10) for expandable rows
  const categoryScores = HABIT_CATEGORIES.map((cat) => {
    const items = routines.filter((r) => r.category === cat.id);
    const done = items.filter((r) => r.isCompleted).length;
    const score = items.length > 0 ? Math.round((done / items.length) * 10) : 0;
    return {
      ...cat,
      count: items.length,
      done,
      score,
    };
  }).filter((c) => c.count > 0);

  return (
    <GlassBackground>
      <SafeAreaView style={styles.safeArea}>
        <Header
          title="Insights"
          subtitle="Constância & Evolução"
          right={
            <TouchableOpacity
              onPress={handleShareAchievements}
              activeOpacity={0.75}
              style={[
                styles.circleShareBtn,
                {
                  backgroundColor: isDark ? '#161513' : '#FFFFFF',
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                  borderWidth: isDark ? 1 : 0,
                },
              ]}
              accessibilityLabel="Compartilhar resultados"
            >
              <Ionicons
                name="share-outline"
                size={18}
                color={theme.colors.onSurface}
              />
            </TouchableOpacity>
          }
        />

        <FlatList
          data={completedRoutines}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item, index }) => (
            <RoutineItem
              routine={item}
              onUpdate={updateRoutine}
              onDelete={deleteRoutine}
              isExpanded={expandedRoutines.has(item.id)}
              onExpandToggle={() => toggleExpand(item.id)}
              onOpenJournal={(r) => setJournalRoutine(r)}
              index={index}
            />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View>
              {/* Asymmetric Split Hero — Mindset Scores */}
              <View style={styles.heroSplit}>
                <View style={styles.heroLeft}>
                  <Text style={[styles.heroCaption, { color: theme.colors.onSurface }]}>
                    Índice de constância
                  </Text>
                  <Text style={[styles.heroScore, { color: theme.colors.onSurface }]}>
                    {mindsetScore.toFixed(1)}
                  </Text>
                  <Text style={[styles.heroSub, { color: theme.colors.onSurfaceVariant }]}>
                    de 10
                  </Text>
                </View>

                <HalftoneBloom
                  totalPetals={4}
                  openedPetals={bloomPetals4}
                  size={136}
                  isDark={isDark}
                />
              </View>

              {/* Compact 3-Metric Pills */}
              <View style={styles.statsRow}>
                <GlassCard borderRadius={20} style={styles.statCard}>
                  <View style={styles.statContent}>
                    <Text style={[styles.statValue, { color: '#E85D22' }]}>
                      {highestStreak}d
                    </Text>
                    <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                      Recorde
                    </Text>
                  </View>
                </GlassCard>

                <GlassCard borderRadius={20} style={styles.statCard}>
                  <View style={styles.statContent}>
                    <Text style={[styles.statValue, { color: theme.colors.onSurface }]}>
                      {totalCompletions}
                    </Text>
                    <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                      Conclusões
                    </Text>
                  </View>
                </GlassCard>

                <GlassCard borderRadius={20} style={styles.statCard}>
                  <View style={styles.statContent}>
                    <Text style={[styles.statValue, { color: theme.colors.onSurface }]}>
                      {completionRate}%
                    </Text>
                    <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                      Hoje
                    </Text>
                  </View>
                </GlassCard>
              </View>

              {/* Expandable Category Score Rows (White ↔ Obsidian Inversion) */}
              {categoryScores.length > 0 && (
                <View style={styles.sectionBlock}>
                  <Text style={[styles.sectionTitle, { color: theme.colors.onSurfaceVariant }]}>
                    Dimensões da Rotina
                  </Text>
                  <View style={styles.scoreList}>
                    {categoryScores.map((cat) => {
                      const isOpen = expandedCategory === cat.id;
                      return (
                        <TouchableOpacity
                          key={cat.id}
                          activeOpacity={0.85}
                          onPress={() => {
                            triggerLightHaptic();
                            setExpandedCategory(isOpen ? null : cat.id);
                          }}
                        >
                          <GlassCard borderRadius={24} inverted={isOpen}>
                            <View style={styles.scoreRowInner}>
                              <View style={styles.scoreRowTop}>
                                <MicroPetalBadge active={isOpen || cat.score >= 7} isDark={isDark} size={28} />
                                <Text
                                  style={[
                                    styles.scoreRowLabel,
                                    { color: isOpen ? '#FFFFFF' : theme.colors.onSurface },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {cat.name.split('&')[0].trim()}
                                </Text>
                                <TenDotMeter
                                  ratio={cat.score / 10}
                                  inverted={isOpen}
                                  isDark={isDark}
                                />
                                <Text
                                  style={[
                                    styles.scoreRowNum,
                                    { color: isOpen ? '#FFFFFF' : theme.colors.onSurface },
                                  ]}
                                >
                                  {cat.score}
                                </Text>
                                <Ionicons
                                  name={isOpen ? 'chevron-up' : 'chevron-down'}
                                  size={15}
                                  color={isOpen ? '#A8A6A2' : theme.colors.onSurfaceVariant}
                                />
                              </View>

                              {isOpen && (
                                <Text style={styles.scoreRowDesc}>
                                  {cat.done} de {cat.count}{' '}
                                  {cat.count === 1 ? 'hábito concluído' : 'hábitos concluídos'} hoje nesta dimensão. Manter consistência diária fortalece esse pilar.
                                </Text>
                              )}
                            </View>
                          </GlassCard>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Consistency Heatmap */}
              <ConsistencyHeatmap routines={routines} />

              {/* Achievements Grid */}
              <AchievementsGrid routines={routines} />

              {completedRoutines.length > 0 && (
                <Text style={[styles.sectionTitle, { color: theme.colors.onSurfaceVariant }]}>
                  Concluídos Hoje
                </Text>
              )}
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <GlassCard borderRadius={24} style={styles.emptyCard}>
                <View style={styles.emptyCardContent}>
                  <HalftoneBloom totalPetals={4} openedPetals={1} size={84} isDark={isDark} />
                  <Text style={[styles.emptyTitle, { color: theme.colors.onSurface }]}>
                    Nenhuma pétala aberta hoje
                  </Text>
                  <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
                    Conclua seus hábitos na tela inicial para ver sua evolução aparecer aqui.
                  </Text>
                </View>
              </GlassCard>
            </View>
          }
        />

        <HabitNoteModal
          visible={!!journalRoutine}
          routine={journalRoutine}
          onClose={() => setJournalRoutine(null)}
          onSaveNote={handleSaveNote}
        />
      </SafeAreaView>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  list: {
    paddingHorizontal: 22,
    paddingTop: 4,
    paddingBottom: 126,
  },
  circleShareBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#090807',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
      },
      android: { elevation: 2 },
      web: { boxShadow: '0 2px 8px rgba(9, 8, 7, 0.06)' } as any,
    }),
  },
  heroSplit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 4,
    marginBottom: 14,
  },
  heroLeft: {
    flex: 1,
  },
  heroCaption: {
    fontFamily: fontFamily.medium,
    fontSize: 13,
    marginBottom: 2,
  },
  heroScore: {
    fontFamily: fontFamily.medium,
    fontSize: 56,
    lineHeight: 62,
    letterSpacing: -1.8,
    fontVariant: ['tabular-nums'],
  },
  heroSub: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
  },
  statContent: {
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 6,
  },
  statValue: {
    fontFamily: fontFamily.medium,
    fontSize: 20,
    letterSpacing: -0.4,
    marginBottom: 2,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
  },
  sectionBlock: {
    marginBottom: 18,
  },
  sectionTitle: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    letterSpacing: 0.2,
    marginBottom: 10,
    marginTop: 4,
  },
  scoreList: {
    gap: 8,
  },
  scoreRowInner: {
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  scoreRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  scoreRowLabel: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: 14,
    letterSpacing: -0.1,
  },
  scoreRowNum: {
    fontFamily: fontFamily.medium,
    fontSize: 13,
    width: 20,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  scoreRowDesc: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
    color: '#A8A6A2',
    marginTop: 12,
    paddingLeft: 38,
  },
  emptyContainer: {
    marginTop: 12,
    alignItems: 'center',
  },
  emptyCard: {
    width: '100%',
  },
  emptyCardContent: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontFamily: fontFamily.medium,
    fontSize: 17,
    marginTop: 10,
    marginBottom: 6,
    textAlign: 'center',
  },
  emptyText: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: 12,
  },
});
