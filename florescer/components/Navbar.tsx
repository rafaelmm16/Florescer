import React, { useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Platform,
  Text,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, usePathname } from 'expo-router';
import { useTheme } from './ThemeContext';
import { fontFamily } from '../constants/typography';

interface NavButtonProps {
  href: string;
  iconName: keyof typeof Ionicons.glyphMap;
  label: string;
  isActive: boolean;
}

const NavButton: React.FC<NavButtonProps> = ({ href, iconName, label, isActive }) => {
  const router = useRouter();
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.92,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      friction: 4,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    if (!isActive) {
      router.push(href as any);
    }
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.button,
          isActive && styles.activeButton,
        ]}
        activeOpacity={0.85}
        accessibilityLabel={label}
      >
        <Ionicons
          name={isActive ? iconName : (`${iconName}-outline` as any)}
          size={19}
          color={isActive ? '#090807' : '#A8A6A2'}
        />
        <Text
          style={[
            styles.buttonLabel,
            {
              color: isActive ? '#090807' : '#A8A6A2',
              fontFamily: isActive ? fontFamily.semiBold : fontFamily.medium,
            },
          ]}
        >
          {label}
        </Text>
        {isActive && <View style={styles.activeSolarDot} />}
      </TouchableOpacity>
    </Animated.View>
  );
};

export default function Navbar() {
  const pathname = usePathname();
  const { isDark } = useTheme();

  const navItems = [
    { href: '/', icon: 'flower' as const, label: 'Hoje' },
    { href: '/raid', icon: 'flame' as const, label: 'Raid' },
    { href: '/completed', icon: 'sparkles' as const, label: 'Insights' },
    { href: '/settings', icon: 'person' as const, label: 'Perfil' },
  ];

  return (
    <View style={styles.navbarWrapper} pointerEvents="box-none">
      <View
        style={[
          styles.container,
          {
            backgroundColor: isDark ? '#1A1816' : '#090807',
            borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
            borderWidth: isDark ? 1 : 0,
          },
        ]}
      >
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <NavButton
              key={item.href}
              href={item.href}
              iconName={item.icon}
              label={item.label}
              isActive={isActive}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  navbarWrapper: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 26 : 18,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 100,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '92%',
    maxWidth: 400,
    height: 62,
    borderRadius: 9999,
    paddingHorizontal: 6,
    ...Platform.select({
      ios: {
        shadowColor: '#090807',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.22,
        shadowRadius: 22,
      },
      android: {
        elevation: 8,
      },
      web: {
        boxShadow: '0 10px 28px rgba(9, 8, 7, 0.24)',
      } as any,
    }),
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 9999,
    gap: 5,
  },
  activeButton: {
    backgroundColor: '#FFFFFF',
  },
  buttonLabel: {
    fontSize: 12.5,
    letterSpacing: -0.1,
  },
  activeSolarDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#E85D22',
    marginLeft: 1,
  },
});
