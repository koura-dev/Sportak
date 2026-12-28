import React from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, ChevronLeft, Globe, Moon } from 'lucide-react-native';
import { Card, Pill, Screen, Section } from '../components/ui';
import { auth } from '../data/store';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

const LEGAL = 'https://sportak-api-kappa.vercel.app';

const open = (url: string) => Linking.openURL(url).catch(() => notAvailable('فتح الصفحة'));

export const SettingsScreen: React.FC<any> = ({ navigation }) => {
  const confirmDelete = () => {
    Alert.alert(
      'تحذف حسابك؟',
      'ده هيمسح حسابك وبياناتك وقياساتك واشتراكاتك نهائي، ومش هتقدر ترجعهم.',
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'استمرار',
          style: 'destructive',
          onPress: () => {
            Alert.alert('تأكيد أخير', 'متأكد إنك عايز تمسح الحساب خلاص؟', [
              { text: 'رجوع', style: 'cancel' },
              {
                text: 'امسح الحساب',
                style: 'destructive',
                onPress: async () => {
                  try {
                    await auth.deleteAccount();
                    navigation?.reset?.({ index: 0, routes: [{ name: 'Login' }] });
                  } catch (err: any) {
                    Alert.alert('مش عارفين نمسح الحساب', err?.message ?? 'حاول تاني');
                  }
                },
              },
            ]);
          },
        },
      ]
    );
  };

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.ink2} />
        </Pressable>
        <Text style={s.title}>الإعدادات</Text>
        <View style={{ width: 42 }} />
      </View>

      <Section title="الإشعارات" />
      <Card>
        <Text style={s.note}>
          إشعارات الكابتن والاشتراك بتوصلك جوه التطبيق في شاشة الإشعارات. الإشعارات الخارجية (push) لسه مش متاحة في النسخة دي.
        </Text>
      </Card>

      <Section title="عام" />
      <Card padded={false} style={{ overflow: 'hidden' }}>
        <View style={[s.row, { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]}>
          <View style={s.rowIcon}><Globe size={17} color={colors.ink2} /></View>
          <Text style={s.label}>اللغة</Text>
          <View style={{ flex: 1 }} />
          <Pill label="العربية" tone="neutral" />
        </View>
        <View style={s.row}>
          <View style={s.rowIcon}><Moon size={17} color={colors.ink2} /></View>
          <Text style={s.label}>المظهر</Text>
          <View style={{ flex: 1 }} />
          <Pill label="فاتح" tone="neutral" />
        </View>
      </Card>

      <Section title="الحساب" />
      <Card padded={false} style={{ overflow: 'hidden' }}>
        <Pressable style={[s.row, { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]} onPress={() => open(`${LEGAL}/terms/client`)}>
          <Text style={s.label}>الشروط والأحكام</Text>
          <View style={{ flex: 1 }} />
          <ChevronLeft size={15} color={colors.faint} />
        </Pressable>
        <Pressable style={[s.row, { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]} onPress={() => open(`${LEGAL}/privacy/client`)}>
          <Text style={s.label}>سياسة الخصوصية</Text>
          <View style={{ flex: 1 }} />
          <ChevronLeft size={15} color={colors.faint} />
        </Pressable>
        <Pressable style={s.row} onPress={confirmDelete}>
          <Text style={[s.label, { color: colors.rose }]}>حذف الحساب</Text>
          <View style={{ flex: 1 }} />
          <ChevronLeft size={15} color={colors.faint} />
        </Pressable>
      </Card>

      <Text style={s.version}>سبورتاك · الإصدار 1.0.0 · KOURA</Text>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  note: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.muted, textAlign: 'right', lineHeight: 21 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: space.x3, paddingVertical: 15 },
  rowIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.bgTint, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  version: { fontFamily: fonts.body, fontSize: 10, color: colors.faint, textAlign: 'center', marginTop: 18 },
});
