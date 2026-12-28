import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Plus, X } from 'lucide-react-native';
import { Btn, Field, Pill, Screen, Toggle } from '../components/ui';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

export const AddPlanScreen: React.FC<any> = ({ navigation }) => (
  <Screen scroll bottomPad={120}>
    <View style={s.top}>
      <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
        <ArrowRight size={20} color={colors.textDim} />
      </Pressable>
      <Text style={s.title}>باقة جديدة</Text>
      <View style={{ width: 40 }} />
    </View>

    <View style={{ gap: 16 }}>
      <Field label="اسم الباقة" defaultValue="باقة التضخيم" />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="السعر (ج.م)" defaultValue="1200" keyboardType="numeric" /></View>
        <View style={{ flex: 1 }}><Field label="المدة (شهور)" defaultValue="3" keyboardType="numeric" /></View>
      </View>

      <Field label="وصف قصير" multilineRows={2} defaultValue="برنامج تمرين وأكل كامل مع متابعة أسبوعية على الشات." />

      <View style={{ gap: 10 }}>
        <Text style={s.label}>اللي داخل في الباقة</Text>
        {['برنامج تمرين شهري', 'خطة أكل مفصلة', 'متابعة أسبوعية'].map((f) => (
          <View key={f} style={s.featureRow}>
            <Text style={s.featureText}>{f}</Text>
            <X size={14} color={colors.textFaint} />
          </View>
        ))}
        <Pressable style={s.addFeature} onPress={() => notAvailable()}>
          <Plus size={14} color={colors.accent} />
          <Text style={s.addFeatureText}>أضف ميزة</Text>
        </Pressable>
      </View>

      <View style={s.toggleRow}>
        <View style={{ flex: 1 }}>
          <Text style={s.toggleTitle}>الباقة متاحة للمتدربين</Text>
          <Text style={s.toggleSub}>هتظهر في بروفايلك ويقدروا يشتركوا فيها</Text>
        </View>
        <Toggle on />
      </View>

      <Pill label="عمولة المنصة 10% = 120 ج.م لكل اشتراك" tone="info" />
    </View>

    <View style={{ marginTop: 20 }}>
      <Btn label="احفظ الباقة" onPress={() => navigation?.goBack?.()} />
    </View>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text },
  label: { fontFamily: fonts.medium, fontSize: size.small, color: colors.textDim, textAlign: 'right' },
  featureRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 12, height: 44 },
  featureText: { fontFamily: fonts.body, fontSize: size.small, color: colors.text },
  addFeature: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 44, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.accentLine, borderStyle: 'dashed' },
  addFeatureText: { fontFamily: fonts.medium, fontSize: size.small, color: colors.accent },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 14 },
  toggleTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  toggleSub: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textFaint, textAlign: 'right', marginTop: 2 },
});
