import React from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, ExternalLink } from 'lucide-react-native';
import { Card, Screen } from '../components/ui';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

const SITE = 'https://koura.top';

/** عن التطبيق — KOURA builds and runs Sportak. */
export const AboutScreen: React.FC<any> = ({ navigation }) => (
  <Screen scroll bottomPad={40}>
    <View style={s.top}>
      <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
        <ArrowRight size={20} color={colors.textDim} />
      </Pressable>
      <Text style={s.title}>{t('عن التطبيق')}</Text>
      <View style={{ width: 40 }} />
    </View>

    <Card style={{ alignItems: 'center', paddingVertical: 26, gap: 12 }}>
      <Image source={require('../../assets/koura-logo.png')} style={s.logo} resizeMode="contain" />
      <Text style={s.brand}>KOURA</Text>
      <Text style={s.tag}>{t('بنبني تطبيقات ومنتجات رقمية')}</Text>
      <Pressable style={s.link} onPress={() => Linking.openURL(SITE)}>
        <Text style={s.linkText}>koura.top</Text>
        <ExternalLink size={14} color={colors.accent} />
      </Pressable>
    </Card>

    <Card style={{ gap: 8, marginTop: 14 }}>
      <Text style={s.row}><Text style={s.rowLabel}>{t('التطبيق:')}</Text>{t('سبورتاك كابتن')}</Text>
      <Text style={s.row}><Text style={s.rowLabel}>{t('الإصدار:')}</Text>1.0.0</Text>
      <Text style={s.row}><Text style={s.rowLabel}>{t('المطوّر:')}</Text>KOURA</Text>
      <Text style={s.row}><Text style={s.rowLabel}>{t('الدعم:')}</Text>mohmedkoura400@gmail.com</Text>
    </Card>

    <Pressable style={s.policyRow} onPress={() => Linking.openURL('https://sportak-api-kappa.vercel.app/privacy/captain')}>
      <Text style={s.policy}>{t('سياسة الخصوصية')}</Text>
    </Pressable>
    <Pressable style={s.policyRow} onPress={() => Linking.openURL('https://sportak-api-kappa.vercel.app/terms/captain')}>
      <Text style={s.policy}>{t('شروط الاستخدام')}</Text>
    </Pressable>

    <Text style={s.footer}>{t('تم التطوير بواسطة KOURA')}</Text>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.display, fontSize: 22, color: colors.text, textAlign: 'right' },
  logo: { width: 180, height: 56 },
  brand: { fontFamily: fonts.display, fontSize: 22, color: colors.text, letterSpacing: 2 },
  tag: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'center' },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.accentLine, backgroundColor: colors.accentSoft },
  linkText: { fontFamily: fonts.medium, fontSize: size.small, color: colors.accent },
  row: { fontFamily: fonts.body, fontSize: size.small, color: colors.text, textAlign: 'right' },
  rowLabel: { color: colors.textDim },
  policyRow: { marginTop: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  policy: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  footer: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textFaint, textAlign: 'center', marginTop: 26 },
});
