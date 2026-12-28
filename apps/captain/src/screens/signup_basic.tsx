import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, ChevronDown, User } from 'lucide-react-native';
import { Btn, Chip, Field, Screen } from '../components/ui';
import { colors, fonts, radius, size, space } from '../theme/tokens';

const sports = ['كمال أجسام', 'لياقة وتخسيس', 'كروسفيت', 'ملاكمة', 'سباحة', 'تغذية'];

export const SignupBasicScreen: React.FC<any> = ({ navigation }) => {
  const [sport, setSport] = useState('كمال أجسام');
  return (
    <Screen scroll bottomPad={40}>
      <View style={s.top}>
        <Pressable onPress={() => navigation?.goBack?.()} style={s.back}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.step}>1 / 3</Text>
      </View>

      <Text style={s.title}>بياناتك الأساسية</Text>
      <Text style={s.sub}>اكتب بياناتك زي ما هيظهر للمتدربين في بروفايلك.</Text>

      <View style={{ marginTop: 26, gap: 18 }}>
        <Field label="الاسم الكامل" defaultValue="أحمد سامي" icon={<User size={18} color={colors.textFaint} />} />
        <Field label="رقم الموبايل" value="010 2345 6789" editable={false} hint="متأكد من كود واتساب" />

        <View style={{ gap: 8 }}>
          <Text style={s.label}>المحافظة</Text>
          <View style={s.select}>
            <ChevronDown size={18} color={colors.textFaint} />
            <Text style={s.selectText}>الدقهلية — المنصورة</Text>
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Text style={s.label}>الرياضة الأساسية</Text>
          <View style={s.chips}>
            {sports.map((sp) => (
              <Chip key={sp} label={sp} active={sport === sp} onPress={() => setSport(sp)} />
            ))}
          </View>
        </View>
      </View>

      <View style={s.foot}>
        <Btn label="التالي" onPress={() => navigation?.navigate?.('SignupProfile')} />
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  step: { fontFamily: fonts.kufi, fontSize: size.small, color: colors.textFaint, letterSpacing: 1 },
  title: { fontFamily: fonts.display, fontSize: 25, color: colors.text, textAlign: 'right', marginTop: 22 },
  sub: { fontFamily: fonts.body, fontSize: size.small, color: colors.textDim, textAlign: 'right', marginTop: 8, lineHeight: 20 },
  label: { fontFamily: fonts.medium, fontSize: size.small, color: colors.textDim, textAlign: 'right' },
  select: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 52, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surfaceDown, paddingHorizontal: space.x3 },
  selectText: { fontFamily: fonts.body, fontSize: size.body, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  foot: { marginTop: 30 },
});
