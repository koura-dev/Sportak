import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Camera } from 'lucide-react-native';
import { Btn, Card, Field, Screen } from '../components/ui';
import { progress as progressApi } from '../data/store';
import { useApiAction } from '../data/useApi';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';
import { t } from '../i18n';

const numberOrNull = (text: string) => {
  const value = Number(text.replace(',', '.').trim());
  return text.trim() === '' || !Number.isFinite(value) ? null : value;
};

export const LogMeasurementScreen: React.FC<any> = ({ navigation }) => {
  const [weight, setWeight] = useState('');
  const [bodyFat, setBodyFat] = useState('');
  const [chest, setChest] = useState('');
  const [waist, setWaist] = useState('');
  const [arms, setArms] = useState('');
  const [thighs, setThighs] = useState('');
  const save = useApiAction(progressApi.log);

  const submit = async () => {
    const payload = {
      weight: numberOrNull(weight),
      bodyFat: numberOrNull(bodyFat),
      chest: numberOrNull(chest),
      waist: numberOrNull(waist),
      arms: numberOrNull(arms),
      thighs: numberOrNull(thighs),
    };
    if (Object.values(payload).every((v) => v === null)) {
      Alert.alert(t('مفيش قياس'), t('سجل قياس واحد على الأقل'));
      return;
    }
    const res = await save.run(payload as any);
    if (res) {
      Alert.alert(t('تم'), t('القياس اتسجل وكابتنك هيشوفه'), [{ text: t('تمام'), onPress: () => navigation?.goBack?.() }]);
    } else {
      Alert.alert(t('مش عارفين نسجل القياس'), save.error || t('حاول تاني'));
    }
  };

  return (
    <Screen scroll bottomPad={120}>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.ink2} />
        </Pressable>
        <Text style={s.title}>{t('سجّل قياس')}</Text>
        <View style={{ width: 42 }} />
      </View>

      <Text style={s.hint}>{t('القياس بيساعد كابتنك يعدل البرنامج والأكل على أساس صح.')}</Text>

      <View style={{ gap: 16, marginTop: 18 }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={s.label}>{t((t('الوزن (كجم)')))}</Text>
            <Field keyboardType="numeric" value={weight} onChangeText={setWeight} placeholder="78.2" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.label}>{t('نسبة الدهون %')}</Text>
            <Field keyboardType="numeric" value={bodyFat} onChangeText={setBodyFat} placeholder="16.4" />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={s.label}>{t('محيط الصدر')}</Text>
            <Field keyboardType="numeric" value={chest} onChangeText={setChest} placeholder="104" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.label}>{t('محيط الوسط')}</Text>
            <Field keyboardType="numeric" value={waist} onChangeText={setWaist} placeholder="82" />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={s.label}>{t('محيط الذراع')}</Text>
            <Field keyboardType="numeric" value={arms} onChangeText={setArms} placeholder="36" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.label}>{t('محيط الرجل')}</Text>
            <Field keyboardType="numeric" value={thighs} onChangeText={setThighs} placeholder="58" />
          </View>
        </View>

        <Pressable style={s.photo} onPress={() => notAvailable(t('صور القياس'))}>
          <Camera size={20} color={colors.primary} />
          <Text style={s.photoTitle}>{t('صورة القياس — قريب')}</Text>
          <Text style={s.photoSub}>{t('رفع الصور لسه مش متاح من التطبيق')}</Text>
        </Pressable>

        <Card>
          <Text style={s.tipTitle}>{t('نصيحة')}</Text>
          <Text style={s.tipText}>{t('قيس الصبح قبل الأكل، ونفس اليوم من كل أسبوع عشان المقارنة تبقى دقيقة.')}</Text>
        </Card>

        <Btn label={save.busy ? t('بنسجل…') : t('احفظ القياس')} full onPress={save.busy ? undefined : submit} />
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  hint: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.muted, textAlign: 'right', marginTop: 12, lineHeight: 20 },
  label: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.ink2, textAlign: 'right', marginBottom: 6 },
  photo: { alignItems: 'center', gap: 4, paddingVertical: 18, borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line, backgroundColor: colors.card },
  photoTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.primary },
  photoSub: { fontFamily: fonts.body, fontSize: 9.5, color: colors.muted },
  tipTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  tipText: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 6, lineHeight: 19 },
});
