import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

interface HalftoneBloomProps {
  /** Total petals in the flower (e.g., 12 for daily bloom, 4 for insights) */
  totalPetals?: number;
  /** Number of opened/lit petals */
  openedPetals?: number;
  /** SVG canvas size in px */
  size?: number;
  /** Dark mode flag */
  isDark?: boolean;
}

/**
 * Stippled halftone dot-matrix blooming flower inspired by organic mindfulness design.
 * Opened petals ignite from a warm solar-orange core radiating outward into obsidian tips.
 * Unopened petals remain whisper-faint stippled dots.
 */
export function HalftoneBloom({
  totalPetals = 12,
  openedPetals = 0,
  size = 148,
  isDark = false,
}: HalftoneBloomProps) {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(pulse, { toValue: 1.05, useNativeDriver: true, friction: 6, tension: 120 }),
      Animated.spring(pulse, { toValue: 1, useNativeDriver: true, friction: 7, tension: 80 }),
    ]).start();
  }, [openedPetals]);
  const dots = useMemo(() => {
    const cx = size / 2;
    const cy = size / 2;
    const maxR = size * 0.44;
    const result: { x: number; y: number; r: number; fill: string; opacity: number }[] = [];

    const petals = Math.max(4, Math.min(12, totalPetals));
    const rings = petals <= 4 ? 7 : 6;

    // Warm center core dots
    const hasOpen = openedPetals > 0;
    result.push({
      x: cx,
      y: cy,
      r: size * 0.032,
      fill: hasOpen ? '#FFB067' : isDark ? '#3A3835' : '#CFCBC6',
      opacity: hasOpen ? 0.95 : 0.6,
    });

    for (let p = 0; p < petals; p++) {
      const baseAngle = (p / petals) * Math.PI * 2 - Math.PI / 2;
      const isOpened = p < openedPetals;

      for (let ring = 1; ring <= rings; ring++) {
        const t = ring / rings; // 0..1 outward along petal
        const dist = size * 0.08 + t * (maxR - size * 0.08);
        // Petal width profile: wider in the middle, tapered at base & tip
        const widthProfile = Math.sin(t * Math.PI);
        const cols = ring === 1 || ring === rings ? 1 : ring === 2 || ring === rings - 1 ? 3 : 5;
        const spreadAngle = (Math.PI / petals) * 0.68 * widthProfile;

        for (let c = 0; c < cols; c++) {
          const offsetNorm = cols === 1 ? 0 : (c / (cols - 1)) * 2 - 1; // -1..1
          const angle = baseAngle + offsetNorm * spreadAngle;
          const x = cx + Math.cos(angle) * dist;
          const y = cy + Math.sin(angle) * dist;

          // Dot radius tapers smoothly toward edges & tips
          const edgeFactor = 1 - Math.abs(offsetNorm) * 0.42;
          const baseDotR = (size / 148) * (petals <= 4 ? 2.55 : 2.15);
          const r = Math.max(0.85, baseDotR * (0.55 + 0.6 * widthProfile) * edgeFactor);

          let fill: string;
          let opacity: number;

          if (!isOpened) {
            fill = isDark ? '#3A3835' : '#C9C6C1';
            opacity = 0.28 + (1 - t) * 0.22;
          } else {
            // Solar-orange core -> burnt terracotta -> obsidian tip
            if (t < 0.34) {
              fill = '#FFB067';
              opacity = 0.95;
            } else if (t < 0.62) {
              fill = '#E85D22';
              opacity = 0.92;
            } else if (t < 0.8) {
              fill = isDark ? '#CD401C' : '#50261F';
              opacity = 0.88;
            } else {
              fill = isDark ? '#F5F4F2' : '#090807';
              opacity = 0.85;
            }
          }

          result.push({ x, y, r, fill, opacity });
        }
      }
    }

    return result;
  }, [totalPetals, openedPetals, size, isDark]);

  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale: pulse }],
      }}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {openedPetals > 0 && (
          <Defs>
            <RadialGradient id="solarBloomGlow" cx="50%" cy="50%" r="45%">
              <Stop offset="0%" stopColor="#FFB067" stopOpacity={isDark ? 0.35 : 0.42} />
              <Stop offset="55%" stopColor="#E85D22" stopOpacity={isDark ? 0.14 : 0.16} />
              <Stop offset="100%" stopColor="#E85D22" stopOpacity={0} />
            </RadialGradient>
          </Defs>
        )}
        {openedPetals > 0 && (
          <Circle cx={size / 2} cy={size / 2} r={size * 0.4} fill="url(#solarBloomGlow)" />
        )}
        {dots.map((d, idx) => (
          <Circle key={idx} cx={d.x} cy={d.y} r={d.r} fill={d.fill} opacity={d.opacity} />
        ))}
      </Svg>
    </Animated.View>
  );
}

