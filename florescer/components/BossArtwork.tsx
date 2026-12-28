import React, { useEffect, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop, Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { BossArchetype, EquippedCosmetics } from '../types/raid';
import { getCosmeticById } from '../constants/bosses';
import { fontFamily } from '../constants/typography';

interface HalftoneBossProps {
  archetype: BossArchetype;
  hpRatio: number; // 0..1
  defeated?: boolean;
  accentColor?: string;
  coreColor?: string;
  size?: number;
  isDark?: boolean;
  /** Increment or pass timestamp to trigger hit shake & floating damage popup */
  hitNonce?: number;
  lastDamage?: number | null;
  lastHitCrit?: boolean;
  /** Increment or pass timestamp to trigger boss counter-attack lunge */
  counterNonce?: number;
}

interface DotPoint {
  x: number;
  y: number;
  r: number;
  fill: string;
  opacity: number;
}

/**
 * Stippled halftone dot-matrix Boss illustration in Florescer's Solar Bloom RPG style.
 * Supports 4 distinct silhouettes (specter, golem, hydra, titan), hit-shake, floating damage,
 * and progressive visual wear as boss HP drops.
 */
export function HalftoneBoss({
  archetype,
  hpRatio,
  defeated = false,
  accentColor = '#E85D22',
  coreColor = '#FFB067',
  size = 176,
  isDark = false,
  hitNonce = 0,
  lastDamage = null,
  lastHitCrit = false,
  counterNonce = 0,
}: HalftoneBossProps) {
  const floatAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const lungeAnim = useRef(new Animated.Value(1)).current;
  const popupOpacity = useRef(new Animated.Value(0)).current;
  const popupY = useRef(new Animated.Value(0)).current;

  // Idle breathing / levitation
  useEffect(() => {
    if (defeated) {
      floatAnim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -6,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [defeated]);

  // Hit shake + floating damage popup
  useEffect(() => {
    if (!hitNonce) return;

    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: -10, duration: 45, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 5, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 55, useNativeDriver: true }),
    ]).start();

    popupOpacity.setValue(1);
    popupY.setValue(0);
    Animated.parallel([
      Animated.timing(popupY, {
        toValue: -38,
        duration: 950,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(520),
        Animated.timing(popupOpacity, {
          toValue: 0,
          duration: 430,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [hitNonce]);

  // Boss counter-attack lunge
  useEffect(() => {
    if (!counterNonce) return;
    Animated.sequence([
      Animated.timing(lungeAnim, { toValue: 1.16, duration: 150, useNativeDriver: true }),
      Animated.spring(lungeAnim, { toValue: 1, friction: 4, tension: 80, useNativeDriver: true }),
    ]).start();
  }, [counterNonce]);

  const dots = useMemo(() => {
    const cx = size / 2;
    const cy = size / 2;
    const result: DotPoint[] = [];
    const inkColor = isDark ? '#F5F4F2' : '#090807';
    const mutedColor = isDark ? '#3A3835' : '#C9C6C1';
    const clampedHp = Math.max(0, Math.min(1, hpRatio));

    if (defeated) {
      // Dispersed serene golden ring when defeated
      for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * Math.PI * 2;
        const rDist = size * (0.28 + (i % 3) * 0.06);
        result.push({
          x: cx + Math.cos(angle) * rDist,
          y: cy + Math.sin(angle) * rDist,
          r: i % 2 === 0 ? 2.4 : 1.5,
          fill: i % 2 === 0 ? coreColor : accentColor,
          opacity: 0.65,
        });
      }
      return result;
    }

    const rings = 7;
    const maxR = size * 0.41;

    for (let ring = 1; ring <= rings; ring++) {
      const t = ring / rings;
      const count = ring * 6;

      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 - Math.PI / 2;

        // Archetype silhouette modulation
        let radialScale = 1;
        if (archetype === 'specter') {
          // Hooded wispy lobes + tail
          radialScale = 0.85 + 0.22 * Math.sin(angle * 3) + (Math.sin(angle) > 0.3 ? 0.16 : 0);
        } else if (archetype === 'golem') {
          // Broad geometric hexagonal shoulders
          radialScale = 0.92 + 0.14 * Math.cos(angle * 6);
        } else if (archetype === 'hydra') {
          // Three spiky outer crests
          radialScale = 0.8 + 0.26 * Math.abs(Math.cos(angle * 1.5));
        } else {
          // Titan: imposing solar eclipse crown spikes
          radialScale = 0.88 + 0.18 * Math.cos(angle * 8);
        }

        // Progressive fracturing as HP drops
        const fractureMask = (ring * 7 + i * 13) % 10;
        const isFractured = clampedHp < 0.5 && ring >= 5 && fractureMask > clampedHp * 18;

        const dist = t * maxR * radialScale;
        const x = cx + Math.cos(angle) * dist;
        const y = cy + Math.sin(angle) * dist;

        let fill = inkColor;
        let opacity = 0.86;
        if (isFractured) {
          fill = mutedColor;
          opacity = 0.25;
        } else if (t < 0.35) {
          fill = coreColor;
          opacity = 0.95;
        } else if (t < 0.68) {
          fill = accentColor;
          opacity = 0.9;
        } else {
          fill = inkColor;
          opacity = 0.82;
        }

        const baseDotR = (size / 176) * (t < 0.4 ? 2.8 : t < 0.75 ? 2.35 : 1.9);
        result.push({
          x,
          y,
          r: isFractured ? baseDotR * 0.65 : baseDotR,
          fill,
          opacity,
        });
      }
    }

    return result;
  }, [archetype, hpRatio, defeated, accentColor, coreColor, size, isDark]);

  const cx = size / 2;
  const cy = size / 2;
  const eyeColor = isDark ? '#090807' : '#FFFFFF';

  return (
    <View style={[styles.bossWrapper, { width: size, height: size }]}>
      <Animated.View
        style={{
          width: size,
          height: size,
          transform: [
            { translateY: floatAnim },
            { translateX: shakeAnim },
            { scale: lungeAnim },
          ],
        }}
      >
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Defs>
            <RadialGradient id="bossCoreAura" cx="50%" cy="50%" r="48%">
              <Stop offset="0%" stopColor={coreColor} stopOpacity={defeated ? 0.28 : 0.45} />
              <Stop offset="55%" stopColor={accentColor} stopOpacity={defeated ? 0.08 : 0.18} />
              <Stop offset="100%" stopColor={accentColor} stopOpacity={0} />
            </RadialGradient>
          </Defs>

          <Circle cx={cx} cy={cy} r={size * 0.46} fill="url(#bossCoreAura)" />

          {dots.map((d, idx) => (
            <Circle key={idx} cx={d.x} cy={d.y} r={d.r} fill={d.fill} opacity={d.opacity} />
          ))}

          {/* Boss Expressive Core / Eyes */}
          {!defeated ? (
            <>
              <Circle cx={cx} cy={cy} r={size * 0.125} fill={isDark ? '#F5F4F2' : '#090807'} />
              <Circle cx={cx - size * 0.042} cy={cy - size * 0.01} r={size * 0.022} fill={coreColor} />
              <Circle cx={cx + size * 0.042} cy={cy - size * 0.01} r={size * 0.022} fill={coreColor} />
              <Path
                d={`M ${cx - size * 0.045} ${cy + size * 0.042} Q ${cx} ${cy + size * 0.018} ${cx + size * 0.045} ${cy + size * 0.042}`}
                stroke={eyeColor}
                strokeWidth={2}
                strokeLinecap="round"
                fill="none"
              />
            </>
          ) : (
            <Circle cx={cx} cy={cy} r={size * 0.11} fill={accentColor} opacity={0.18} />
          )}
        </Svg>

        {defeated && (
          <View style={styles.defeatedBadgeOverlay}>
            <Ionicons name="trophy" size={34} color={accentColor} />
          </View>
        )}
      </Animated.View>

      {/* Floating Damage Popup */}
      {lastDamage !== null && lastDamage > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.damagePopup,
            {
              opacity: popupOpacity,
              transform: [{ translateY: popupY }],
              backgroundColor: lastHitCrit ? '#E85D22' : '#090807',
            },
          ]}
        >
          <Text style={styles.damagePopupText}>
            {lastHitCrit ? `CRÍTICO -${lastDamage}` : `-${lastDamage} HP`}
          </Text>
        </Animated.View>
      )}
    </View>
  );
}

interface BossHealthBarProps {
  currentHp: number;
  maxHp: number;
  accentColor?: string;
  isDark?: boolean;
}

export function BossHealthBar({
  currentHp,
  maxHp,
  accentColor = '#E85D22',
  isDark = false,
}: BossHealthBarProps) {
  const ratio = maxHp > 0 ? Math.max(0, Math.min(1, currentHp / maxHp)) : 0;
  const pct = Math.round(ratio * 100);
  const widthAnim = useRef(new Animated.Value(ratio)).current;

  useEffect(() => {
    Animated.spring(widthAnim, {
      toValue: ratio,
      friction: 8,
      tension: 60,
      useNativeDriver: false,
    }).start();
  }, [ratio]);

  const animatedWidth = widthAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.hpBarWrapper}>
      <View style={styles.hpHeaderRow}>
        <Text style={[styles.hpLabel, { color: isDark ? '#A8A6A2' : '#615E59' }]}>
          VIDA DO CHEFÃO
        </Text>
        <Text style={[styles.hpNumbers, { color: isDark ? '#F5F4F2' : '#090807' }]}>
          {currentHp.toLocaleString('pt-BR')} / {maxHp.toLocaleString('pt-BR')} HP ({pct}%)
        </Text>
      </View>

      <View
        style={[
          styles.hpTrack,
          { backgroundColor: isDark ? '#252320' : '#EBEAE8' },
        ]}
      >
        <Animated.View
          style={[
            styles.hpFill,
            {
              width: animatedWidth,
              backgroundColor: ratio <= 0.25 ? '#CD401C' : accentColor,
            },
          ]}
        />
        {/* Segmented halftone dividers */}
        <View style={styles.hpSegmentsOverlay} pointerEvents="none">
          {[1, 2, 3, 4].map((seg) => (
            <View
              key={seg}
              style={[
                styles.hpSegmentTick,
                { backgroundColor: isDark ? 'rgba(9,8,7,0.45)' : 'rgba(255,255,255,0.55)' },
              ]}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

interface MemberAvatarAuraProps {
  name: string;
  equipped: EquippedCosmetics;
  isStunned?: boolean;
  isDark?: boolean;
  size?: number;
}

export function MemberAvatarAura({
  name,
  equipped,
  isStunned = false,
  isDark = false,
  size = 44,
}: MemberAvatarAuraProps) {
  const auraItem = getCosmeticById(equipped.aura);
  const emblemItem = getCosmeticById(equipped.emblem);
  const initials = (name || 'G')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const auraColor = auraItem?.accentColor || null;

  return (
    <View style={{ width: size + 8, height: size + 8, alignItems: 'center', justifyContent: 'center' }}>
      {auraColor && !isStunned && (
        <Svg
          width={size + 8}
          height={size + 8}
          viewBox={`0 0 ${size + 8} ${size + 8}`}
          style={StyleSheet.absoluteFill}
        >
          {Array.from({ length: 12 }, (_, i) => {
            const angle = (i / 12) * Math.PI * 2;
            const r = (size + 4) / 2;
            return (
              <Circle
                key={i}
                cx={(size + 8) / 2 + Math.cos(angle) * r}
                cy={(size + 8) / 2 + Math.sin(angle) * r}
                r={i % 2 === 0 ? 2 : 1.3}
                fill={auraColor}
                opacity={0.9}
              />
            );
          })}
        </Svg>
      )}

      <View
        style={[
          styles.avatarCore,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: isStunned
              ? isDark
                ? '#2B1A18'
                : '#FDECE8'
              : isDark
              ? '#24221F'
              : '#090807',
            borderColor: auraColor || 'transparent',
            borderWidth: auraColor ? 1.5 : 0,
          },
        ]}
      >
        <Text
          style={[
            styles.avatarInitials,
            { color: isStunned ? '#CD401C' : '#FFFFFF' },
          ]}
        >
          {initials}
        </Text>
      </View>

      {emblemItem && (
        <View
          style={[
            styles.emblemMiniBadge,
            { backgroundColor: emblemItem.accentColor },
          ]}
        >
          <Ionicons name={emblemItem.icon as any} size={10} color="#FFFFFF" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bossWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  defeatedBadgeOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  damagePopup: {
    position: 'absolute',
    top: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 9999,
  },
  damagePopupText: {
    color: '#FFFFFF',
    fontFamily: fontFamily.bold,
    fontSize: 13,
    letterSpacing: 0.3,
  },
  hpBarWrapper: {
    width: '100%',
    marginTop: 8,
  },
  hpHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 7,
  },
  hpLabel: {
    fontFamily: fontFamily.bold,
    fontSize: 10.5,
    letterSpacing: 0.9,
  },
  hpNumbers: {
    fontFamily: fontFamily.bold,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  hpTrack: {
    height: 14,
    borderRadius: 9999,
    overflow: 'hidden',
    position: 'relative',
  },
  hpFill: {
    height: '100%',
    borderRadius: 9999,
  },
  hpSegmentsOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
  },
  hpSegmentTick: {
    width: 2,
    height: '100%',
  },
  avatarCore: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontFamily: fontFamily.bold,
    fontSize: 14,
    letterSpacing: 0.3,
  },
  emblemMiniBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
});
