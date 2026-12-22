import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Modal, TouchableOpacity, Text, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Routine } from '../types/routine';
import { useTheme } from './ThemeContext';
import { DottedProgressRing } from './BloomArtwork';
import { fontFamily } from '../constants/typography';
import { triggerLightHaptic, triggerSuccessHaptic } from '../utils/haptics';
import { playZenChime } from '../utils/sound';

interface HabitTimerModalProps {
  visible: boolean;
  routine: Routine | null;
  onClose: () => void;
  onTimerComplete: (routine: Routine) => void;
}

const PRESET_MINUTES = [5, 10, 15, 25];

function formatMMSS(totalSec: number) {
  const clamped = Math.max(0, totalSec);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function HabitTimerModal({
  visible,
  routine,
  onClose,
  onTimerComplete,
}: HabitTimerModalProps) {
  const { theme, isDark } = useTheme();

  const [selectedMinutes, setSelectedMinutes] = useState(10);
  const [secondsRemaining, setSecondsRemaining] = useState(10 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef<any>(null);

  useEffect(() => {
    if (visible) {
      setSecondsRemaining(selectedMinutes * 60);
      setIsRunning(false);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
  }, [visible, selectedMinutes]);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(intervalRef.current);
            setIsRunning(false);
            handleFinish();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning]);

  const handleFinish = async () => {
    triggerSuccessHaptic();
    await playZenChime();
    if (routine) {
      onTimerComplete(routine);
    }
  };

  const handleTogglePlay = () => {
    triggerLightHaptic();
    setIsRunning((r) => !r);
  };

  const handleStep = (deltaSeconds: number) => {
    triggerLightHaptic();
    const total = selectedMinutes * 60;
    setSecondsRemaining((prev) => Math.max(0, Math.min(total, prev + deltaSeconds)));
  };

  const handleSelectPreset = (mins: number) => {
    if (isRunning) return;
    triggerLightHaptic();
    setSelectedMinutes(mins);
    setSecondsRemaining(mins * 60);
  };

  const totalSeconds = selectedMinutes * 60;
  const elapsedSeconds = Math.max(0, totalSeconds - secondsRemaining);
  const progressRatio = totalSeconds > 0 ? elapsedSeconds / totalSeconds : 0;

  if (!routine) return null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { backgroundColor: theme.colors.background }]}>
        {/* Floating Top Controls */}
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={onClose}
            activeOpacity={0.75}
            style={[
              styles.circleBtn,
              {
                backgroundColor: isDark ? '#161513' : '#FFFFFF',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                borderWidth: isDark ? 1 : 0,
              },
            ]}
            accessibilityLabel="Fechar timer"
          >
            <Ionicons name="chevron-back" size={20} color={theme.colors.onSurface} />
          </TouchableOpacity>

          <View
            style={[
              styles.statusPill,
              { backgroundColor: isDark ? '#161513' : '#FFFFFF' },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isRunning ? '#E85D22' : '#B2B0AE' },
              ]}
            />
            <Text style={[styles.statusPillText, { color: theme.colors.onSurface }]}>
              {isRunning ? 'Em foco' : 'Timer de Foco'}
            </Text>
          </View>
        </View>

        {/* Centered Dotted Progress Ring with Solar Aura */}
        <View style={styles.ringSection}>
          <DottedProgressRing
            progress={progressRatio}
            size={236}
            dotCount={48}
            isDark={isDark}
          >
            <Text style={[styles.timerDigits, { color: theme.colors.onSurface }]}>
              {formatMMSS(secondsRemaining)}
            </Text>
            <Text style={[styles.timerSub, { color: theme.colors.onSurfaceVariant }]}>
              {secondsRemaining === 0 ? 'Concluído' : `${selectedMinutes} min`}
            </Text>
          </DottedProgressRing>

          {/* Left/Right Timestamps (02:53 / -07:45) */}
          <View style={styles.timestampsRow}>
            <Text style={[styles.elapsedTime, { color: theme.colors.onSurface }]}>
              {formatMMSS(elapsedSeconds)}
            </Text>
            <Text style={[styles.remainingTime, { color: theme.colors.onSurfaceVariant }]}>
              -{formatMMSS(secondsRemaining)}
            </Text>
          </View>
        </View>

        {/* Left-Aligned Title, Description & Preset Pills */}
        <View style={styles.infoSection}>
          <Text style={[styles.title, { color: theme.colors.onSurface }]} numberOfLines={2}>
            {routine.name}
          </Text>
          <Text style={[styles.description, { color: theme.colors.onSurfaceVariant }]}>
            Respire fundo e dedique este intervalo exclusivamente ao seu hábito.
          </Text>

          <View style={styles.presetsRow}>
            {PRESET_MINUTES.map((mins) => {
              const isSelected = selectedMinutes === mins;
              return (
                <TouchableOpacity
                  key={mins}
                  onPress={() => handleSelectPreset(mins)}
                  disabled={isRunning}
                  activeOpacity={0.8}
                  style={[
                    styles.presetChip,
                    isSelected
                      ? { backgroundColor: isDark ? '#F5F4F2' : '#090807' }
                      : { backgroundColor: isDark ? '#161513' : '#FFFFFF' },
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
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
                    {mins} min
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Signature Full-Width Obsidian Capsule Player Dock */}
        <View style={styles.dockWrapper}>
          <View
            style={[
              styles.playerDock,
              { backgroundColor: isDark ? '#1B1917' : '#090807' },
            ]}
          >
            <TouchableOpacity
              onPress={() => handleStep(10)}
              style={styles.dockStepBtn}
              activeOpacity={0.75}
            >
              <Ionicons name="refresh-outline" size={16} color="#A8A6A2" />
              <Text style={styles.dockStepText}>+10s</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleTogglePlay}
              style={styles.playCircle}
              activeOpacity={0.85}
              accessibilityLabel={isRunning ? 'Pausar' : 'Iniciar'}
            >
              <Ionicons
                name={isRunning ? 'pause' : 'play'}
                size={22}
                color="#090807"
                style={!isRunning ? { marginLeft: 2 } : undefined}
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleStep(-10)}
              style={styles.dockStepBtn}
              activeOpacity={0.75}
            >
              <Text style={styles.dockStepText}>-10s</Text>
              <Ionicons name="play-forward-outline" size={16} color="#A8A6A2" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 56 : 28,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  circleBtn: {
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
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
    gap: 7,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statusPillText: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
  },
  ringSection: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerDigits: {
    fontFamily: fontFamily.medium,
    fontSize: 44,
    letterSpacing: -1.4,
    fontVariant: ['tabular-nums'],
  },
  timerSub: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    marginTop: 2,
  },
  timestampsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 320,
    marginTop: 14,
  },
  elapsedTime: {
    fontFamily: fontFamily.medium,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  remainingTime: {
    fontFamily: fontFamily.medium,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  infoSection: {
    width: '100%',
  },
  title: {
    fontFamily: fontFamily.medium,
    fontSize: 24,
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  description: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 18,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  presetChip: {
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 9999,
  },
  presetText: {
    fontSize: 13,
  },
  dockWrapper: {
    width: '100%',
    alignItems: 'center',
  },
  playerDock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 360,
    height: 68,
    borderRadius: 9999,
    paddingHorizontal: 22,
    ...Platform.select({
      ios: {
        shadowColor: '#090807',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.22,
        shadowRadius: 22,
      },
      android: { elevation: 8 },
      web: { boxShadow: '0 10px 28px rgba(9, 8, 7, 0.24)' } as any,
    }),
  },
  dockStepBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  dockStepText: {
    fontFamily: fontFamily.medium,
    fontSize: 13,
    color: '#A8A6A2',
    fontVariant: ['tabular-nums'],
  },
  playCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
