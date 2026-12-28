import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { colors, fonts, gradients, radius, size, space } from '../theme/tokens';

/* ---------------------------------------------------------------- Screen */

export const Screen: React.FC<{
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  bg?: string;
  bottomPad?: number;
  style?: ViewStyle;
}> = ({ children, scroll, padded = true, bg = colors.bg, bottomPad = 110, style }) => {
  const inner = (
    <View style={[padded && { paddingHorizontal: space.screenX }, { gap: space.x3 }, style]}>{children}</View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }} edges={['top', 'left', 'right']}>
      {scroll ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: bottomPad }}
        >
          {inner}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{inner}</View>
      )}
    </SafeAreaView>
  );
};

/* ------------------------------------------------------------------ Text */

export const H1: React.FC<{ children: React.ReactNode; style?: any }> = ({ children, style }) => (
  <Text style={[t.h1, style]}>{children}</Text>
);
export const H2: React.FC<{ children: React.ReactNode; style?: any }> = ({ children, style }) => (
  <Text style={[t.h2, style]}>{children}</Text>
);
export const Label: React.FC<{ children: React.ReactNode; style?: any }> = ({ children, style }) => (
  <Text style={[t.label, style]}>{children}</Text>
);
export const Body: React.FC<{ children: React.ReactNode; style?: any }> = ({ children, style }) => (
  <Text style={[t.body, style]}>{children}</Text>
);
export const Dim: React.FC<{ children: React.ReactNode; style?: any }> = ({ children, style }) => (
  <Text style={[t.dim, style]}>{children}</Text>
);

/* ------------------------------------------------------------------ Card */

export const Card: React.FC<{
  children: React.ReactNode;
  style?: any;
  padded?: boolean;
  tone?: 'flat' | 'raised' | 'accent';
  onPress?: () => void;
}> = ({ children, style, padded = true, tone = 'flat', onPress }) => {
  const base = [
    s.card,
    tone === 'raised' && { backgroundColor: colors.surfaceUp },
    tone === 'accent' && { backgroundColor: colors.accentSoft, borderColor: colors.accentLine },
    padded && { padding: space.x4 },
    style,
  ];
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [base, pressed && { opacity: 0.85 }]}>
        {children}
      </Pressable>
    );
  }
  return <View style={base}>{children}</View>;
};

export const SectionTitle: React.FC<{
  title: string;
  action?: string;
  onPress?: () => void;
  style?: any;
}> = ({ title, action, onPress, style }) => (
  <View style={[s.sectionRow, style]}>
    <View style={s.sectionRight}>
      <View style={s.sectionBar} />
      <Text style={t.h3}>{title}</Text>
    </View>
    {action ? (
      <Pressable onPress={onPress} hitSlop={8}>
        <Text style={t.link}>{action}</Text>
      </Pressable>
    ) : null}
  </View>
);

/* ------------------------------------------------------------------ Bits */

export const Pill: React.FC<{
  label: string;
  tone?: 'accent' | 'success' | 'warn' | 'danger' | 'info' | 'neutral';
  icon?: React.ReactNode;
  style?: any;
}> = ({ label, tone = 'neutral', icon, style }) => {
  const map: Record<string, { bg: string; fg: string }> = {
    accent: { bg: colors.accentSoft, fg: colors.accent },
    success: { bg: colors.successSoft, fg: colors.success },
    warn: { bg: colors.warnSoft, fg: colors.warn },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    info: { bg: colors.infoSoft, fg: colors.info },
    neutral: { bg: 'rgba(151,162,182,0.12)', fg: colors.textDim },
  };
  const c = map[tone];
  return (
    <View style={[s.pill, { backgroundColor: c.bg }, style]}>
      {icon}
      <Text style={[t.pill, { color: c.fg }]}>{label}</Text>
    </View>
  );
};

export const Divider: React.FC<{ style?: any }> = ({ style }) => (
  <View style={[{ height: 1, backgroundColor: colors.lineSoft }, style]} />
);

export const Progress: React.FC<{ value: number; tone?: string; height?: number }> = ({
  value,
  tone = colors.accent,
  height = 6,
}) => (
  <View style={{ height, borderRadius: height, backgroundColor: colors.surfaceUp, overflow: 'hidden' }}>
    <View
      style={{
        height,
        width: `${Math.max(0, Math.min(1, value)) * 100}%`,
        borderRadius: height,
        backgroundColor: tone,
      }}
    />
  </View>
);

