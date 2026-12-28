import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Camera } from 'lucide-react-native';
import { Btn, Card, Field, Screen } from '../components/ui';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

export const LogMeasurementScreen: React.FC<any> = ({ navigation }) => (
  <Screen bottomPad={120}>
    <View style={s.top}>
      <Pressable style={s.back} onPress={() => navigation?.goBack?.()}><ArrowRight size={20} color={colors.ink2} /></Pressable>
      <Text style={s.title}>سجّل قياس</Text>
      <View style={{ width: 42 }} />
    </View>

    <Text style={s.hint}>القياس بيساعد كابتنك يعدل البرنامج والأكل على أساس صح.</Text>

    <View style={{ gap: 16, marginTop: 18 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Text style={s.label}>الوزن (كجم)</Text><Field defaultValue="78.2" keyboardType="numeric" /></View>
        <View style={{ flex: 1 }}><Text style={s.label}>نسبة الدهون %</Text><Field defaultValue="16.4" keyboardType="numeric" /></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Text style={s.label}>محيط الصدر</Text><Field defaultValue="104" keyboardType="numeric" /></View>
        <View style={{ flex: 1 }}><Text style={s.label}>محيط الوسط</Text><Field defaultValue="82" keyboardType="numeric" /></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Text style={s.label}>محيط الذراع</Text><Field defaultValue="36" keyboardType="numeric" /></View>
        <View style={{ flex: 1 }}><Text style={s.label}>محيط الرجل</Text><Field defaultValue="58" keyboardType="numeric" /></View>
      </View>

      <Pressable style={s.photo} onPress={() => notAvailable()}>
        <Camera size={20} color={colors.primary} />
        <Text style={s.photoTitle}>أضف صورة للقياس</Text>
        <Text style={s.photoSub}>اختياري · بتساعد الكابتن يشوف الفرق</Text>
      </Pressable>

      <Card>
        <Text style={s.tipTitle}>نصيحة</Text>
        <Text style={s.tipText}>قيس الصبح قبل الأكل، ونفس اليوم من كل أسبوع عشان المقارنة تبقى دقيقة.</Text>
      </Card>
    </View>

    <View style={{ marginTop: 20 }}>
      <Btn label="احفظ القياس" onPress={() => navigation?.goBack?.()} />
    </View>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.ink },
  hint: { fontFamily: fonts.body, fontSize: size.small, color: colors.muted, textAlign: 'right', marginTop: 16, lineHeight: 20 },
  label: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink2, textAlign: 'right', marginBottom: 8 },
  photo: { height: 120, borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary, alignItems: 'center', justifyContent: 'center', gap: 4 },
  photoTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink },
  photoSub: { fontFamily: fonts.body, fontSize: 10, color: colors.muted },
  tipTitle: { fontFamily: fonts.kufi, fontSize: size.h3 - 2, color: colors.ink, textAlign: 'right' },
  tipText: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 4, lineHeight: 17 },
});