interface DottedProgressRingProps {
  /** Progress ratio 0..1 */
  progress: number;
  size?: number;
  dotCount?: number;
  isDark?: boolean;
  children?: React.ReactNode;
}

/**
 * Circular dotted progress ring with obsidian elapsed dots,
 * a glowing solar-orange playhead dot, and a warm ambient center aura.
 */
export function DottedProgressRing({
  progress,
  size = 210,
  dotCount = 48,
  isDark = false,
  children,
}: DottedProgressRingProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.43;
  const activeCount = Math.round(clamped * dotCount);

  const dots = useMemo(() => {
    return Array.from({ length: dotCount }, (_, i) => {
      const angle = (i / dotCount) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      const isPlayhead = i === Math.min(activeCount, dotCount - 1) && clamped > 0;
      const isElapsed = i < activeCount;

      return { x, y, isPlayhead, isElapsed };
    });
  }, [dotCount, cx, cy, radius, activeCount, clamped]);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="timerSolarAura" cx="50%" cy="50%" r="48%">
            <Stop offset="0%" stopColor="#FFB067" stopOpacity={isDark ? 0.24 : 0.34} />
            <Stop offset="55%" stopColor="#E85D22" stopOpacity={isDark ? 0.08 : 0.12} />
            <Stop offset="100%" stopColor="#E85D22" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={cx} cy={cy} r={size * 0.36} fill="url(#timerSolarAura)" />

        {dots.map((d, idx) => {
          if (d.isPlayhead) {
            return (
              <React.Fragment key={idx}>
                <Circle cx={d.x} cy={d.y} r={8} fill="#E85D22" opacity={0.22} />
                <Circle cx={d.x} cy={d.y} r={4.5} fill="#E85D22" />
              </React.Fragment>
            );
          }
          return (
            <Circle
              key={idx}
              cx={d.x}
              cy={d.y}
              r={d.isElapsed ? 2.4 : 2}
              fill={
                d.isElapsed
                  ? isDark
                    ? '#F5F4F2'
                    : '#090807'
                  : isDark
                  ? '#353330'
                  : '#D6D6D6'
              }
            />
          );
        })}
      </Svg>
      <View style={styles.ringCenter}>{children}</View>
    </View>
  );
}

interface TenDotMeterProps {
  /** Ratio 0..1 */
  ratio: number;
  /** True when rendered on an inverted obsidian-black card */
  inverted?: boolean;
  /** Dark mode flag */
  isDark?: boolean;
  dotCount?: number;
}

/**
 * 10-dot horizontal score/progress meter.
 * On white cards: obsidian filled dots + light gray unfilled dots.
 * On inverted obsidian cards: vibrant solar-orange (#E85D22) filled dots + dark charcoal unfilled dots.
 */
export function TenDotMeter({
  ratio,
  inverted = false,
  isDark = false,
  dotCount = 10,
}: TenDotMeterProps) {
  const filled = Math.round(Math.max(0, Math.min(1, ratio)) * dotCount);

  const filledColor = inverted
    ? '#E85D22'
    : isDark
    ? '#F5F4F2'
    : '#090807';

  const emptyColor = inverted
    ? 'rgba(255, 255, 255, 0.22)'
    : isDark
    ? '#2E2C29'
    : '#DCDAD6';

  return (
    <View style={styles.meterRow}>
      {Array.from({ length: dotCount }, (_, i) => (
        <View
          key={i}
          style={[
            styles.meterDot,
            { backgroundColor: i < filled ? filledColor : emptyColor },
          ]}
        />
      ))}
    </View>
  );
}

interface MicroPetalBadgeProps {
  active?: boolean;
  isDark?: boolean;
  size?: number;
}

/**
 * Tiny circular badge with a miniature halftone spark/petal.
 * Monochrome on light cards; glowing solar-orange on obsidian active/expanded cards.
 */
export function MicroPetalBadge({
  active = false,
  isDark = false,
  size = 28,
}: MicroPetalBadgeProps) {
  const bg = active
    ? 'rgba(232, 93, 34, 0.2)'
    : isDark
    ? 'rgba(255, 255, 255, 0.06)'
    : '#F2F2F2';

  const coreColor = active ? '#FFB067' : isDark ? '#8E8B85' : '#615E59';
  const outerColor = active ? '#E85D22' : isDark ? '#5C5954' : '#A8A6A2';

  const cx = size / 2;
  const cy = size / 2;
  const ringR = size * 0.23;

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle cx={cx} cy={cy} r={2.2} fill={coreColor} />
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const angle = (i / 6) * Math.PI * 2;
          return (
            <Circle
              key={i}
              cx={cx + Math.cos(angle) * ringR}
              cy={cy + Math.sin(angle) * ringR}
              r={1.35}
              fill={outerColor}
            />
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  ringCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  meterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  meterDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
});
