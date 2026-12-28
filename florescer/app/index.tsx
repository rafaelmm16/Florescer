import React, { useState, useCallback, useRef, useEffect } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import DraggableFlatList, { RenderItemParams } from 'react-native-draggable-flatlist';
import { Routine } from '../types/routine';
import { useRoutineStore } from '../store/useRoutineStore';
import { useRaidStore } from '../store/useRaidStore';
import RoutineItem from '../components/RoutineItem';
import Header from '../components/Header';
import { useTheme } from '../components/ThemeContext';
import NewRoutineButton from '../components/NewRoutineButton';
import GlassCard from '../components/GlassCard';
import GlassBackground from '../components/GlassBackground';
import { HalftoneBloom } from '../components/BloomArtwork';
import { HABIT_CATEGORIES } from '../constants/categories';
import { fontFamily } from '../constants/typography';
import HabitTimerModal from '../components/HabitTimerModal';
import HabitNoteModal from '../components/HabitNoteModal';
import { triggerLightHaptic } from '../utils/haptics';
import { getTodayDateString } from '../utils/streak';

export default function HomeScreen() {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  const { routines, loadRoutines, updateRoutine, deleteRoutine, reorderRoutines } = useRoutineStore();
  const lastRaidAttack = useRaidStore((s) => s.lastAttack);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showOtherDays, setShowOtherDays] = useState<boolean>(false);
  const [expandedRoutines, setExpandedRoutines] = useState<Set<string>>(new Set());

  // Undo toast state
  const [undoToast, setUndoToast] = useState<{ routine: Routine; prevProgress: number } | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Modals state
  const [timerRoutine, setTimerRoutine] = useState<Routine | null>(null);
  const [journalRoutine, setJournalRoutine] = useState<Routine | null>(null);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadRoutines();
    }, [])
  );

  const todayDayOfWeek = new Date().getDay();
  const isScheduledToday = (r: Routine) =>
    !Array.isArray(r.days) || r.days.length === 0 || r.days.includes(todayDayOfWeek);

  const todayRoutines = routines.filter((r) => !r.isPaused && isScheduledToday(r));
  const activeRoutines = todayRoutines.filter((r) => !r.isCompleted);
  const otherOrPausedRoutines = routines.filter(
    (r) => !r.isCompleted && (r.isPaused || !isScheduledToday(r))
  );
  const completedCount = todayRoutines.filter((r) => r.isCompleted).length;

  const filteredRoutines = activeRoutines.filter((r) => {
    if (selectedCategory === 'all') return true;
    return r.category === selectedCategory;
  });

  const toggleExpandRoutine = (id: string) => {
    setExpandedRoutines((currentExpanded) => {
      const newExpanded = new Set(currentExpanded);
      if (newExpanded.has(id)) {
        newExpanded.delete(id);
      } else {
        newExpanded.add(id);
      }
      return newExpanded;
    });
  };

  const handleUpdateRoutine = async (updatedRoutine: Routine) => {
    const prev = routines.find((r) => r.id === updatedRoutine.id);
    await updateRoutine(updatedRoutine);

    // Show undo toast when a routine transitions to completed
    if (updatedRoutine.isCompleted && prev && !prev.isCompleted) {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      setUndoToast({ routine: updatedRoutine, prevProgress: prev.progress });
      undoTimerRef.current = setTimeout(() => {
        setUndoToast(null);
      }, 4200);
    }
  };

  const handleUndoComplete = async () => {
    if (!undoToast) return;
    triggerLightHaptic();
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    const { routine, prevProgress } = undoToast;
    setUndoToast(null);
    await updateRoutine({
      ...routine,
      progress: prevProgress,
      isCompleted: false,
    });
  };

  const handleDeleteRoutine = async (id: string) => {
    await deleteRoutine(id);
  };

  const handleDragEnd = async ({ data }: { data: Routine[] }) => {
    const unlistedRoutines = routines.filter(
      (r) => r.isCompleted || r.isPaused || !data.some((d) => d.id === r.id)
    );
    await reorderRoutines([...data, ...unlistedRoutines]);
  };

  const handleTimerComplete = async (routine: Routine) => {
    const newProgress = Math.min(routine.progress + 1, routine.goal);
    const isNowCompleted = newProgress === routine.goal;
    await updateRoutine({
      ...routine,
      progress: newProgress,
      isCompleted: isNowCompleted,
    });
    setTimerRoutine(null);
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

  const renderItem = useCallback(
    ({ item, drag, isActive }: RenderItemParams<Routine>) => {
      return (
        <RoutineItem
          routine={item}
          onUpdate={handleUpdateRoutine}
          onDelete={handleDeleteRoutine}
          onOpenTimer={(r) => setTimerRoutine(r)}
          onOpenJournal={(r) => setJournalRoutine(r)}
          drag={drag}
          isActive={isActive}
          isExpanded={expandedRoutines.has(item.id)}
          onExpandToggle={() => toggleExpandRoutine(item.id)}
          index={filteredRoutines.findIndex((r) => r.id === item.id)}
        />
      );
    },
    [expandedRoutines, filteredRoutines]
  );

  const today = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  const formattedDate = today.charAt(0).toUpperCase() + today.slice(1);
  const maxStreak = Math.max(0, ...routines.map((r) => r.streak || 0));
  const totalTodayCount = todayRoutines.length;
  const totalPetals = Math.max(6, Math.min(12, totalTodayCount || 8));
  const openedPetals =
    totalTodayCount > 0
      ? Math.round((completedCount / totalTodayCount) * totalPetals)
      : 0;
  const progressPercent =
    totalTodayCount > 0 ? Math.round((completedCount / totalTodayCount) * 100) : 0;

  return (
    <GlassBackground>
      <SafeAreaView style={styles.safeArea}>
        <Header
          title="Florescer"
          subtitle={formattedDate}
          right={
            <View
              style={[
                styles.petalStatusPill,
                {
                  backgroundColor: isDark ? '#161513' : '#FFFFFF',
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                  borderWidth: isDark ? 1 : 0,
                },
              ]}
            >
              <View
                style={[
                  styles.petalStatusDot,
                  { backgroundColor: completedCount > 0 ? '#E85D22' : '#B2B0AE' },
                ]}
              />
              <Text style={[styles.petalStatusText, { color: theme.colors.onSurface }]}>
                {completedCount} de {totalTodayCount} pétalas
              </Text>
            </View>
          }
        />

        {/* Hero Bloom Overview — Asymmetric Editorial Split */}
        {routines.length > 0 && (
          <View style={styles.heroWrapper}>
            <View style={styles.heroSplit}>
              <View style={styles.heroLeft}>
                <Text style={[styles.heroCaption, { color: theme.colors.onSurface }]}>
                  Ritmo de hoje
                </Text>
                <Text style={[styles.heroMetric, { color: theme.colors.onSurface }]}>
                  {progressPercent}%
                </Text>
                <Text style={[styles.heroSubcaption, { color: theme.colors.onSurfaceVariant }]}>
                  {activeRoutines.length === 0
                    ? 'Todas as pétalas abertas'
                    : `${activeRoutines.length} ${activeRoutines.length === 1 ? 'hábito restante' : 'hábitos restantes'}`}
                </Text>
                {maxStreak > 0 && (
                  <View style={styles.heroStreakRow}>
                    <View style={styles.heroStreakDot} />
                    <Text style={[styles.heroStreakText, { color: theme.colors.onSurfaceVariant }]}>
                      Ofensiva de {maxStreak} {maxStreak === 1 ? 'dia' : 'dias'}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.heroRight}>
                <HalftoneBloom
                  totalPetals={totalPetals}
                  openedPetals={openedPetals}
                  size={128}
                  isDark={isDark}
                />
              </View>
            </View>
          </View>
        )}

        {/* Full-Pill Category Filter Chips (White ↔ Obsidian Inversion) */}
        {routines.length > 0 && (
          <View style={styles.categoryFilterWrapper}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryFilterScroll}
            >
              <TouchableOpacity
                onPress={() => {
                  triggerLightHaptic();
                  setSelectedCategory('all');
                }}
                activeOpacity={0.8}
                style={[
                  styles.filterChip,
                  selectedCategory === 'all'
                    ? { backgroundColor: isDark ? '#F5F4F2' : '#090807' }
                    : {
                        backgroundColor: isDark ? '#161513' : '#FFFFFF',
                        borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'transparent',
                        borderWidth: isDark ? 1 : 0,
                      },
                ]}
              >
                {selectedCategory === 'all' && <View style={styles.chipActiveDot} />}
                <Text
                  style={[
                    styles.filterChipText,
                    {
                      color:
                        selectedCategory === 'all'
                          ? isDark
                            ? '#090807'
                            : '#FFFFFF'
                          : theme.colors.onSurface,
                      fontFamily:
                        selectedCategory === 'all' ? fontFamily.medium : fontFamily.regular,
                    },
                  ]}
                >
                  Todos ({activeRoutines.length})
                </Text>
              </TouchableOpacity>

              {HABIT_CATEGORIES.map((cat) => {
                const count = activeRoutines.filter((r) => r.category === cat.id).length;
                const isSelected = selectedCategory === cat.id;

                return (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => {
                      triggerLightHaptic();
                      setSelectedCategory(cat.id);
                    }}
                    activeOpacity={0.8}
                    style={[
                      styles.filterChip,
                      isSelected
                        ? { backgroundColor: isDark ? '#F5F4F2' : '#090807' }
                        : {
                            backgroundColor: isDark ? '#161513' : '#FFFFFF',
                            borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'transparent',
                            borderWidth: isDark ? 1 : 0,
                          },
                    ]}
                  >
                    {isSelected && <View style={styles.chipActiveDot} />}
                    <Text
                      style={[
                        styles.filterChipText,
                        {
                          color: isSelected
                            ? isDark
                              ? '#090807'
                              : '#FFFFFF'
                            : theme.colors.onSurface,
                          fontFamily: isSelected ? fontFamily.medium : fontFamily.regular,
                        },
                      ]}
                    >
                      {cat.name.split(' ')[0]} {count > 0 ? `(${count})` : ''}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        <DraggableFlatList
          data={filteredRoutines}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          onDragEnd={handleDragEnd}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            otherOrPausedRoutines.length > 0 ? (
              <View style={styles.otherSection}>
                <TouchableOpacity
                  onPress={() => {
                    triggerLightHaptic();
                    setShowOtherDays((prev) => !prev);
                  }}
                  activeOpacity={0.75}
                  style={styles.otherHeader}
                >
                  <Text style={[styles.otherTitle, { color: theme.colors.onSurfaceVariant }]}>
                    Outros dias & Pausados ({otherOrPausedRoutines.length})
                  </Text>
                  <Ionicons
                    name={showOtherDays ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={theme.colors.onSurfaceVariant}
                  />
                </TouchableOpacity>

                {showOtherDays &&
                  otherOrPausedRoutines.map((item, idx) => (
                    <RoutineItem
                      key={item.id}
                      routine={item}
                      onUpdate={handleUpdateRoutine}
                      onDelete={handleDeleteRoutine}
                      onOpenTimer={(r) => setTimerRoutine(r)}
                      onOpenJournal={(r) => setJournalRoutine(r)}
                      isExpanded={expandedRoutines.has(item.id)}
                      onExpandToggle={() => toggleExpandRoutine(item.id)}
                      index={idx}
                    />
                  ))}
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <GlassCard borderRadius={26} style={styles.emptyCard}>
                <View style={styles.emptyCardContent}>
                  <View style={styles.emptyBloomWrap}>
                    <HalftoneBloom
                      totalPetals={12}
                      openedPetals={routines.length > 0 && selectedCategory === 'all' ? 12 : 4}
                      size={116}
                      isDark={isDark}
                    />
                  </View>

                  {routines.length > 0 ? (
                    <>
                      <Text style={[styles.emptyTitle, { color: theme.colors.onSurface }]}>
                        {selectedCategory !== 'all'
                          ? 'Nenhum hábito nesta categoria'
                          : 'Todas as pétalas abertas hoje'}
                      </Text>
                      <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
                        {selectedCategory !== 'all'
                          ? 'Mude o filtro ou crie um novo hábito para esta categoria.'
                          : 'Você concluiu todos os seus hábitos de hoje. Aproveite a sensação de equilíbrio.'}
                      </Text>

                      <TouchableOpacity
                        onPress={() =>
                          selectedCategory !== 'all'
                            ? setSelectedCategory('all')
                            : router.push('/completed')
                        }
                        activeOpacity={0.85}
                        style={[
                          styles.emptyButton,
                          { backgroundColor: isDark ? '#F5F4F2' : '#090807' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.emptyButtonText,
                            { color: isDark ? '#090807' : '#FFFFFF' },
                          ]}
                        >
                          {selectedCategory !== 'all' ? 'Ver Todos' : 'Ver Insights'}
                        </Text>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <>
                      <Text style={[styles.emptyTitle, { color: theme.colors.onSurface }]}>
                        Comece a florescer
                      </Text>
                      <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
                        Cada hábito concluído abre uma pétala. Crie seu primeiro ritual diário.
                      </Text>

                      <TouchableOpacity
                        onPress={() => router.push('/new')}
                        activeOpacity={0.85}
                        style={[
                          styles.emptyButton,
                          { backgroundColor: isDark ? '#F5F4F2' : '#090807' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.emptyButtonText,
                            { color: isDark ? '#090807' : '#FFFFFF' },
                          ]}
                        >
                          Criar primeiro hábito
                        </Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              </GlassCard>
            </View>
          }
        />

        {undoToast && (
          <View style={styles.toastWrapper} pointerEvents="box-none">
            <View style={styles.toastCapsule}>
              <View style={styles.toastDot} />
              <Text style={styles.toastText} numberOfLines={1}>
                {lastRaidAttack?.applied
                  ? `${lastRaidAttack.isCrit ? 'CRÍTICO ' : ''}-${lastRaidAttack.damage} HP no Boss · ${undoToast.routine.name}`
                  : `Pétala aberta · ${undoToast.routine.name}`}
              </Text>
              <TouchableOpacity onPress={handleUndoComplete} activeOpacity={0.8} style={styles.toastUndoBtn}>
                <Text style={styles.toastUndoText}>Desfazer</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <NewRoutineButton />

        <HabitTimerModal
          visible={!!timerRoutine}
          routine={timerRoutine}
          onClose={() => setTimerRoutine(null)}
          onTimerComplete={handleTimerComplete}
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
    paddingBottom: 132,
  },
  petalStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 9999,
    gap: 7,
    ...Platform.select({
      ios: {
        shadowColor: '#090807',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 1.5,
      },
      web: {
        boxShadow: '0 2px 8px rgba(9, 8, 7, 0.05)',
      } as any,
    }),
  },
  petalStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  petalStatusText: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
  },
  heroWrapper: {
    paddingHorizontal: 24,
    paddingTop: 2,
    paddingBottom: 12,
  },
  heroSplit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroLeft: {
    flex: 1,
    paddingRight: 12,
  },
  heroCaption: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    marginBottom: 2,
  },
  heroMetric: {
    fontFamily: fontFamily.medium,
    fontSize: 48,
    lineHeight: 54,
    letterSpacing: -1.6,
    fontVariant: ['tabular-nums'],
  },
  heroSubcaption: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    marginTop: 2,
  },
  heroStreakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  heroStreakDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E85D22',
  },
  heroStreakText: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
  },
  heroRight: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryFilterWrapper: {
    marginBottom: 12,
  },
  categoryFilterScroll: {
    paddingHorizontal: 22,
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 9999,
    gap: 6,
    ...Platform.select({
      ios: {
        shadowColor: '#090807',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: {
        elevation: 1,
      },
      web: {
        boxShadow: '0 2px 6px rgba(9, 8, 7, 0.04)',
      } as any,
    }),
  },
  chipActiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E85D22',
  },
  filterChipText: {
    fontSize: 13,
  },
  emptyContainer: {
    marginTop: 14,
    alignItems: 'center',
  },
  emptyCard: {
    width: '100%',
  },
  emptyCardContent: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
  },
  emptyBloomWrap: {
    marginBottom: 14,
  },
  emptyTitle: {
    fontFamily: fontFamily.medium,
    fontSize: 20,
    letterSpacing: -0.4,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 22,
  },
  emptyButton: {
    paddingHorizontal: 26,
    paddingVertical: 14,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyButtonText: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
  },
  otherSection: {
    marginTop: 18,
  },
  otherHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  otherTitle: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    letterSpacing: 0.2,
  },
  toastWrapper: {
    position: 'absolute',
    left: 22,
    right: 22,
    bottom: Platform.OS === 'ios' ? 98 : 90,
    alignItems: 'center',
    zIndex: 95,
  },
  toastCapsule: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#090807',
    paddingVertical: 11,
    paddingLeft: 16,
    paddingRight: 10,
    borderRadius: 9999,
    gap: 8,
    maxWidth: 360,
    width: '100%',
    ...Platform.select({
      ios: {
        shadowColor: '#090807',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.24,
        shadowRadius: 18,
      },
      android: { elevation: 7 },
      web: { boxShadow: '0 8px 24px rgba(9, 8, 7, 0.24)' } as any,
    }),
  },
  toastDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#E85D22',
  },
  toastText: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontSize: 13,
    color: '#FFFFFF',
  },
  toastUndoBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
  },
  toastUndoText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 12,
    color: '#090807',
  },
});
