import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Star } from 'lucide-react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { colors, fonts, gradients, radius, size, softShadow, space } from '../theme/tokens';

export const Screen: React.FC<{ children: React.ReactNode; scroll?: boolean; padded?: boolean; bottomPad?: number; bg?: string }> = ({
  children,
  scroll = true,
  padded = true,
  bottomPad = 120,
  bg = colors.bg,
}) => (
  <SafeAreaView style={{ flex: 1, backgroundColor: bg }} edges={['top', 'left', 'right']}>
    {scroll ? (
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: bottomPad }}>
        <View style={[padded && { paddingHorizontal: space.screenX }, { gap: space.x3 }]}>{children}</View>
      </ScrollView>
    ) : (
      <View style={{ flex: 1, paddingHorizontal: padded ? space.screenX : 0 }}>{children}</View>
    )}
  </SafeAreaView>
);

export const Card: React.FC<{ children: React.ReactNode; style?: any; onPress?: () => void; padded?: boolean }> = ({
  children,
  style,
  onPress,
  padded = true,
}) => {
  const base = [s.card, padded && { padding: space.x4 }, style];
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [base, pressed && { transform: [{ scale: 0.995 }], opacity: 0.95 }]}>
        {children}
      </Pressable>
    );
  }
  return <View style={base}>{children}</View>;
};

export const H1: React.FC<{ children: React.ReactNode; style?: any }> = ({ children, style }) => <Text style={[t.h1, style]}>{children}</Text>;
export const H2: React.FC<{ children: React.ReactNode; style?: any }> = ({ children, style }) => <Text style={[t.h2, style]}>{children}</Text>;
export const Body: React.FC<{ children: React.ReactNode; style?: any }> = ({ children, style }) => <Text style={[t.body, style]}>{children}</Text>;
export const Dim: React.FC<{ children: React.ReactNode; style?: any }> = ({ children, style }) => <Text style={[t.dim, style]}>{children}</Text>;

export const Section: React.FC<{ title: string; action?: string; onPress?: () => void; style?: any }> = ({ title, action, onPress, style }) => (
  <View style={[s.section, style]}>
    <Text style={t.h3}>{title}</Text>
    {action ? (
      <Pressable onPress={onPress} hitSlop={8}>
        <Text style={t.link}>{action}</Text>
      </Pressable>
    ) : null}
  </View>
);

export const Pill: React.FC<{ label: string; tone?: 'primary' | 'mint' | 'amber' | 'rose' | 'neutral' | 'gold'; icon?: React.ReactNode; style?: any }> = ({
  label,
  tone = 'neutral',
  icon,
  style,
}) => {
  const map: any = {
    primary: { bg: colors.primarySoft, fg: colors.primary },
    mint: { bg: colors.mintSoft, fg: '#039B70' },
    amber: { bg: colors.amberSoft, fg: '#B77800' },
    rose: { bg: colors.roseSoft, fg: colors.rose },
    gold: { bg: '#FFF7E3', fg: '#9A6B00' },
    neutral: { bg: colors.lineSoft, fg: colors.muted },
  };
  const c = map[tone];
  return (
    <View style={[s.pill, { backgroundColor: c.bg }, style]}>
      {icon}
      <Text style={[t.pill, { color: c.fg }]}>{label}</Text>
    </View>
  );
};

export const Btn: React.FC<{
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'soft' | 'ghost' | 'mint';
  icon?: React.ReactNode;
  style?: any;
  small?: boolean;
}> = ({ label, onPress, variant = 'primary', icon, style, small }) => {
  const height = small ? 42 : 54;
  if (variant === 'primary') {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [{ opacity: pressed ? 0.92 : 1 }, style]}>
        <LinearGradient colors={gradients.hero as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.btn, { height, borderRadius: radius.md }]}>
          {icon}
          <Text numberOfLines={1} style={[t.btn, { color: '#fff' }]}>{label}</Text>
        </LinearGradient>
      </Pressable>
    );
  }
  const map: any = {
    soft: { bg: colors.primarySoft, fg: colors.primary },
    ghost: { bg: colors.white, fg: colors.ink2 },
    mint: { bg: colors.mintSoft, fg: '#039B70' },
  };
  const c = map[variant];
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.btn, { height, backgroundColor: c.bg, opacity: pressed ? 0.9 : 1 }, style]}>
      {icon}
      <Text numberOfLines={1} style={[t.btn, { color: c.fg }]}>{label}</Text>
    </Pressable>
  );
};

