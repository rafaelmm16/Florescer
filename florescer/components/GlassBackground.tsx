import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { useTheme } from './ThemeContext';

interface GlassBackgroundProps {
  children: React.ReactNode;
}

export default function GlassBackground({ children }: GlassBackgroundProps) {
  const { theme, isDark } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Whisper-subtle warm solar ambient glow */}
      <View
        pointerEvents="none"
        style={[
          styles.ambientGlow,
          {
            backgroundColor: isDark
              ? 'rgba(232, 93, 34, 0.06)'
              : 'rgba(255, 176, 103, 0.08)',
          },
        ]}
      />
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  ambientGlow: {
    position: 'absolute',
    top: -110,
    left: '15%',
    right: '15%',
    height: 240,
    borderRadius: 120,
    ...Platform.select({
      web: {
        filter: 'blur(90px)',
      } as any,
    }),
  },
  content: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
});
