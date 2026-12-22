import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from './ThemeContext';
import { fontFamily } from '../constants/typography';

interface HeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  right?: React.ReactNode;
}

export default function Header({ title, subtitle, showBack = false, onBack, right }: HeaderProps) {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  return (
    <View style={styles.headerWrapper}>
      <View style={styles.topRow}>
        {showBack && (
          <TouchableOpacity
            onPress={onBack || (() => router.back())}
            activeOpacity={0.75}
            style={[
              styles.backButton,
              {
                backgroundColor: isDark ? '#161513' : '#FFFFFF',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                borderWidth: isDark ? 1 : 0,
              },
            ]}
            accessibilityLabel="Voltar"
          >
            <Ionicons name="chevron-back" size={20} color={theme.colors.onSurface} />
          </TouchableOpacity>
        )}

        <View style={styles.titleContainer}>
          {subtitle && (
            <Text
              style={[
                styles.subtitleText,
                { color: theme.colors.onSurfaceVariant },
              ]}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          )}

          <Text
            style={[
              styles.headerTitle,
              { color: theme.colors.onSurface },
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>
        </View>

        {right ? (
          <View style={styles.rightContainer}>{right}</View>
        ) : showBack ? (
          <View style={styles.placeholderRight} />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerWrapper: {
    paddingHorizontal: 22,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) + 12 : 12,
    paddingBottom: 14,
    zIndex: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    ...Platform.select({
      ios: {
        shadowColor: '#090807',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 2px 8px rgba(9, 8, 7, 0.06)',
      } as any,
    }),
  },
  titleContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  subtitleText: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    letterSpacing: 0.1,
    marginBottom: 2,
  },
  headerTitle: {
    fontFamily: fontFamily.medium,
    fontSize: 24,
    letterSpacing: -0.5,
  },
  rightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  placeholderRight: {
    width: 42,
  },
});
