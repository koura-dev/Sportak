import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Target, User } from 'lucide-react-native';
import { Btn, Chip, Field, Screen } from '../components/ui';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';

const goals = ['أخس وزن', 'أضخم عضل', 'أشد الجسم', 'أتحسن في رياضة', 'لياقة عامة'];
const levels = ['مبتدئ', 'متوسط', 'متقدم'];

export const SignupScreen: React.FC<any> = ({ navigation }) => {
  const [goal, setGoal] = useState('أشد الجسم');
  const [level, setLevel] = useState('متوسط');
  return (
    <Screen bottomPad={40}>
      <View style={s.top}>
        <Pressable onPress={() => navigation?.goBack?.()} style={s.back}><ArrowRight size={20} color={colors.ink2} /></Pressable>
        <Text style={s.step}>1 / 2</Text>
      </View>
      <Text style={s.title}>بياناتك وهدفك</Text>
      <Text style={s.sub}>الكابتن بيستخدم البيانات دي عشان يبني برنامجك من أول أسبوع.</Text>

      <View style={{ marginTop: 24, gap: 16 }}>
        <View>
          <Text style={s.label}>الاسم</Text>
          <Field placeholder="اسمك" defaultValue="محمد قوره" icon={<User size={18} color={colors.faint} />} />
        </View>
        <View>
          <Text style={s.label}>هدفك</Text>
          <View style={s.chips}>
            {goals.map((g) => <Chip key={g} label={g} active={goal === g} onPress={() => setGoal(g)} />)}
          </View>
        </View>
        <View>
          <Text style={s.label}>مستواك</Text>
          <View style={s.chips}>
            {levels.map((l) => <Chip key={l} label={l} active={level === l} onPress={() => setLevel(l)} />)}
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Text style={s.label}>الوزن (كجم)</Text><Field defaultValue="78" keyboardType="numeric" /></View>
          <View style={{ flex: 1 }}><Text style={s.label}>الطول (سم)</Text><Field defaultValue="176" keyboardType="numeric" /></View>
        </View>
        <View style={s.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={s.icon}><Target size={17} color={colors.mint} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.cardTitle}>هدفك في 3 شهور</Text>
              <Text style={s.cardSub}>72 كجم · نفس اللي اخترته</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={{ marginTop: 24 }}>
        <Btn label="التالي" onPress={() => navigation?.replace?.('Tabs')} />
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  step: { fontFamily: fonts.kufi, fontSize: size.small, color: colors.faint, letterSpacing: 1 },
  title: { fontFamily: fonts.display, fontSize: 25, color: colors.ink, textAlign: 'right', marginTop: 20 },
  sub: { fontFamily: fonts.body, fontSize: size.small, color: colors.muted, textAlign: 'right', marginTop: 8, lineHeight: 20 },
  label: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink2, textAlign: 'right', marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: { backgroundColor: colors.white, borderRadius: radius.md, padding: 14, ...softShadow },
  icon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.mintSoft, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  cardSub: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 2 },
});