export const Avatar: React.FC<{
  name: string;
  size?: number;
  online?: boolean;
  tone?: string;
  image?: string;
}> = ({ name, size = 46, online, tone = colors.surfaceUp }) => {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('');
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: tone,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: colors.line,
        }}
      >
        <Text
          style={{
            fontFamily: fonts.kufi,
            fontSize: size * 0.34,
            color: colors.text,
          }}
        >
          {initials}
        </Text>
      </View>
      {online ? (
        <View
          style={{
            position: 'absolute',
            bottom: 1,
            left: 1,
            width: size * 0.26,
            height: size * 0.26,
            borderRadius: size,
            backgroundColor: colors.success,
            borderWidth: 2,
            borderColor: colors.bg,
          }}
        />
      ) : null}
    </View>
  );
};

/* ---------------------------------------------------------------- Button */

export const Btn: React.FC<{
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'ghost' | 'soft' | 'danger';
  icon?: React.ReactNode;
  full?: boolean;
  style?: any;
  small?: boolean;
}> = ({ label, onPress, variant = 'primary', icon, full, style, small }) => {
  const height = small ? 40 : 52;
  if (variant === 'primary') {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [{ opacity: pressed ? 0.9 : 1 }, full && { flex: 1 }, style]}>
        <LinearGradient
          colors={gradients.accent as any}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[s.btn, { height }]}
        >
          {icon}
          <Text style={[t.btn, { color: '#fff' }]}>{label}</Text>
        </LinearGradient>
      </Pressable>
    );
  }
  const map = {
    ghost: { bg: 'transparent', bd: colors.line, fg: colors.text },
    soft: { bg: colors.surfaceUp, bd: colors.line, fg: colors.text },
    danger: { bg: colors.dangerSoft, bd: 'rgba(255,92,92,0.3)', fg: colors.danger },
  }[variant];
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        { height, backgroundColor: map.bg, borderWidth: 1, borderColor: map.bd, opacity: pressed ? 0.85 : 1 },
        full && { flex: 1 },
        style,
      ]}
    >
      {icon}
      <Text style={[t.btn, { color: map.fg }]}>{label}</Text>
    </Pressable>
  );
};

export const IconBtn: React.FC<{
  children: React.ReactNode;
  onPress?: () => void;
  badge?: boolean;
  style?: any;
}> = ({ children, onPress, badge, style }) => (
  <Pressable onPress={onPress} style={[s.iconBtn, style]}>
    {children}
    {badge ? <View style={s.iconBadge} /> : null}
  </Pressable>
);

/* ------------------------------------------------------------------ Data */

export const StatTile: React.FC<{
  label: string;
  value: string;
  hint?: string;
  hintTone?: string;
  icon?: React.ReactNode;
  style?: any;
}> = ({ label, value, hint, hintTone = colors.success, icon, style }) => (
  <View style={[s.statTile, style]}>
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 }}>
      <Text style={[t.statLabel, { flex: 1 }]} numberOfLines={2}>{label}</Text>
      {icon}
    </View>
    <Text style={t.statValue}>{value}</Text>
    {hint ? <Text style={[t.statHint, { color: hintTone }]}>{hint}</Text> : null}
  </View>
);

export const Bars: React.FC<{ data: number[]; tone?: string; height?: number }> = ({
  data,
  tone = colors.accent,
  height = 34,
}) => {
  const max = Math.max(...data, 1);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', height, gap: 4 }}>
      {data.map((d, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            height: Math.max(4, (d / max) * height),
            borderRadius: 3,
            backgroundColor: i === data.length - 1 ? tone : 'rgba(151,162,182,0.22)',
          }}
        />
      ))}
    </View>
  );
};

