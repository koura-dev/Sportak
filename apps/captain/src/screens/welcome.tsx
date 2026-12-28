import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CheckCircle2 } from 'lucide-react-native';
import { Btn, Card, Ring, Screen } from '../components/ui';
import { captains } from '../data/store';
import { useApiResource } from '../data/useApi';
import { colors, fonts, gradients, size, space } from '../theme/tokens';
import { t } from '../i18n';

export const WelcomeScreen: React.FC<any> = ({ navigation }) => {
  const me = useApiResource<{ user: { name: string } } | null>(() => captains.me() as any, null);
  const firstName = (me.data?.user?.name || t('كابتن')).split(' ')[0];

  return (
  <Screen scroll bottomPad={40}>
    <LinearGradient colors={gradients.glow as any} style={s.glow} pointerEvents="none" />
    <View style={s.center}>
      <Ring size={92} stroke={6} value={1} color={colors.success}>
        <CheckCircle2 size={40} color={colors.success} />
      </Ring>
      <Text style={s.title}>{t('أهلاً بيك يا كابتن')}{firstName}</Text>
      <Text style={s.sub}>{t('حسابك جاهز. دي أول 3 خطوات عشان تبدأ تستقبل متدربين النهاردة.')}</Text>
    </View>

    <View style={{ gap: 12, marginTop: 26 }}>
      {[
        { n: '01', t: t('كمّل بروفايلك'), d: t('صورة، نبذة، وشهادات — البروفايل الكامل بيجيب 3 أضعاف الطلبات.') },
        { n: '02', t: t('حدّد باقاتك وأسعارك'), d: t('باقة واحدة كفاية للبداية، وتقدر تضيف غيرها بعدين.') },
        { n: '03', t: t('ارسل رابط بروفايلك'), d: t('انشر اللينك على صفحتك ومجموعات الجيم عشان المتدربين يوصلوك.') },
      ].map((x) => (
        <Card key={x.n} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Text style={s.num}>{x.n}</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.itemTitle}>{x.t}</Text>
            <Text style={s.itemDesc}>{x.d}</Text>
          </View>
        </Card>
      ))}
    </View>

    <View style={{ marginTop: 26 }}>
      <Btn label={t('افتح لوحة التحكم')} onPress={() => navigation?.replace?.('Tabs')} />
    </View>
  </Screen>
  );
};

const s = StyleSheet.create({
  glow: { position: 'absolute', top: -60, left: 0, right: 0, height: 260 },
  center: { alignItems: 'center', marginTop: 24, gap: 12 },
  title: { fontFamily: fonts.display, fontSize: 22, color: colors.text, textAlign: 'center', marginTop: 8 },
  sub: { fontFamily: fonts.body, fontSize: size.small, color: colors.textDim, textAlign: 'center', lineHeight: 20, paddingHorizontal: space.x4 },
  num: { fontFamily: fonts.display, fontSize: 20, color: colors.accent, width: 34, textAlign: 'center' },
  itemTitle: { fontFamily: fonts.kufi, fontSize: size.h3 - 1, color: colors.text, textAlign: 'right' },
  itemDesc: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 4, lineHeight: 18 },
});
