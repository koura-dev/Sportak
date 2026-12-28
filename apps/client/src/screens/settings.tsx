import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, ChevronLeft, Globe, Lock, Moon } from 'lucide-react-native';
import { Card, Pill, Screen, Section } from '../components/ui';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

const Toggle: React.FC<{ on: boolean; onChange: () => void }> = ({ on, onChange }) => (
  <Pressable onPress={onChange} style={[s.toggle, on && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
    <View style={[s.knob, { alignSelf: on ? 'flex-start' : 'flex-end' }]} />
  </Pressable>
);

export const SettingsScreen: React.FC<any> = ({ navigation }) => {
  const [push, setPush] = useState(true);
  const [reminders, setReminders] = useState(true);
  const [marketing, setMarketing] = useState(false);

  return (
    <Screen>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}><ArrowRight size={20} color={colors.ink2} /></Pressable>
        <Text style={s.title}>الإعدادات</Text>
        <View style={{ width: 42 }} />
      </View>

      <Section title="الإشعارات" />
      <Card padded={false} style={{ overflow: 'hidden' }}>
        {[
          { id: 't1', label: 'إشعارات التمرين والرسايل', sub: 'أول ما الكابتن يبعتلك', on: push, set: () => setPush(!push) },
          { id: 't2', label: 'تنبيهات القياس الأسبوعي', sub: 'كل يوم جمعة الصبح', on: reminders, set: () => setReminders(!reminders) },
          { id: 't3', label: 'عروض ورسايل ترويجية', sub: '', on: marketing, set: () => setMarketing(!marketing) },
        ].map((t, i, arr) => (
          <View key={t.id} style={[s.row, i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]}>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>{t.label}</Text>
              {t.sub ? <Text style={s.sub}>{t.sub}</Text> : null}
            </View>
            <Toggle on={t.on} onChange={t.set} />
          </View>
        ))}
      </Card>

      <Section title="عام" />
      <Card padded={false} style={{ overflow: 'hidden' }}>
        {[
          { id: 'g1', label: 'اللغة', value: 'العربية', icon: <Globe size={17} color={colors.ink2} /> },
          { id: 'g2', label: 'المظهر', value: 'فاتح', icon: <Moon size={17} color={colors.ink2} /> },
          { id: 'g3', label: 'الخصوصية', value: 'من يشوف بياناتي', icon: <Lock size={17} color={colors.ink2} /> },
        ].map((r, i, arr) => (
          <Pressable key={r.id} style={[s.row, i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]} onPress={() => notAvailable()}>
            <View style={s.rowIcon}>{r.icon}</View>
            <Text style={s.label}>{r.label}</Text>
            <Pill label={r.value} tone="neutral" />
            <ChevronLeft size={15} color={colors.faint} />
          </Pressable>
        ))}
      </Card>

      <Section title="الحساب" />
      <Card padded={false} style={{ overflow: 'hidden' }}>
        {['حذف الحساب', 'الشروط والأحكام', 'سياسة الخصوصية'].map((x, i, arr) => (
          <Pressable key={x} style={[s.row, i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]} onPress={() => notAvailable()}>
            <Text style={[s.label, x === 'حذف الحساب' && { color: colors.rose }]}>{x}</Text>
            <ChevronLeft size={15} color={colors.faint} />
          </Pressable>
        ))}
      </Card>
      <Text style={s.version}>سبورتاك · 1.0.0 (بناء 12)</Text>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 15 },
  rowIcon: { width: 32, height: 32, borderRadius: 11, backgroundColor: colors.bgTint, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1, fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  sub: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 2 },
  toggle: { width: 46, height: 28, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.lineSoft, padding: 2, justifyContent: 'center' },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.white, ...softShadow },
  version: { fontFamily: fonts.body, fontSize: 10, color: colors.faint, textAlign: 'center', marginTop: 18 },
});
