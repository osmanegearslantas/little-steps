import * as Haptics from 'expo-haptics';
import React, { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors, radius, shadow } from '../theme';

export const tap = () => {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};

/** Basınca hafifçe küçülen dokunma alanı */
export function PressableScale({
  onPress,
  children,
  style,
  disabled,
  haptic = true,
  accessibilityLabel,
}: {
  onPress?: () => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  haptic?: boolean;
  accessibilityLabel?: string;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  // Dış kutunun yerleşimi (esneme, genişlik) içteki stile göre olsun
  const flat = StyleSheet.flatten(style) ?? {};
  const outer: { flex?: number; width?: ViewStyle['width']; alignSelf?: ViewStyle['alignSelf'] } = {};
  if (flat.flex != null) outer.flex = flat.flex;
  if (flat.width != null) outer.width = flat.width;
  if (flat.alignSelf != null) outer.alignSelf = flat.alignSelf;
  const to = (v: number) => Animated.spring(scale, { toValue: v, useNativeDriver: true, speed: 40, bounciness: 8 }).start();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      style={Object.keys(outer).length ? outer : undefined}
      onPressIn={() => to(0.95)}
      onPressOut={() => to(1)}
      onPress={() => {
        if (haptic) tap();
        onPress?.();
      }}
    >
      <Animated.View style={[style, { transform: [{ scale }], opacity: disabled ? 0.5 : 1 }]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  style,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'dark';
  icon?: React.ReactNode;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const v = buttonVariants[variant];
  return (
    <PressableScale onPress={onPress} disabled={disabled} style={[styles.btn, v.box, style]}>
      {icon}
      <Text style={[styles.btnText, { color: v.text }]}>{title}</Text>
    </PressableScale>
  );
}

const buttonVariants = {
  primary: { box: { backgroundColor: colors.carrot, ...shadow, shadowColor: colors.carrotDeep, shadowOpacity: 0.3 }, text: '#fff' },
  secondary: { box: { backgroundColor: colors.card, borderWidth: 2, borderColor: colors.line }, text: colors.ink },
  ghost: { box: { backgroundColor: 'transparent' }, text: colors.inkSoft },
  dark: { box: { backgroundColor: colors.ink }, text: '#fff' },
};

export function ProgressBar({ value, color = colors.carrot, track = colors.carrotSoft, height = 10 }: { value: number; color?: string; track?: string; height?: number }) {
  const w = useRef(new Animated.Value(value)).current;
  useEffect(() => {
    Animated.spring(w, { toValue: value, useNativeDriver: false, bounciness: 6 }).start();
  }, [value, w]);
  return (
    <View style={{ height, borderRadius: height, backgroundColor: track, overflow: 'hidden' }}>
      <Animated.View
        style={{
          height,
          borderRadius: height,
          backgroundColor: color,
          width: w.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'], extrapolate: 'clamp' }),
        }}
      />
    </View>
  );
}

export function Chip({ label, color = colors.inkSoft, bg = colors.bgDeep, icon }: { label: string; color?: string; bg?: string; icon?: React.ReactNode }) {
  return (
    <View style={[styles.chip, { backgroundColor: bg }]}>
      {icon}
      <Text style={[styles.chipText, { color }]}>{label}</Text>
    </View>
  );
}

/** Yuvarlak ilerleme halkası (ortasına içerik konur) */
export function ProgressRing({
  value,
  size = 56,
  stroke = 5,
  color = colors.carrot,
  track = colors.carrotSoft,
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        {v > 0 && (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${c} ${c}`}
            strokeDashoffset={c * (1 - v)}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </Svg>
      {children}
    </View>
  );
}

/* ---------- Icons ---------- */

type IconProps = { size?: number; color?: string };

export const CarrotIcon = ({ size = 22 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 32 32">
    <Path d="M16 9 C9 9 7 13 9 18 L15 30 Q16 31.5 17 30 L23 18 C25 13 23 9 16 9 Z" fill={colors.carrot} stroke="#C9531A" strokeWidth={1.4} />
    <Path d="M11.5 15 h4 M12.5 20 h3.5 M17 18 h3.5" stroke="#C9531A" strokeWidth={1.3} strokeLinecap="round" />
    <Path d="M16 9 C14 5 12 4 10 4 C12 6 13 8 15 9 Z" fill={colors.leaf} />
    <Path d="M16 9 C16 5 17 2 19 1 C19 4 18 7 17 9 Z" fill="#58A867" />
    <Path d="M16.5 9 C19 6 21 5 23.5 5.5 C21.5 7 19.5 8.5 17.5 9.5 Z" fill={colors.leaf} />
  </Svg>
);

export const MicIcon = ({ size = 28, color = '#fff' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x={8.5} y={2.5} width={7} height={12} rx={3.5} fill={color} />
    <Path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const PauseIcon = ({ size = 26, color = '#fff' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x={6} y={5} width={4} height={14} rx={1.5} fill={color} />
    <Rect x={14} y={5} width={4} height={14} rx={1.5} fill={color} />
  </Svg>
);

export const CheckIcon = ({ size = 18, color = '#fff' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const CloseIcon = ({ size = 20, color = colors.ink }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 6l12 12M18 6L6 18" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
  </Svg>
);

export const PencilIcon = ({ size = 18, color = colors.inkSoft }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 20h4L19 9l-4-4L4 16v4z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    <Path d="M13.5 6.5l4 4" stroke={color} strokeWidth={2} />
  </Svg>
);

export const TrashIcon = ({ size = 18, color = colors.inkSoft }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const PlusIcon = ({ size = 18, color = colors.carrotDeep }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 5v14M5 12h14" stroke={color} strokeWidth={2.6} strokeLinecap="round" />
  </Svg>
);

export const BellIcon = ({ size = 16, color = colors.inkSoft }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4l2-2zM10 20a2 2 0 0 0 4 0" stroke={color} strokeWidth={2} strokeLinejoin="round" />
  </Svg>
);

export const ClockIcon = ({ size = 14, color = colors.inkSoft }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={2.2} />
    <Path d="M12 7v5l3 2" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
  </Svg>
);

export const KeyboardIcon = ({ size = 22, color = colors.inkSoft }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x={2.5} y={6} width={19} height={12} rx={3} stroke={color} strokeWidth={2} />
    <Path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M8 14h8" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
  </Svg>
);

export const UserIcon = ({ size = 20, color = colors.inkSoft }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={8} r={4} stroke={color} strokeWidth={2.2} />
    <Path d="M4.5 20c.8-4 4-6 7.5-6s6.7 2 7.5 6" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
  </Svg>
);

export const HomeIcon = ({ size = 24, color = colors.inkSoft }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3.5 11L12 4l8.5 7M6 9.5V20h4.5v-5h3v5H18V9.5" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const ListIcon = ({ size = 24, color = colors.inkSoft }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 6.5l1.5 1.5L8 5.5M4 12.5l1.5 1.5L8 11.5M4 18.5l1.5 1.5L8 17.5M11.5 7h8.5M11.5 13h8.5M11.5 19h8.5" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const FocusIcon = ({ size = 24, color = colors.inkSoft }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={12} r={8.5} stroke={color} strokeWidth={2.1} />
    <Circle cx={12} cy={12} r={4.5} stroke={color} strokeWidth={2.1} />
    <Circle cx={12} cy={12} r={1.4} fill={color} />
  </Svg>
);

export const PawIcon = ({ size = 24, color = colors.inkSoft }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 13c-3 0-5.5 2.7-5.5 5 0 1.6 1.4 2.4 3 2 1-.3 1.7-.6 2.5-.6s1.5.3 2.5.6c1.6.4 3-.4 3-2 0-2.3-2.5-5-5.5-5z" fill={color} />
    <Circle cx={6} cy={10} r={2.1} fill={color} />
    <Circle cx={18} cy={10} r={2.1} fill={color} />
    <Circle cx={9.3} cy={5.8} r={2.1} fill={color} />
    <Circle cx={14.7} cy={5.8} r={2.1} fill={color} />
  </Svg>
);

export const SettingsIcon = ({ size = 24, color = colors.inkSoft }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2.8l1.6 2.3 2.7-.7.7 2.7 2.3 1.6-1.2 2.5 1.2 2.5-2.3 1.6-.7 2.7-2.7-.7L12 21.2l-1.6-2.3-2.7.7-.7-2.7-2.3-1.6L5.9 12 4.7 9.5 7 7.9l.7-2.7 2.7.7z"
      stroke={color}
      strokeWidth={2}
      strokeLinejoin="round"
    />
    <Circle cx={12} cy={12} r={3} stroke={color} strokeWidth={2} />
  </Svg>
);

export const SparkleIcon = ({ size = 18, color = colors.lilac }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 2l2.2 6.3L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.7z" fill={color} />
    <Path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" fill={color} />
  </Svg>
);

const styles = StyleSheet.create({
  btn: {
    height: 56,
    borderRadius: radius.pill,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  btnText: { fontSize: 17, fontWeight: '800' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  chipText: { fontSize: 12, fontWeight: '700' },
});
