import React from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, ChevronLeft, Globe, Moon } from 'lucide-react-native';
import { Card, Pill, Screen, SectionTitle } from '../components/ui';
import { auth } from '../data/store';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

const LEGAL = 'https://sportak-api-kappa.vercel.app';

const open = (url: string) => Linking.openURL(url).catch(() => notAvailable('فتح الصفحة'));

export const SettingsScreen: React.FC<any> = ({ navigation }) => {
  const confirmDelete = () => {
    Alert.alert(
      'تحذف حسابك؟',
      'ده هيمسح حسابك وبياناتك وبرامجك واشتراكاتك نهائي، ومش هتقدر ترجعهم.',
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
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>الإعدادات</Text>
        <View style={{ width: 40 }} />
      </View>

      <SectionTitle title="الإشعارات" />
      <Card>
        <Text style={s.note}>
          إشعارات الطلبات والرسايل بتوصلك جوه التطبيق في شاشة الإشعارات. الإشعارات الخارجية (push) لسه مش متاحة في النسخة دي.
        </Text>
      </Card>

      <SectionTitle title="عام" />
      <Card padded={false} style={{ overflow: 'hidden' }}>
        <View style={[s.row, { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]}>
          <View style={s.rowIcon}><Globe size={17} color={colors.textDim} /></View>
          <Text style={s.label}>اللغة</Text>
          <Pill label="العربية" tone="neutral" />
        </View>
        <View style={s.row}>
          <View style={s.rowIcon}><Moon size={17} color={colors.textDim} /></View>
          <Text style={s.label}>المظهر</Text>
          <Pill label="داكن" tone="neutral" />
        </View>
      </Card>

      <SectionTitle title="الحساب" />
      <Card padded={false} style={{ overflow: 'hidden' }}>
        <Pressable style={[s.row, { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]} onPress={() => open(`${LEGAL}/terms/captain`)}>
          <Text style={s.label}>الشروط والأحكام</Text>
          <View style={{ flex: 1 }} />
          <ChevronLeft size={15} color={colors.textFaint} />
        </Pressable>
        <Pressable style={[s.row, { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]} onPress={() => open(`${LEGAL}/privacy/captain`)}>
          <Text style={s.label}>سياسة الخصوصية</Text>
          <View style={{ flex: 1 }} />
          <ChevronLeft size={15} color={colors.textFaint} />
        </Pressable>
        <Pressable style={s.row} onPress={confirmDelete}>
          <Text style={[s.label, { color: colors.danger }]}>حذف الحساب</Text>
          <View style={{ flex: 1 }} />
          <ChevronLeft size={15} color={colors.textFaint} />
        </Pressable>
      </Card>

      <Text style={s.version}>سبورتاك كابتن · الإصدار 1.0.0 · KOURA</Text>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text },
  note: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', lineHeight: 21 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: space.x3, paddingVertical: 15 },
  rowIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.surfaceUp, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  version: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint, textAlign: 'center', marginTop: 18 },
});
