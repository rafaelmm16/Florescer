import React, { useState } from 'react';
import {
  StyleSheet,
  Alert,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Routine } from '../types/routine';
import { useRoutineStore } from '../store/useRoutineStore';
import RoutineForm from '../components/RoutineForm';
import TemplateLibrary from '../components/TemplateLibrary';
import Header from '../components/Header';
import { useTheme } from '../components/ThemeContext';
import GlassBackground from '../components/GlassBackground';
import {
  createRoutineFromTemplate,
  getTemplatesForPack,
  HabitTemplate,
  HabitTemplatePack,
  isTemplateAlreadyAdded,
} from '../constants/templates';
import { fontFamily } from '../constants/typography';
import { scheduleRoutineReminder } from '../utils/notifications';
import { triggerLightHaptic, triggerSuccessHaptic } from '../utils/haptics';

type NewRoutineTab = 'templates' | 'custom';

export default function NewRoutineScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { routines, addRoutine } = useRoutineStore();
  const { theme, isDark } = useTheme();

  const [activeTab, setActiveTab] = useState<NewRoutineTab>(
    params.tab === 'custom' ? 'custom' : 'templates'
  );
  const [draftRoutine, setDraftRoutine] = useState<Routine | null>(null);
  const [draftVersion, setDraftVersion] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  const handleSave = async (routineData: {
    name: string;
    days: number[];
    goal: number;
    category: string;
    color: string;
    icon: string;
    reminderTime: string | null;
    isPaused?: boolean;
  }) => {
    try {
      const id = Date.now().toString();
      let notificationId: string | null = null;

      if (routineData.reminderTime) {
        notificationId = await scheduleRoutineReminder(
          id,
          routineData.name,
          routineData.reminderTime
        );
      }

      const newRoutine: Routine = {
        id,
        name: routineData.name,
        days: routineData.days,
        goal: routineData.goal,
        category: routineData.category,
        color: routineData.color,
        icon: routineData.icon,
        reminderTime: routineData.reminderTime,
        notificationId,
        progress: 0,
        isCompleted: false,
        streak: 0,
        bestStreak: 0,
        lastCompletedDate: null,
        completedDates: [],
        isPaused: routineData.isPaused ?? false,
      };

      await addRoutine(newRoutine);
      triggerSuccessHaptic();
      Alert.alert('Sucesso', 'Nova rotina cultivada com sucesso! 🌱');
      router.back();
    } catch (e) {
      console.error('Failed to save new routine.', e);
      Alert.alert('Erro', 'Não foi possível criar a nova rotina.');
    }
  };

  const handleQuickAddTemplate = async (template: HabitTemplate) => {
    if (isTemplateAlreadyAdded(template, routines)) return;

    const newRoutine = createRoutineFromTemplate(template);
    if (newRoutine.reminderTime) {
      newRoutine.notificationId = await scheduleRoutineReminder(
        newRoutine.id,
        newRoutine.name,
        newRoutine.reminderTime
      );
    }

    await addRoutine(newRoutine);
    triggerSuccessHaptic();
    showToast(`"${template.name}" adicionado à sua rotina!`);
  };

  const handleCustomizeTemplate = (template: HabitTemplate) => {
    setDraftRoutine(createRoutineFromTemplate(template));
    setDraftVersion((v) => v + 1);
    setActiveTab('custom');
  };

  const handleAddPack = async (pack: HabitTemplatePack) => {
    const packTemplates = getTemplatesForPack(pack);
    const toAdd = packTemplates.filter(
      (tpl) => !isTemplateAlreadyAdded(tpl, routines)
    );
    if (toAdd.length === 0) return;

    for (let i = 0; i < toAdd.length; i++) {
      const tpl = toAdd[i];
      const newRoutine = createRoutineFromTemplate(tpl, `_${i}`);
      if (newRoutine.reminderTime) {
        newRoutine.notificationId = await scheduleRoutineReminder(
          newRoutine.id,
          newRoutine.name,
          newRoutine.reminderTime
        );
      }
      await addRoutine(newRoutine);
    }

    triggerSuccessHaptic();
    showToast(
      `Pacote "${pack.name}" adicionado (${toAdd.length} ${
        toAdd.length === 1 ? 'hábito' : 'hábitos'
      })!`
    );
  };

  return (
    <GlassBackground>
      <SafeAreaView style={styles.safeArea}>
        <Header
          title="Nova Rotina"
          subtitle={
            activeTab === 'templates'
              ? 'Biblioteca de Templates Prontos'
              : 'Cultive um Novo Hábito'
          }
          showBack
          onBack={() => router.back()}
        />

        {/* Segmented Mode Switcher */}
        <View style={styles.tabWrapper}>
          <View
            style={[
              styles.tabBar,
              { backgroundColor: isDark ? '#161513' : '#E6E5E2' },
            ]}
          >
            <TouchableOpacity
              onPress={() => {
                triggerLightHaptic();
                setActiveTab('templates');
              }}
              activeOpacity={0.85}
              style={[
                styles.tabPill,
                activeTab === 'templates' && {
                  backgroundColor: isDark ? '#F5F4F2' : '#090807',
                },
              ]}
            >
              <Ionicons
                name="albums-outline"
                size={15}
                color={
                  activeTab === 'templates'
                    ? '#E85D22'
                    : theme.colors.onSurfaceVariant
                }
              />
              <Text
                style={[
                  styles.tabText,
                  {
                    color:
                      activeTab === 'templates'
                        ? isDark
                          ? '#090807'
                          : '#FFFFFF'
                        : theme.colors.onSurfaceVariant,
                  },
                ]}
              >
                Biblioteca
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                triggerLightHaptic();
                setActiveTab('custom');
              }}
              activeOpacity={0.85}
              style={[
                styles.tabPill,
                activeTab === 'custom' && {
                  backgroundColor: isDark ? '#F5F4F2' : '#090807',
                },
              ]}
            >
              <Ionicons
                name="create-outline"
                size={15}
                color={
                  activeTab === 'custom'
                    ? '#E85D22'
                    : theme.colors.onSurfaceVariant
                }
              />
              <Text
                style={[
                  styles.tabText,
                  {
                    color:
                      activeTab === 'custom'
                        ? isDark
                          ? '#090807'
                          : '#FFFFFF'
                        : theme.colors.onSurfaceVariant,
                  },
                ]}
              >
                Criar do Zero
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {toastMessage && (
          <View style={styles.toastWrapper}>
            <View
              style={[
                styles.toastBanner,
                { backgroundColor: isDark ? '#F5F4F2' : '#090807' },
              ]}
            >
              <Ionicons name="checkmark-circle" size={16} color="#E85D22" />
              <Text
                style={[
                  styles.toastText,
                  { color: isDark ? '#090807' : '#FFFFFF' },
                ]}
              >
                {toastMessage}
              </Text>
            </View>
          </View>
        )}

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {activeTab === 'templates' ? (
            <TemplateLibrary
              existingRoutines={routines}
              onQuickAddTemplate={handleQuickAddTemplate}
              onCustomizeTemplate={handleCustomizeTemplate}
              onAddPack={handleAddPack}
            />
          ) : (
            <RoutineForm
              key={`draft_${draftVersion}`}
              initialRoutine={draftRoutine}
              onSave={handleSave}
            />
          )}
        </ScrollView>
      </SafeAreaView>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  tabWrapper: {
    paddingHorizontal: 20,
    marginBottom: 14,
  },
  tabBar: {
    flexDirection: 'row',
    borderRadius: 9999,
    padding: 4,
  },
  tabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9999,
  },
  tabText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 13,
  },
  toastWrapper: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  toastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
  },
  toastText: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: 13,
  },
  content: {
    paddingBottom: 40,
  },
});