export const Ring: React.FC<{
  size?: number;
  stroke?: number;
  value: number;
  color?: string;
  track?: string;
  children?: React.ReactNode;
}> = ({ size: d = 76, stroke = 8, value, color = colors.accent, track = colors.surfaceUp, children }) => {
  const r = (d - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ width: d, height: d, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={d} height={d} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={d / 2} cy={d / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <Circle
          cx={d / 2}
          cy={d / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${c}`}
          strokeDashoffset={c * (1 - Math.max(0, Math.min(1, value)))}
          strokeLinecap="round"
        />
      </Svg>
      {children}
    </View>
  );
};

/* ----------------------------------------------------------------- Input */

export const Field: React.FC<
  TextInputProps & { label?: string; icon?: React.ReactNode; hint?: string; multilineRows?: number }
> = ({ label, icon, hint, multilineRows, style, ...rest }) => (
  <View style={{ gap: 8 }}>
    {label ? <Text style={t.fieldLabel}>{label}</Text> : null}
    <View style={[s.input, multilineRows ? { height: 44 * Math.min(multilineRows, 4), alignItems: 'flex-start', paddingTop: 12 } : null]}>
      {icon}
      <TextInput
        placeholderTextColor={colors.textFaint}
        style={[t.input, style, multilineRows ? { height: '100%', textAlignVertical: 'top' } : null]}
        multiline={Boolean(multilineRows)}
        {...rest}
      />
    </View>
    {hint ? <Text style={[t.dim, { fontSize: size.tiny }]}>{hint}</Text> : null}
  </View>
);

export const Chip: React.FC<{ label: string; active?: boolean; onPress?: () => void }> = ({
  label,
  active,
  onPress,
}) => (
  <Pressable
    onPress={onPress}
    style={[
      s.chip,
      active && { backgroundColor: colors.accent, borderColor: colors.accent },
    ]}
  >
    <Text style={[t.chip, { color: active ? '#fff' : colors.textDim }]}>{label}</Text>
  </Pressable>
);

export const Toggle: React.FC<{ on: boolean; onChange?: () => void }> = ({ on, onChange }) => (
  <Pressable onPress={onChange} style={[s.toggle, on && { backgroundColor: colors.accent, borderColor: colors.accent }]}>
    <View style={[s.knob, { alignSelf: on ? 'flex-start' : 'flex-end' }]} />
  </Pressable>
);

export const Loading: React.FC = () => (
  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
    <ActivityIndicator color={colors.accent} size="large" />
  </View>
);

/* ---------------------------------------------------------------- Styles */

export const t = StyleSheet.create({
  h1: { fontFamily: fonts.display, fontSize: size.h1, color: colors.text, textAlign: 'right', lineHeight: 34 },
  h2: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text, textAlign: 'right', lineHeight: 27 },
  h3: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text, textAlign: 'right' },
  label: { fontFamily: fonts.medium, fontSize: size.small, color: colors.textDim, textAlign: 'right' },
  body: { fontFamily: fonts.body, fontSize: size.body, color: colors.text, textAlign: 'right', lineHeight: 21 },
  dim: { fontFamily: fonts.body, fontSize: size.small, color: colors.textDim, textAlign: 'right', lineHeight: 18 },
  link: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'left' },
  pill: { fontFamily: fonts.medium, fontSize: size.tiny, letterSpacing: 0.2 },
  btn: { fontFamily: fonts.bold, fontSize: 15 },
  statLabel: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right' },
  statValue: { fontFamily: fonts.display, fontSize: 22, color: colors.text, textAlign: 'right', marginTop: 6 },
  statHint: { fontFamily: fonts.medium, fontSize: size.tiny, textAlign: 'right', marginTop: 2 },
  fieldLabel: { fontFamily: fonts.medium, fontSize: size.small, color: colors.textDim, textAlign: 'right' },
  input: { flex: 1, fontFamily: fonts.body, fontSize: size.body, color: colors.text, textAlign: 'right', paddingVertical: 0 },
  chip: { fontFamily: fonts.medium, fontSize: size.small },
});

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space.x2,
    marginBottom: space.x3,
  },
  sectionRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionBar: { width: 3, height: 16, borderRadius: 2, backgroundColor: colors.accent },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: radius.md,
    paddingHorizontal: space.x5,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadge: {
    position: 'absolute',
    top: 9,
    left: 9,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  statTile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: space.x3,
    gap: 2,
    minHeight: 104,
    justifyContent: 'space-between',
  },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceDown,
    paddingHorizontal: space.x3,
  },
  chip: {
    paddingHorizontal: 14,
    height: 34,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggle: {
    width: 44,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceUp,
    padding: 2,
    justifyContent: 'center',
  },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.white },
});
