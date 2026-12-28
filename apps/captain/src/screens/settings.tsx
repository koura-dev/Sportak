import React from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, ChevronLeft, Globe, Moon } from 'lucide-react-native';
import { Card, Pill, Screen, SectionTitle } from '../components/ui';
import { auth } from '../data/store';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';
import { t, useLang } from '../i18n';

const LEGAL = 'https://sportak-api-kappa.vercel.app';

const open = (url: string) => Linking.openURL(url).catch(() => notAvailable(t('فتح الصفحة')));

export const SettingsScreen: React.FC<any> = ({ navigation }) => {
  const { lang, setLang } = useLang();
  const switchLanguage = () => {
    const next = lang === 'ar' ? 'en' : 'ar';
    setLang(next);
    Alert.alert(t('اللغة'), t('اتغيرت اللغة. اقفل التطبيق وافتحه تاني عشان اتجاه الصفحات يتظبط.'), [{ text: t('تمام') }]);
  };

  const confirmDelete = () => {
    Alert.alert(
      t('تحذف حسابك؟'),
      t('ده هيمسح حسابك وبياناتك وبرامجك واشتراكاتك نهائي، ومش هتقدر ترجعهم.'),
      [
        { text: t('إلغاء'), style: 'cancel' },
        {
          text: t('استمرار'),
          style: 'destructive',
          onPress: () => {
            Alert.alert(t('تأكيد أخير'), t('متأكد إنك عايز تمسح الحساب خلاص؟'), [
              { text: t('رجوع'), style: 'cancel' },
              {
                text: t('امسح الحساب'),
                style: 'destructive',
                onPress: async () => {
                  try {
                    await auth.deleteAccount();
                    navigation?.reset?.({ index: 0, routes: [{ name: 'Login' }] });
                  } catch (err: any) {
                    Alert.alert(t('مش عارفين نمسح الحساب'), err?.message ?? t('حاول تاني'));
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
        <Text style={s.title}>{t('الإعدادات')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <SectionTitle title={t('الإشعارات')} />
      <Card>
        <Text style={s.note}>{t((t('إشعارات الطلبات والرسايل بتوصلك جوه التطبيق في شاشة الإشعارات. الإشعارات الخارجية (push) لسه مش متاحة في النسخة دي.')))}</Text>
      </Card>

      <SectionTitle title={t('عام')} />
      <Card padded={false} style={{ overflow: 'hidden' }}>
        <Pressable style={[s.row, { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]} onPress={switchLanguage}>
          <View style={s.rowIcon}><Globe size={17} color={colors.textDim} /></View>
          <Text style={s.label}>{t('اللغة')}</Text>
          <Pill label={lang === 'ar' ? t('العربية') : t('الإنجليزية')} tone="neutral" />
        </Pressable>
        <View style={s.row}>
          <View style={s.rowIcon}><Moon size={17} color={colors.textDim} /></View>
          <Text style={s.label}>{t('المظهر')}</Text>
          <Pill label={t('داكن')} tone="neutral" />
        </View>
      </Card>

      <SectionTitle title={t('الحساب')} />
      <Card padded={false} style={{ overflow: 'hidden' }}>
        <Pressable style={[s.row, { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]} onPress={() => open(`${LEGAL}/terms/captain`)}>
          <Text style={s.label}>{t('الشروط والأحكام')}</Text>
          <View style={{ flex: 1 }} />
          <ChevronLeft size={15} color={colors.textFaint} />
        </Pressable>
        <Pressable style={[s.row, { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]} onPress={() => open(`${LEGAL}/privacy/captain`)}>
          <Text style={s.label}>{t('سياسة الخصوصية')}</Text>
          <View style={{ flex: 1 }} />
          <ChevronLeft size={15} color={colors.textFaint} />
        </Pressable>
        <Pressable style={s.row} onPress={confirmDelete}>
          <Text style={[s.label, { color: colors.danger }]}>{t('حذف الحساب')}</Text>
          <View style={{ flex: 1 }} />
          <ChevronLeft size={15} color={colors.textFaint} />
        </Pressable>
      </Card>

      <Text style={s.version}>{t('سبورتاك كابتن · الإصدار 1.0.0 · KOURA')}</Text>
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
