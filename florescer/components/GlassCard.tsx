import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp, Platform } from 'react-native';
import { useTheme } from './ThemeContext';

export interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  borderRadius?: number;
  variant?: 'card' | 'capsule' | 'bubble';
  inverted?: boolean;
  interactive?: boolean;
  effect?: string;
  tintColor?: string;
  layered?: boolean;
  highlight?: boolean;
  chromatic?: boolean;
}

export default function GlassCard({
  children,
  style,
  borderRadius = 24,
  variant = 'card',
  inverted = false,
}: GlassCardProps) {
  const { isDark } = useTheme();

  const computedRadius =
    variant === 'capsule' ? 9999 : variant === 'bubble' ? 9999 : borderRadius;

  const surfaceBg = inverted
    ? isDark
      ? '#1F1D1A'
      : '#090807'
    : isDark
    ? '#161513'
    : '#FFFFFF';

  const borderColor = inverted
    ? isDark
      ? 'rgba(232, 93, 34, 0.25)'
      : 'transparent'
    : isDark
    ? 'rgba(255, 255, 255, 0.06)'
    : 'transparent';

  return (
    <View
      style={[
        styles.baseCard,
        {
          borderRadius: computedRadius,
          backgroundColor: surfaceBg,
          borderColor,
          borderWidth: isDark ? 1 : 0,
        },
        inverted ? styles.invertedShadow : isDark ? styles.darkShadow : styles.lightShadow,
        style,
      ]}
    >
      <View style={[styles.innerContent, { borderRadius: computedRadius }]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  baseCard: {
    position: 'relative',
    overflow: 'hidden',
  },
  innerContent: {
    position: 'relative',
    width: '100%',
  },
  lightShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#090807',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.045,
        shadowRadius: 10,
      },
      android: {
        elevation: 1.5,
      },
      web: {
        boxShadow: '0 2px 10px rgba(9, 8, 7, 0.045)',
      } as any,
    }),
  },
  darkShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 12,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.35)',
      } as any,
    }),
  },
  invertedShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#090807',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.18,
        shadowRadius: 20,
      },
      android: {
        elevation: 5,
      },
      web: {
        boxShadow: '0 8px 24px rgba(9, 8, 7, 0.18)',
      } as any,
    }),
  },
});
