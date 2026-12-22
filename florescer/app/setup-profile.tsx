import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  TextInput,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Text } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../components/ThemeContext';
import GlassCard from '../components/GlassCard';
import GlassBackground from '../components/GlassBackground';
import { HalftoneBloom, MicroPetalBadge } from '../components/BloomArtwork';
import { fontFamily } from '../constants/typography';
import { saveUserProfile, checkDatabaseHealth } from '../services/database';
import { useRoutineStore } from '../store/useRoutineStore';
import { triggerLightHaptic, triggerSuccessHaptic } from '../utils/haptics';

interface StarterHabit {
  id: string;
  name: string;
  category: string;
  color: string;
  icon: string;
  goal: number;
}

const STARTER_HABITS: StarterHabit[] = [
  { id: 'meditate', name: 'Meditar 10 min', category: 'mindfulness', color: '#E85D22', icon: 'leaf-outline', goal: 1 },
  { id: 'water', name: 'Beber 2L de água', category: 'health', color: '#0EA5E9', icon: 'water-outline', goal: 4 },
  { id: 'read', name: 'Ler 15 páginas', category: 'study', color: '#8B5CF6', icon: 'book-outline', goal: 1 },
  { id: 'walk', name: 'Caminhada diária', category: 'fitness', color: '#10B981', icon: 'walk-outline', goal: 1 },
  { id: 'gratitude', name: 'Diário de gratidão', category: 'mindfulness', color: '#F59E0B', icon: 'sparkles-outline', goal: 1 },
  { id: 'focus', name: 'Foco sem distrações', category: 'productivity', color: '#090807', icon: 'timer-outline', goal: 1 },
  { id: 'stretch', name: 'Alongamento matinal', category: 'fitness', color: '#EC4899', icon: 'body-outline', goal: 1 },
  { id: 'sleep', name: 'Dormir antes das 23h', category: 'health', color: '#6366F1', icon: 'moon-outline', goal: 1 },
];

