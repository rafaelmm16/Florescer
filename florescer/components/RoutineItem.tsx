import React, { useRef } from 'react';
import {
  View,
  StyleSheet,
  Alert,
  Pressable,
  Animated,
  TouchableOpacity,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}
import { Text } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Routine } from '../types/routine';
import { useTheme } from './ThemeContext';
import GlassCard from './GlassCard';
import { MicroPetalBadge, TenDotMeter } from './BloomArtwork';
import { fontFamily } from '../constants/typography';
import { triggerLightHaptic, triggerSuccessHaptic, triggerWarningHaptic } from '../utils/haptics';
import { playZenChime } from '../utils/sound';
import { getCategoryById } from '../constants/categories';

interface RoutineItemProps {
  routine: Routine;
  onUpdate: (routine: Routine) => void;
  onDelete: (id: string) => void;
  onOpenTimer?: (routine: Routine) => void;
  onOpenJournal?: (routine: Routine) => void;
  drag?: () => void;
  isActive?: boolean;
  isExpanded: boolean;
  onExpandToggle: () => void;
  index: number;
}

export default function RoutineItem({
  routine,
  onUpdate,
  onDelete,
  onOpenTimer,
  onOpenJournal,
  drag,
  isActive = false,
  isExpanded,
  onExpandToggle,
}: RoutineItemProps) {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  const category = getCategoryById(routine.category);
  const scaleValue = useRef(new Animated.Value(1)).current;
  const progressRatio = Math.min(1, Math.max(0, routine.progress / (routine.goal || 1)));

  const handlePressIn = () => {
    Animated.spring(scaleValue, {
      toValue: 0.985,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleValue, {
      toValue: 1,
      friction: 5,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };

  const handleToggleComplete = async () => {
    if (routine.isCompleted) {
      triggerLightHaptic();
      onUpdate({ ...routine, progress: 0, isCompleted: false });
    } else {
      triggerSuccessHaptic();
      await playZenChime();
      onUpdate({ ...routine, progress: routine.goal, isCompleted: true });
    }
  };

  const handleTogglePause = () => {
    triggerLightHaptic();
    onUpdate({ ...routine, isPaused: !routine.isPaused });
  };

  const handleEdit = () => {
    triggerLightHaptic();
    if (routine.isCompleted) return;
    router.push(`/routine/${routine.id}`);
  };

  const handleDeleteConfirmation = () => {
    triggerWarningHaptic();
    Alert.alert(
      'Excluir Hábito',
      `Deseja realmente remover "${routine.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Excluir', onPress: () => onDelete(routine.id), style: 'destructive' },
      ]
    );
  };

  const handleIncrement = async () => {
    if (routine.progress < routine.goal) {
      const newProgress = routine.progress + 1;
      const isNowCompleted = newProgress === routine.goal;
      if (isNowCompleted) {
        triggerSuccessHaptic();
        await playZenChime();
      } else {
        triggerLightHaptic();
      }
      onUpdate({ ...routine, progress: newProgress, isCompleted: isNowCompleted });
    }
  };

  const handleDecrement = () => {
    if (routine.progress > 0) {
      triggerLightHaptic();
      onUpdate({ ...routine, progress: routine.progress - 1, isCompleted: false });
    }
  };

  const isComplete = routine.isCompleted || routine.progress >= routine.goal;
  const currentStreak = routine.streak || 0;
  const isPaused = !!routine.isPaused;
  const notesCount = Array.isArray(routine.notes) ? routine.notes.length : 0;

  // Signature White <-> Obsidian Inversion on Expand
  const inverted = isExpanded;
  const titleColor = inverted ? '#FFFFFF' : theme.colors.onSurface;
  const mutedColor = inverted ? '#A8A6A2' : theme.colors.onSurfaceVariant;
  const pillBg = inverted
    ? 'rgba(255, 255, 255, 0.12)'
    : isDark
    ? 'rgba(255, 255, 255, 0.06)'
    : '#F2F2F2';

  return (
    <Pressable
      onPress={() => {
        triggerLightHaptic();
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        onExpandToggle();
      }}
      onLongPress={!routine.isCompleted ? drag : undefined}
      disabled={isActive}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[styles.pressable, isPaused && { opacity: 0.65 }]}
    >
      <Animated.View style={{ transform: [{ scale: scaleValue }] }}>
        <GlassCard
          borderRadius={24}
          inverted={inverted}
          style={[
            styles.cardContainer,
            isActive && styles.activeCard,
          ]}
        >
          <View style={styles.cardContent}>
            {/* Main Row */}
            <View style={styles.cardHeader}>
              {/* Micro Petal Badge (tap to quick-complete) */}
              <TouchableOpacity
                onPress={handleToggleComplete}
                activeOpacity={0.7}
                style={styles.petalTouchable}
                accessibilityLabel={isComplete ? 'Desmarcar hábito' : 'Concluir hábito'}
              >
                <MicroPetalBadge
                  active={inverted || isComplete}
                  isDark={isDark}
                  size={34}
                />
              </TouchableOpacity>

              {/* Title & Subtle Meta */}
              <View style={styles.textContainer}>
                <Text
                  style={[
                    styles.cardTitle,
                    {
                      color: titleColor,
                      textDecorationLine: isComplete ? 'line-through' : 'none',
                      opacity: isComplete && !inverted ? 0.7 : 1,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {routine.name}
                </Text>

                <View style={styles.metaRow}>
                  <Text style={[styles.metaText, { color: mutedColor }]}>
                    {category.name.split('&')[0].trim()}
                  </Text>

                  {isPaused && (
                    <Text style={[styles.metaText, { color: mutedColor }]}>
                      {' · Pausado'}
                    </Text>
                  )}

                  {!isPaused && currentStreak > 0 && (
                    <Text style={[styles.streakText, { color: '#E85D22' }]}>
                      {` · ${currentStreak}d`}
                    </Text>
                  )}

                  {routine.reminderTime && (
                    <Text style={[styles.metaText, { color: mutedColor }]}>
                      {` · ${routine.reminderTime}`}
                    </Text>
                  )}

                  {notesCount > 0 && (
                    <Text style={[styles.metaText, { color: mutedColor }]}>
                      {` · ${notesCount} nota${notesCount > 1 ? 's' : ''}`}
                    </Text>
                  )}
                </View>
              </View>

              {/* Right Quick Counter / Check Pill */}
              <TouchableOpacity
                onPress={routine.goal > 1 && !isComplete ? handleIncrement : handleToggleComplete}
                activeOpacity={0.75}
                style={[
                  styles.countPill,
                  {
                    backgroundColor: isComplete
                      ? '#E85D22'
                      : pillBg,
                  },
                ]}
              >
                {routine.goal === 1 ? (
                  <Ionicons
                    name={isComplete ? 'checkmark' : 'ellipse-outline'}
                    size={16}
                    color={isComplete ? '#FFFFFF' : mutedColor}
                  />
                ) : (
                  <Text
                    style={[
                      styles.countText,
                      { color: isComplete ? '#FFFFFF' : titleColor },
                    ]}
                  >
                    {routine.progress}/{routine.goal}
                  </Text>
                )}
              </TouchableOpacity>

              <Ionicons
                name={isExpanded ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={mutedColor}
                style={styles.chevron}
              />
            </View>

            {/* Signature 10-Dot Horizontal Meter */}
            <View style={styles.meterFooter}>
              <TenDotMeter
                ratio={progressRatio}
                inverted={inverted}
                isDark={isDark}
              />
              <Text style={[styles.meterPercent, { color: mutedColor }]}>
                {Math.round(progressRatio * 100)}%
              </Text>
            </View>

            {/* Expanded Toolbar (Inside Obsidian Surface) */}
            {isExpanded && (
              <View style={styles.expandedToolbar}>
                {!routine.isCompleted ? (
                  <>
                    <View style={styles.quickCounterRow}>
                      <TouchableOpacity
                        onPress={handleDecrement}
                        style={styles.darkPillBtn}
                      >
                        <Ionicons name="remove" size={16} color="#FFFFFF" />
                      </TouchableOpacity>

                      <Text style={styles.counterLabel}>
                        {routine.progress} de {routine.goal}
                      </Text>

                      <TouchableOpacity
                        onPress={handleIncrement}
                        style={styles.darkPillBtn}
                      >
                        <Ionicons name="add" size={16} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.actionIconsRow}>
                      {onOpenTimer && (
                        <TouchableOpacity
                          onPress={() => onOpenTimer(routine)}
                          style={[styles.darkPillBtn, styles.solarPillBtn]}
                          accessibilityLabel="Abrir Timer"
                        >
                          <Ionicons name="timer-outline" size={16} color="#FFFFFF" />
                        </TouchableOpacity>
                      )}

                      {onOpenJournal && (
                        <TouchableOpacity
                          onPress={() => onOpenJournal(routine)}
                          style={styles.darkPillBtn}
                          accessibilityLabel="Diário de reflexão"
                        >
                          <Ionicons name="book-outline" size={15} color="#FFFFFF" />
                        </TouchableOpacity>
                      )}

                      <TouchableOpacity
                        onPress={handleTogglePause}
                        style={styles.darkPillBtn}
                        accessibilityLabel={isPaused ? 'Retomar Hábito' : 'Pausar Hábito'}
                      >
                        <Ionicons
                          name={isPaused ? 'play-outline' : 'pause-outline'}
                          size={15}
                          color="#A8A6A2"
                        />
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={handleEdit}
                        style={styles.darkPillBtn}
                        accessibilityLabel="Editar Hábito"
                      >
                        <Ionicons name="pencil-outline" size={15} color="#A8A6A2" />
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={handleDeleteConfirmation}
                        style={styles.darkPillBtn}
                        accessibilityLabel="Excluir Hábito"
                      >
                        <Ionicons name="trash-outline" size={15} color="#FFB067" />
                      </TouchableOpacity>
                    </View>
                  </>
                ) : (
                  <View style={styles.completedToolbarRow}>
                    <Text style={styles.completedStatusText}>
                      Pétala aberta hoje
                    </Text>

                    <View style={styles.actionIconsRow}>
                      {onOpenJournal && (
                        <TouchableOpacity
                          onPress={() => onOpenJournal(routine)}
                          style={styles.darkPillBtn}
                          accessibilityLabel="Diário de reflexão"
                        >
                          <Ionicons name="book-outline" size={15} color="#FFFFFF" />
                        </TouchableOpacity>
                      )}

                      <TouchableOpacity
                        onPress={handleDeleteConfirmation}
                        style={styles.darkPillBtn}
                        accessibilityLabel="Excluir Hábito"
                      >
                        <Ionicons name="trash-outline" size={15} color="#FFB067" />
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            )}
          </View>
        </GlassCard>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    marginVertical: 5,
  },
  cardContainer: {
    width: '100%',
  },
  activeCard: {
    transform: [{ scale: 1.015 }],
  },
  cardContent: {
    paddingVertical: 15,
    paddingHorizontal: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  petalTouchable: {
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  cardTitle: {
    fontFamily: fontFamily.medium,
    fontSize: 15,
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  metaText: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
  },
  streakText: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
  },
  countPill: {
    minWidth: 34,
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  countText: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  chevron: {
    marginLeft: 8,
  },
  meterFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingLeft: 46,
  },
  meterPercent: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  expandedToolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.10)',
  },
  quickCounterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  counterLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    color: '#FFFFFF',
    paddingHorizontal: 2,
    fontVariant: ['tabular-nums'],
  },
  darkPillBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  solarPillBtn: {
    backgroundColor: '#E85D22',
  },
  actionIconsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  completedToolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  completedStatusText: {
    fontFamily: fontFamily.medium,
    fontSize: 13,
    color: '#FFB067',
  },
});
