import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Minus, Plus } from 'lucide-react-native';
import { Btn, Chip, Field, Screen } from '../components/ui';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

const specialties = [t('تضخيم'), t('تنشيف'), t('مبتدئين'), t('إصابات وتأهيل'), t('ناشئين'), t('سيدات')];

export const SignupProfileScreen: React.FC<any> = ({ navigation }) => {
  const [years, setYears] = useState(6);
  const [picked, setPicked] = useState<string[]>([t('تضخيم'), t('تنشيف')]);
  const toggle = (v: string) => setPicked((p) => (p.includes(v) ? p.filter((x) => x !== v) : [...p, v]));

  return (
    <Screen scroll bottomPad={40}>
      <View style={s.top}>
        <Pressable onPress={() => navigation?.goBack?.()} style={s.back}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.step}>2 / 3</Text>
      </View>

      <Text style={s.title}>{t('بروفايلك المهني')}</Text>
      <Text style={s.sub}>{t('ده اللي بيبني ثقة المتدرب قبل ما يشترك معاك.')}</Text>

      <View style={{ marginTop: 24, gap: 18 }}>
        <View style={s.card}>
          <Text style={s.label}>{t('سنين الخبرة')}</Text>
          <View style={s.stepper}>
            <Pressable onPress={() => setYears(Math.max(0, years - 1))} style={s.stepBtn}>
              <Minus size={16} color={colors.text} />
            </Pressable>
            <Text style={s.stepValue}>{years} {t('سنين')}</Text>
            <Pressable onPress={() => setYears(years + 1)} style={s.stepBtn}>
              <Plus size={16} color={colors.text} />
            </Pressable>
          </View>
        </View>

        <Field
          label={t('نبذة عنك')}
          multilineRows={3}
          defaultValue={t('مدرب معتمد ISSA، متخصص في إعادة تشكيل الجسم وبرامج التضخيم للمبتدئين. بشتغل مع المتدرب خطوة بخطوة من أول أسبوع.')}
        />

        <View style={{ gap: 10 }}>
          <Text style={s.label}>{t('التخصصات')}</Text>
          <View style={s.chips}>
            {specialties.map((sp) => (
              <Chip key={sp} label={sp} active={picked.includes(sp)} onPress={() => toggle(sp)} />
            ))}
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Field label={t('سعر الباقة من')} defaultValue="600" keyboardType="numeric" hint={t('ج.م')} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label={t('لحد')} defaultValue="1500" keyboardType="numeric" hint={t('ج.م')} />
          </View>
        </View>
      </View>

      <View style={s.foot}>
        <Btn label={t('التالي — التوثيق')} onPress={() => navigation?.navigate?.('Verification')} />
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  step: { fontFamily: fonts.kufi, fontSize: size.small, color: colors.textFaint, letterSpacing: 1 },
  title: { fontFamily: fonts.display, fontSize: 25, color: colors.text, textAlign: 'right', marginTop: 22 },
  sub: { fontFamily: fonts.body, fontSize: size.small, color: colors.textDim, textAlign: 'right', marginTop: 8 },
  card: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: space.x3 },
  label: { fontFamily: fonts.medium, fontSize: size.small, color: colors.textDim, textAlign: 'right' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stepBtn: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.surfaceUp, alignItems: 'center', justifyContent: 'center' },
  stepValue: { fontFamily: fonts.kufi, fontSize: size.body, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  foot: { marginTop: 30 },
});