export default function SetupProfileScreen() {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const { routines, loadRoutines, addRoutine } = useRoutineStore();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [bio, setBio] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [selectedHabits, setSelectedHabits] = useState<string[]>(['meditate', 'water', 'read']);
  const [isSaving, setIsSaving] = useState(false);
  const [dbStatus, setDbStatus] = useState<{ connected: boolean; cluster?: string }>({
    connected: false,
  });

  useEffect(() => {
    checkDatabaseHealth().then(setDbStatus);
    loadRoutines();
  }, []);

  const toggleStarterHabit = (id: string) => {
    triggerLightHaptic();
    setSelectedHabits((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]) {
        setImageUri(result.assets[0].uri);
      }
    } catch (e) {
      console.warn('Image picker error', e);
    }
  };

  const handleSaveAndStart = async () => {
    if (!name || name.trim() === '') {
      Alert.alert('Nome obrigatório', 'Por favor, digite como você gostaria de ser chamado.');
      return;
    }

    setIsSaving(true);
    try {
      await saveUserProfile({
        name: name.trim(),
        email: email.trim(),
        bio: bio.trim(),
        imageUri,
      });

      // Seed chosen starter habits if they don't already exist
      const existingNames = new Set(routines.map((r) => r.name.toLowerCase()));
      const baseTime = Date.now();
      for (let i = 0; i < selectedHabits.length; i++) {
        const preset = STARTER_HABITS.find((h) => h.id === selectedHabits[i]);
        if (preset && !existingNames.has(preset.name.toLowerCase())) {
          await addRoutine({
            id: `${baseTime + i}`,
            name: preset.name,
            days: [0, 1, 2, 3, 4, 5, 6],
            goal: preset.goal,
            progress: 0,
            isCompleted: false,
            streak: 0,
            bestStreak: 0,
            lastCompletedDate: null,
            completedDates: [],
            category: preset.category,
            color: preset.color,
            icon: preset.icon,
            reminderTime: null,
            notificationId: null,
          });
        }
      }

      triggerSuccessHaptic();
      router.replace('/');
    } catch (error) {
      console.error('Error saving profile:', error);
      Alert.alert('Erro', 'Ocorreu um erro ao salvar o perfil. Tente novamente.');
    } finally {
      setIsSaving(false);
    }
  };

  const primaryBtnBg = isDark ? '#F5F4F2' : '#090807';
  const primaryBtnText = isDark ? '#090807' : '#FFFFFF';

  return (
    <GlassBackground>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Floating Top Status Pill */}
          <View style={styles.topRow}>
            <View
              style={[
                styles.statusPill,
                { backgroundColor: isDark ? '#161513' : '#FFFFFF' },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: dbStatus.connected ? '#E85D22' : '#B2B0AE' },
                ]}
              />
              <Text style={[styles.statusText, { color: theme.colors.onSurfaceVariant }]}>
                {dbStatus.connected ? 'Nuvem ativa' : 'Modo local'}
              </Text>
            </View>

            <View
              style={[
                styles.statusPill,
                { backgroundColor: isDark ? '#161513' : '#FFFFFF' },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: selectedHabits.length > 0 ? '#E85D22' : '#B2B0AE' },
                ]}
              />
              <Text style={[styles.statusText, { color: theme.colors.onSurface }]}>
                {selectedHabits.length} de {STARTER_HABITS.length} pétalas abertas
              </Text>
            </View>
          </View>

          {/* Centered Interactive Halftone Bloom */}
          <View style={styles.bloomCenter}>
            <HalftoneBloom
              totalPetals={STARTER_HABITS.length}
              openedPetals={selectedHabits.length}
              size={146}
              isDark={isDark}
            />
          </View>

          {/* Editorial Title */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.onSurface }]}>
              Um passo para florescer todos os dias
            </Text>
            <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
              Personalize seu perfil e escolha os hábitos iniciais. Cada escolha abre uma pétala.
            </Text>
          </View>

          {/* Starter Habit Pill Chips (White ↔ Obsidian Inversion) */}
          <View style={styles.chipsWrap}>
            {STARTER_HABITS.map((habit) => {
              const isSelected = selectedHabits.includes(habit.id);
              return (
                <TouchableOpacity
                  key={habit.id}
                  onPress={() => toggleStarterHabit(habit.id)}
                  activeOpacity={0.8}
                  style={[
                    styles.habitChip,
                    isSelected
                      ? { backgroundColor: isDark ? '#F5F4F2' : '#090807' }
                      : { backgroundColor: isDark ? '#161513' : '#FFFFFF' },
                  ]}
                >
                  <MicroPetalBadge active={isSelected} isDark={isDark} size={24} />
                  <Text
                    style={[
                      styles.habitChipText,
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
                    {habit.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Profile Details Card */}
          <GlassCard borderRadius={24} style={styles.card}>
            <View style={styles.formCardContent}>
              <View style={styles.avatarRow}>
                <TouchableOpacity
                  onPress={handlePickImage}
                  activeOpacity={0.8}
                  style={[
                    styles.avatarCircle,
                    { backgroundColor: isDark ? '#201E1B' : '#F2F2F2' },
                  ]}
                >
                  {imageUri ? (
                    <Image source={{ uri: imageUri }} style={styles.avatarImage} />
                  ) : (
                    <Ionicons name="camera-outline" size={22} color={theme.colors.onSurfaceVariant} />
                  )}
                </TouchableOpacity>

                <View style={{ flex: 1 }}>
                  <Text style={[styles.avatarTitle, { color: theme.colors.onSurface }]}>
                    Seu Perfil
                  </Text>
                  <Text style={[styles.avatarHint, { color: theme.colors.onSurfaceVariant }]}>
                    Toque no círculo para adicionar uma foto
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.inputContainer,
                  { backgroundColor: isDark ? '#201E1B' : '#F5F5F4' },
                ]}
              >
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Como devemos te chamar? *"
                  placeholderTextColor={theme.colors.placeholder}
                  style={[styles.input, { color: theme.colors.onSurface }]}
                  autoCapitalize="words"
                  returnKeyType="next"
                />
              </View>

              <View
                style={[
                  styles.inputContainer,
                  { backgroundColor: isDark ? '#201E1B' : '#F5F5F4' },
                ]}
              >
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="E-mail (opcional, para sincronização)"
                  placeholderTextColor={theme.colors.placeholder}
                  style={[styles.input, { color: theme.colors.onSurface }]}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View
                style={[
                  styles.bioContainer,
                  { backgroundColor: isDark ? '#201E1B' : '#F5F5F4' },
                ]}
              >
                <TextInput
                  value={bio}
                  onChangeText={setBio}
                  placeholder="Sua frase de intenção (opcional)"
                  placeholderTextColor={theme.colors.placeholder}
                  style={[styles.bioInput, { color: theme.colors.onSurface }]}
                  multiline
                  numberOfLines={2}
                />
              </View>
            </View>
          </GlassCard>

          {/* Bottom Dual-Pill Action Bar */}
          <View style={styles.actionBar}>
            <TouchableOpacity
              onPress={() => {
                triggerLightHaptic();
                setSelectedHabits([]);
              }}
              activeOpacity={0.8}
              style={[
                styles.secondaryPill,
                { backgroundColor: isDark ? '#161513' : '#FFFFFF' },
              ]}
            >
              <Text style={[styles.secondaryPillText, { color: theme.colors.onSurface }]}>
                Limpar
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSaveAndStart}
              disabled={isSaving}
              activeOpacity={0.85}
              style={[
                styles.primaryPill,
                { backgroundColor: primaryBtnBg },
                isSaving && { opacity: 0.6 },
              ]}
            >
              {isSaving ? (
                <ActivityIndicator color={primaryBtnText} size="small" />
              ) : (
                <Text style={[styles.primaryPillText, { color: primaryBtnText }]}>
                  Continuar
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 38,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusPill: {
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
      android: { elevation: 1.5 },
      web: { boxShadow: '0 2px 8px rgba(9, 8, 7, 0.05)' } as any,
    }),
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statusText: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
  },
  bloomCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontFamily: fontFamily.medium,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  habitChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingLeft: 8,
    paddingRight: 14,
    borderRadius: 9999,
    gap: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#090807',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: { elevation: 1 },
      web: { boxShadow: '0 2px 6px rgba(9, 8, 7, 0.04)' } as any,
    }),
  },
  habitChipText: {
    fontSize: 13,
  },
  card: {
    marginBottom: 20,
  },
  formCardContent: {
    padding: 18,
    gap: 12,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 4,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  avatarTitle: {
    fontFamily: fontFamily.medium,
    fontSize: 15,
  },
  avatarHint: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    marginTop: 2,
  },
  inputContainer: {
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 48,
    justifyContent: 'center',
  },
  input: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    height: '100%',
    ...Platform.select({
      web: { outlineStyle: 'none' } as any,
    }),
  },
  bioContainer: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 64,
  },
  bioInput: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 19,
    textAlignVertical: 'top',
    ...Platform.select({
      web: { outlineStyle: 'none' } as any,
    }),
  },
  actionBar: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryPill: {
    paddingVertical: 16,
    paddingHorizontal: 22,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryPillText: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
  },
  primaryPill: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPillText: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
  },
});
