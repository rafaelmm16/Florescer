import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Routine } from '../types/routine';
import { useTheme } from './ThemeContext';
import GlassCard from './GlassCard';
import { HABIT_CATEGORIES } from '../constants/categories';
import {
  filterHabitTemplates,
  getTemplatesForPack,
  HABIT_TEMPLATE_PACKS,
  HabitTemplate,
  HabitTemplatePack,
  isTemplateAlreadyAdded,
} from '../constants/templates';
import { fontFamily } from '../constants/typography';
import { triggerLightHaptic } from '../utils/haptics';

interface TemplateLibraryProps {
  existingRoutines: Routine[];
  onQuickAddTemplate: (template: HabitTemplate) => Promise<void>;
  onCustomizeTemplate: (template: HabitTemplate) => void;
  onAddPack: (pack: HabitTemplatePack) => Promise<void>;
}

function formatDaysLabel(days: number[]): string {
  if (days.length === 7) return 'Todos os dias';
  if (days.length === 5 && days.every((d, i) => d === i + 1)) return 'Seg a Sex';
  const map = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  return days.map((d) => map[d]).join(', ');
}

export default function TemplateLibrary({
  existingRoutines,
  onQuickAddTemplate,
  onCustomizeTemplate,
  onAddPack,
}: TemplateLibraryProps) {
  const { theme, isDark } = useTheme();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredTemplates = useMemo(
    () => filterHabitTemplates(selectedCategory, searchQuery),
    [selectedCategory, searchQuery]
  );

  const handleQuickAdd = async (template: HabitTemplate) => {
    if (busyId) return;
    setBusyId(template.id);
    try {
      await onQuickAddTemplate(template);
    } finally {
      setBusyId(null);
    }
  };

  const handlePackAdd = async (pack: HabitTemplatePack) => {
    if (busyId) return;
    setBusyId(pack.id);
    try {
      await onAddPack(pack);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View
        style={[
          styles.searchBox,
          {
            backgroundColor: isDark ? '#161513' : '#FFFFFF',
            borderColor: theme.colors.outline,
          },
        ]}
      >
        <Ionicons
          name="search-outline"
          size={18}
          color={theme.colors.onSurfaceMuted}
        />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Buscar templates (ex: água, foco, sono, raid...)"
          placeholderTextColor={theme.colors.placeholder}
          style={[styles.searchInput, { color: theme.colors.onSurface }]}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity
            onPress={() => setSearchQuery('')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name="close-circle"
              size={18}
              color={theme.colors.onSurfaceMuted}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Featured Routine Packs */}
      {searchQuery.trim() === '' && (
        <View style={styles.packsSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
              Pacotes Prontos
            </Text>
            <Text style={[styles.sectionSubtitle, { color: theme.colors.onSurfaceMuted }]}>
              1 toque para começar
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.packsScroll}
          >
            {HABIT_TEMPLATE_PACKS.map((pack) => {
              const packTemplates = getTemplatesForPack(pack);
              const missingCount = packTemplates.filter(
                (t) => !isTemplateAlreadyAdded(t, existingRoutines)
              ).length;
              const isComplete = missingCount === 0;
              const isBusy = busyId === pack.id;

              return (
                <GlassCard
                  key={pack.id}
                  borderRadius={22}
                  style={[
                    styles.packCard,
                    {
                      backgroundColor: isDark ? '#161513' : '#FFFFFF',
                    },
                  ]}
                >
                  <View style={styles.packTopRow}>
                    <View
                      style={[
                        styles.packIconCircle,
                        { backgroundColor: `${pack.accentColor}1E` },
                      ]}
                    >
                      <Ionicons
                        name={pack.icon as any}
                        size={18}
                        color={pack.accentColor}
                      />
                    </View>
                    <View
                      style={[
                        styles.packBadge,
                        {
                          backgroundColor: isDark ? '#24221F' : '#F2F2F2',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.packBadgeText,
                          { color: theme.colors.onSurfaceVariant },
                        ]}
                      >
                        {pack.badge}
                      </Text>
                    </View>
                  </View>

                  <Text
                    style={[styles.packTitle, { color: theme.colors.onSurface }]}
                    numberOfLines={1}
                  >
                    {pack.name}
                  </Text>
                  <Text
                    style={[
                      styles.packSubtitle,
                      { color: theme.colors.onSurfaceVariant },
                    ]}
                    numberOfLines={2}
                  >
                    {pack.subtitle}
                  </Text>

                  <View style={styles.packPreviewList}>
                    {packTemplates.map((t) => (
                      <View key={t.id} style={styles.packPreviewRow}>
                        <View
                          style={[
                            styles.packDot,
                            { backgroundColor: pack.accentColor },
                          ]}
                        />
                        <Text
                          style={[
                            styles.packPreviewText,
                            { color: theme.colors.onSurfaceVariant },
                          ]}
                          numberOfLines={1}
                        >
                          {t.name}
                        </Text>
                      </View>
                    ))}
                  </View>

                  <TouchableOpacity
                    disabled={isComplete || isBusy}
                    onPress={() => handlePackAdd(pack)}
                    activeOpacity={0.85}
                    style={[
                      styles.packButton,
                      {
                        backgroundColor: isComplete
                          ? isDark
                            ? '#24221F'
                            : '#EBEAE8'
                          : isDark
                          ? '#F5F4F2'
                          : '#090807',
                      },
                    ]}
                  >
                    <Ionicons
                      name={isComplete ? 'checkmark-circle' : 'add-circle-outline'}
                      size={15}
                      color={
                        isComplete
                          ? '#10B981'
                          : isDark
                          ? '#090807'
                          : '#FFFFFF'
                      }
                    />
                    <Text
                      style={[
                        styles.packButtonText,
                        {
                          color: isComplete
                            ? theme.colors.onSurfaceVariant
                            : isDark
                            ? '#090807'
                            : '#FFFFFF',
                        },
                      ]}
                    >
                      {isComplete
                        ? 'Pacote adicionado'
                        : isBusy
                        ? 'Adicionando...'
                        : `Adicionar (${missingCount})`}
                    </Text>
                  </TouchableOpacity>
                </GlassCard>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Category Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryScroll}
      >
        <TouchableOpacity
          onPress={() => {
            triggerLightHaptic();
            setSelectedCategory('all');
          }}
          style={[
            styles.categoryChip,
            {
              backgroundColor:
                selectedCategory === 'all'
                  ? isDark
                    ? '#F5F4F2'
                    : '#090807'
                  : isDark
                  ? '#161513'
                  : '#FFFFFF',
              borderColor: theme.colors.outline,
            },
          ]}
        >
          <Text
            style={[
              styles.categoryChipText,
              {
                color:
                  selectedCategory === 'all'
                    ? isDark
                      ? '#090807'
                      : '#FFFFFF'
                    : theme.colors.onSurface,
              },
            ]}
          >
            Todos
          </Text>
        </TouchableOpacity>

        {HABIT_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <TouchableOpacity
              key={cat.id}
              onPress={() => {
                triggerLightHaptic();
                setSelectedCategory(cat.id);
              }}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: active
                    ? isDark
                      ? '#F5F4F2'
                      : '#090807'
                    : isDark
                    ? '#161513'
                    : '#FFFFFF',
                  borderColor: theme.colors.outline,
                },
              ]}
            >
              <Ionicons
                name={cat.icon as any}
                size={13}
                color={active ? '#E85D22' : cat.color}
              />
              <Text
                style={[
                  styles.categoryChipText,
                  {
                    color: active
                      ? isDark
                        ? '#090807'
                        : '#FFFFFF'
                      : theme.colors.onSurface,
                  },
                ]}
              >
                {cat.name.split(' ')[0]}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Individual Templates List */}
      <View style={styles.listSection}>
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Templates Individuais
          </Text>
          <Text style={[styles.sectionSubtitle, { color: theme.colors.onSurfaceMuted }]}>
            {filteredTemplates.length} opções
          </Text>
        </View>

        {filteredTemplates.length === 0 ? (
          <GlassCard style={styles.emptyCard}>
            <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
              Nenhum template encontrado para "{searchQuery}".
            </Text>
          </GlassCard>
        ) : (
          filteredTemplates.map((tpl) => {
            const added = isTemplateAlreadyAdded(tpl, existingRoutines);
            const isBusy = busyId === tpl.id;

            return (
              <GlassCard key={tpl.id} borderRadius={20} style={styles.templateCard}>
                <View style={styles.templateHeader}>
                  <View
                    style={[
                      styles.templateIconBox,
                      { backgroundColor: `${tpl.color}1C` },
                    ]}
                  >
                    <Ionicons
                      name={tpl.icon as any}
                      size={19}
                      color={tpl.color}
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.templateName,
                        { color: theme.colors.onSurface },
                      ]}
                    >
                      {tpl.name}
                    </Text>
                    <Text
                      style={[
                        styles.templateDesc,
                        { color: theme.colors.onSurfaceVariant },
                      ]}
                    >
                      {tpl.description}
                    </Text>
                  </View>
                </View>

                <View style={styles.templateMetaRow}>
                  <View style={styles.metaBadge}>
                    <Ionicons
                      name="calendar-outline"
                      size={12}
                      color={theme.colors.onSurfaceMuted}
                    />
                    <Text
                      style={[
                        styles.metaText,
                        { color: theme.colors.onSurfaceMuted },
                      ]}
                    >
                      {formatDaysLabel(tpl.days)}
                    </Text>
                  </View>

                  <View style={styles.metaBadge}>
                    <Ionicons
                      name="flag-outline"
                      size={12}
                      color={theme.colors.onSurfaceMuted}
                    />
                    <Text
                      style={[
                        styles.metaText,
                        { color: theme.colors.onSurfaceMuted },
                      ]}
                    >
                      Meta: {tpl.goal}x/dia
                    </Text>
                  </View>

                  {tpl.reminderTime && (
                    <View style={styles.metaBadge}>
                      <Ionicons
                        name="alarm-outline"
                        size={12}
                        color={theme.colors.onSurfaceMuted}
                      />
                      <Text
                        style={[
                          styles.metaText,
                          { color: theme.colors.onSurfaceMuted },
                        ]}
                      >
                        {tpl.reminderTime}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.templateActionsRow}>
                  <TouchableOpacity
                    onPress={() => {
                      triggerLightHaptic();
                      onCustomizeTemplate(tpl);
                    }}
                    activeOpacity={0.8}
                    style={[
                      styles.customizeBtn,
                      {
                        backgroundColor: isDark ? '#201E1B' : '#F2F2F2',
                      },
                    ]}
                  >
                    <Ionicons
                      name="options-outline"
                      size={14}
                      color={theme.colors.onSurface}
                    />
                    <Text
                      style={[
                        styles.customizeBtnText,
                        { color: theme.colors.onSurface },
                      ]}
                    >
                      Personalizar
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    disabled={added || isBusy}
                    onPress={() => handleQuickAdd(tpl)}
                    activeOpacity={0.85}
                    style={[
                      styles.quickAddBtn,
                      {
                        backgroundColor: added
                          ? isDark
                            ? 'rgba(16, 185, 129, 0.16)'
                            : '#ECFDF5'
                          : '#E85D22',
                      },
                    ]}
                  >
                    <Ionicons
                      name={added ? 'checkmark' : 'add'}
                      size={15}
                      color={added ? '#10B981' : '#FFFFFF'}
                    />
                    <Text
                      style={[
                        styles.quickAddBtnText,
                        { color: added ? '#10B981' : '#FFFFFF' },
                      ]}
                    >
                      {added ? 'Adicionado' : isBusy ? '...' : 'Adicionar'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </GlassCard>
            );
          })
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
    marginBottom: 18,
  },
  searchInput: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: 14,
  },
  packsSection: {
    marginBottom: 18,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
  },
  packsScroll: {
    gap: 12,
    paddingRight: 12,
  },
  packCard: {
    width: 244,
    padding: 16,
  },
  packTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  packIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  packBadgeText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 11,
  },
  packTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 15.5,
    letterSpacing: -0.3,
  },
  packSubtitle: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
    marginBottom: 12,
  },
  packPreviewList: {
    gap: 5,
    marginBottom: 14,
  },
  packPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  packDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  packPreviewText: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: 12,
  },
  packButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9999,
  },
  packButtonText: {
    fontFamily: fontFamily.bold,
    fontSize: 12.5,
  },
  categoryScroll: {
    gap: 8,
    paddingBottom: 16,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 9999,
    borderWidth: 1,
  },
  categoryChipText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 12.5,
  },
  listSection: {
    gap: 10,
  },
  emptyCard: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: fontFamily.medium,
    fontSize: 13.5,
    textAlign: 'center',
  },
  templateCard: {
    padding: 16,
  },
  templateHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  templateIconBox: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  templateName: {
    fontFamily: fontFamily.bold,
    fontSize: 15,
    letterSpacing: -0.2,
  },
  templateDesc: {
    fontFamily: fontFamily.regular,
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 2,
  },
  templateMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
    marginBottom: 14,
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontFamily: fontFamily.medium,
    fontSize: 11.5,
  },
  templateActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  customizeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9999,
  },
  customizeBtnText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 12.5,
  },
  quickAddBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 9999,
  },
  quickAddBtnText: {
    fontFamily: fontFamily.bold,
    fontSize: 12.5,
  },
});
