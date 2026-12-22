import React, { useState } from 'react';
import { View, StyleSheet, Modal, TouchableOpacity, Text, TextInput, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Routine } from '../types/routine';
import { useTheme } from './ThemeContext';
import GlassCard from './GlassCard';
import { fontFamily } from '../constants/typography';
import { triggerSuccessHaptic } from '../utils/haptics';

interface HabitNoteModalProps {
  visible: boolean;
  routine: Routine | null;
  onClose: () => void;
  onSaveNote: (routineId: string, noteText: string) => void;
}

export default function HabitNoteModal({
  visible,
  routine,
  onClose,
  onSaveNote,
}: HabitNoteModalProps) {
  const { theme, isDark } = useTheme();
  const [text, setText] = useState('');

  if (!routine) return null;

  const notesList = Array.isArray(routine.notes) ? routine.notes : [];

  const handleSave = () => {
    if (!text.trim()) return;
    triggerSuccessHaptic();
    onSaveNote(routine.id, text.trim());
    setText('');
    onClose();
  };

  const buttonBg = isDark ? '#F5F4F2' : '#090807';
  const buttonTextColor = isDark ? '#090807' : '#FFFFFF';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <GlassCard borderRadius={26} style={styles.modalCard}>
          <View style={styles.modalContent}>
            <View style={styles.headerRow}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={[styles.modalTitle, { color: theme.colors.onSurface }]}>
                  Diário de Reflexão
                </Text>
                <Text style={[styles.routineName, { color: theme.colors.onSurfaceVariant }]}>
                  {routine.name}
                </Text>
              </View>

              <TouchableOpacity
                onPress={onClose}
                style={[
                  styles.closeBtn,
                  { backgroundColor: isDark ? '#22201D' : '#F2F2F2' },
                ]}
              >
                <Ionicons name="close" size={18} color={theme.colors.onSurface} />
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.inputBox,
                { backgroundColor: isDark ? '#201E1B' : '#F5F5F4' },
              ]}
            >
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder="Como foi hoje? (ex: li 12 páginas, me senti mais calmo...)"
                placeholderTextColor={theme.colors.placeholder}
                multiline
                numberOfLines={3}
                style={[styles.input, { color: theme.colors.onSurface }]}
              />
            </View>

            <TouchableOpacity
              onPress={handleSave}
              disabled={!text.trim()}
              style={[
                styles.saveBtn,
                { backgroundColor: buttonBg },
                !text.trim() && { opacity: 0.45 },
              ]}
            >
              <Text style={[styles.saveBtnText, { color: buttonTextColor }]}>
                Salvar Reflexão
              </Text>
            </TouchableOpacity>

            {notesList.length > 0 && (
              <View style={styles.historySection}>
                <Text style={[styles.historyTitle, { color: theme.colors.onSurfaceVariant }]}>
                  Reflexões Anteriores ({notesList.length})
                </Text>
                <ScrollView style={styles.historyScroll} showsVerticalScrollIndicator={false}>
                  {notesList
                    .slice()
                    .reverse()
                    .map((item) => (
                      <View
                        key={item.id}
                        style={[
                          styles.noteItem,
                          { backgroundColor: isDark ? '#201E1B' : '#F5F5F4' },
                        ]}
                      >
                        <Text style={[styles.noteDate, { color: '#E85D22' }]}>
                          {item.date}
                        </Text>
                        <Text style={[styles.noteText, { color: theme.colors.onSurface }]}>
                          {item.text}
                        </Text>
                      </View>
                    ))}
                </ScrollView>
              </View>
            )}
          </View>
        </GlassCard>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(9, 8, 7, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '85%',
  },
  modalContent: {
    padding: 22,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  modalTitle: {
    fontFamily: fontFamily.medium,
    fontSize: 19,
    letterSpacing: -0.3,
  },
  routineName: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputBox: {
    borderRadius: 18,
    padding: 14,
    minHeight: 84,
    marginBottom: 14,
  },
  input: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    textAlignVertical: 'top',
    height: '100%',
    ...Platform.select({
      web: { outlineStyle: 'none' } as any,
    }),
  },
  saveBtn: {
    borderRadius: 9999,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  saveBtnText: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
  },
  historySection: {
    marginTop: 4,
  },
  historyTitle: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    marginBottom: 8,
  },
  historyScroll: {
    maxHeight: 160,
  },
  noteItem: {
    padding: 12,
    borderRadius: 16,
    marginBottom: 8,
  },
  noteDate: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    marginBottom: 3,
  },
  noteText: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
  },
});
