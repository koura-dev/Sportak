import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, ChevronLeft, Globe, Lock, Moon, Volume2 } from 'lucide-react-native';
import { Card, Pill, Screen, SectionTitle, Toggle } from '../components/ui';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

export const SettingsScreen: React.FC<any> = ({ navigation }) => {
  const [push, setPush] = useState(true);
  const [requests, setRequests] = useState(true);
  const [sound, setSound] = useState(false);

  const rows = [
    { id: 'r1', label: 'اللغة', value: 'العربية', icon: <Globe size={17} color={colors.textDim} /> },
    { id: 'r2', label: 'الخصوصية', value: 'من يظهر بروفايلي', icon: <Lock size={17} color={colors.textDim} /> },
    { id: 'r3', label: 'المظهر', value: 'داكن', icon: <Moon size={17} color={colors.textDim} /> },
  ];

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>الإعدادات</Text>
        <View style={{ width: 40 }} />
      </View>

      <SectionTitle title="الإشعارات" />
      <Card padded={false} style={{ overflow: 'hidden' }}>
        {[
          { id: 't1', label: 'إشعارات الطلبات والرسايل', sub: 'أول ما يوصل طلب أو رسالة', on: push, set: setPush },
          { id: 't2', label: 'تنبيه الاشتراكات اللي بتخلص', sub: 'قبل 3 أيام من الانتهاء', on: requests, set: setRequests },
          { id: 't3', label: 'صوت الإشعار', sub: '', on: sound, set: setSound },
        ].map((t, i, arr) => (
          <View key={t.id} style={[s.row, i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]}>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>{t.label}</Text>
              {t.sub ? <Text style={s.sub}>{t.sub}</Text> : null}
            </View>
            <Toggle on={t.on} onChange={() => t.set(!t.on)} />
          </View>
        ))}
      </Card>

      <SectionTitle title="عام" />
      <Card padded={false} style={{ overflow: 'hidden' }}>
        {rows.map((r, i) => (
          <Pressable key={r.id} style={[s.row, i < rows.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]} onPress={() => notAvailable()}>
            <View style={s.rowIcon}>{r.icon}</View>
            <Text style={s.label}>{r.label}</Text>
            <Pill label={r.value} tone="neutral" />
            <ChevronLeft size={15} color={colors.textFaint} />
          </Pressable>
        ))}
      </Card>

      <SectionTitle title="الحساب" />
      <Card padded={false} style={{ overflow: 'hidden' }}>
        {['حذف الحساب', 'الشروط والأحكام', 'سياسة الخصوصية'].map((x, i, arr) => (
          <Pressable key={x} style={[s.row, i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]} onPress={() => notAvailable()}>
            <Text style={[s.label, x === 'حذف الحساب' && { color: colors.danger }]}>{x}</Text>
            <ChevronLeft size={15} color={colors.textFaint} />
          </Pressable>
        ))}
      </Card>

      <Text style={s.version}>سبورتاك كابتن · 1.0.0 (بناء 12)</Text>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  rowIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.surfaceUp, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1, fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  sub: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint, textAlign: 'right', marginTop: 2 },
  version: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint, textAlign: 'center', marginTop: 20 },
});