export const Avatar: React.FC<{ name: string; size?: number; tone?: string; ring?: boolean }> = ({ name, size: d = 48, tone = colors.primarySoft, ring }) => {
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('');
  return (
    <View
      style={{
        width: d,
        height: d,
        borderRadius: d / 2,
        backgroundColor: tone,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: ring ? 3 : 0,
        borderColor: colors.white,
      }}
    >
      <Text style={{ fontFamily: fonts.kufi, fontSize: d * 0.34, color: colors.primary }}>{initials}</Text>
    </View>
  );
};

export const Stars: React.FC<{ value: number; count?: number; size?: number }> = ({ value, count, size: st = 12 }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
    <Star size={st} color={colors.gold} fill={colors.gold} />
    <Text style={t.rating}>{value}</Text>
    {count !== undefined ? <Text style={t.count}>({count})</Text> : null}
  </View>
);

export const Progress: React.FC<{ value: number; tone?: string; height?: number; track?: string }> = ({ value, tone = colors.primary, height = 8, track = colors.lineSoft }) => (
  <View style={{ height, borderRadius: height, backgroundColor: track, overflow: 'hidden' }}>
    <View style={{ height, width: `${Math.max(0, Math.min(1, value)) * 100}%`, borderRadius: height, backgroundColor: tone }} />
  </View>
);

export const Chip: React.FC<{ label: string; active?: boolean; onPress?: () => void }> = ({ label, active, onPress }) => (
  <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: colors.primary, borderColor: colors.primary, ...softShadow }]}>
    <Text style={[t.chip, { color: active ? '#fff' : colors.ink2 }]}>{label}</Text>
  </Pressable>
);

export const Field: React.FC<TextInputProps & { icon?: React.ReactNode; style?: ViewStyle }> = ({ icon, style, ...rest }) => (
  <View style={[s.field, style]}>
    {icon}
    <TextInput placeholderTextColor={colors.faint} style={t.input} {...rest} />
  </View>
);

export const Spark: React.FC<{ data: number[]; height?: number; color?: string }> = ({ data, height = 64, color = colors.primary }) => {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const span = max - min || 1;
  const pts = data.map((d, i) => {
    const x = 100 - (i / Math.max(1, data.length - 1)) * 100;
    const y = 34 - ((d - min) / span) * 26;
    return `${x},${y}`;
  });
  return (
    <View style={{ height }}>
      <Svg width="100%" height={height} viewBox="0 0 100 40" preserveAspectRatio="none">
        <Polyline points={`0,40 ${pts.join(' ')} 100,40`} fill="rgba(91,75,255,0.08)" stroke="none" />
        <Polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
      </Svg>
    </View>
  );
};

export const Ring: React.FC<{ size?: number; stroke?: number; value: number; color?: string; track?: string; children?: React.ReactNode }> = ({
  size: d = 80,
  stroke = 8,
  value,
  color = colors.primary,
  track = colors.lineSoft,
  children,
}) => {
  const r = (d - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ width: d, height: d, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={d} height={d} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={d / 2} cy={d / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <Circle cx={d / 2} cy={d / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeDasharray={`${c}`} strokeDashoffset={c * (1 - Math.max(0, Math.min(1, value)))} strokeLinecap="round" />
      </Svg>
      {children}
    </View>
  );
};

export const Divider: React.FC<{ style?: any }> = ({ style }) => <View style={[{ height: 1, backgroundColor: colors.lineSoft }, style]} />;

export const t = StyleSheet.create({
  h1: { fontFamily: fonts.display, fontSize: size.h1, color: colors.ink, textAlign: 'right', lineHeight: 34 },
  h2: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.ink, textAlign: 'right', lineHeight: 27 },
  h3: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.ink, textAlign: 'right' },
  body: { fontFamily: fonts.body, fontSize: size.body, color: colors.ink2, textAlign: 'right', lineHeight: 21 },
  dim: { fontFamily: fonts.body, fontSize: size.small, color: colors.muted, textAlign: 'right', lineHeight: 18 },
  link: { fontFamily: fonts.medium, fontSize: size.small, color: colors.primary, textAlign: 'left' },
  pill: { fontFamily: fonts.medium, fontSize: size.tiny },
  btn: { fontFamily: fonts.bold, fontSize: 15 },
  chip: { fontFamily: fonts.medium, fontSize: size.small },
  rating: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.ink },
  count: { fontFamily: fonts.body, fontSize: 10.5, color: colors.faint },
  input: { flex: 1, fontFamily: fonts.body, fontSize: size.body, color: colors.ink, textAlign: 'right', paddingVertical: 0 },
});

const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, ...softShadow },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.x2, marginBottom: space.x3 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: space.x5, borderRadius: radius.md },
  chip: { paddingHorizontal: 15, height: 38, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 54, borderRadius: radius.md, backgroundColor: colors.white, paddingHorizontal: space.x4, ...softShadow },
});
