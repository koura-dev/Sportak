import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, BadgeCheck, Mail, ShieldCheck } from 'lucide-react-native';
import { Btn, Card, Screen } from '../components/ui';
import { captains } from '../data/store';
import { useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

/**
 * Post-signup step. Nothing here is uploaded from the app: the backend has no
 * document upload, and verification is done by the team after review, so the
 * screen explains that instead of showing invented upload progress.
 */
export const VerificationScreen: React.FC<any> = ({ navigation }) => {
  const me = useApiResource<{ user: { name: string; email: string | null; verified: boolean; emailVerified: boolean } } | null>(
    () => captains.me() as any,
    null
  );

  const user = me.data?.user;

  return (
    <Screen scroll bottomPad={40}>
      <View style={s.top}>
        <Pressable onPress={() => navigation?.goBack?.()} style={s.back}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.step}>3 / 3</Text>
      </View>

      <Text style={s.title}>{t('توثيق حسابك')}</Text>
      <Text style={s.sub}>{t('التوثيق بيخلي علامة «موثّق» تظهر جنب اسمك للمتدربين. بيتم من فريق سبورتك بعد مراجعة بياناتك.')}</Text>

      <View style={{ marginTop: 22, gap: 12 }}>
        <Card>
          <View style={s.row}>
            <View style={s.icon}><Mail size={18} color={colors.info} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.rowTitle}>{t('تأكيد الإيميل')}</Text>
              <Text style={s.rowHint}>
                {user ? (user.emailVerified ? `${t("متأكد:")} ${user.email ?? ''}` : user.email ? `${t("لسه متأكدش:")} ${user.email}` : t('مفيش إيميل مسجل')) : t('بنجيب بياناتك')}
              </Text>
            </View>
            {user?.emailVerified ? <BadgeCheck size={18} color={colors.success} /> : null}
          </View>
        </Card>

        <Card>
          <View style={s.row}>
            <View style={[s.icon, { backgroundColor: colors.warnSoft }]}><ShieldCheck size={18} color={colors.warn} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.rowTitle}>{t('توثيق الكابتن')}</Text>
              <Text style={s.rowHint}>
                {user?.verified ? t('حسابك موثّق') : t('بيتم بمراجعة بياناتك وشهاداتك من فريق سبورتك — رفع الشهادات من التطبيق لسه مش متاح')}
              </Text>
            </View>
            {user?.verified ? <BadgeCheck size={18} color={colors.success} /> : null}
          </View>
        </Card>
      </View>

      <View style={s.note}>
        <Text style={s.noteText}>{t((t('عشان التوثيق يمشي أسرع، كمّل بروفايلك (نبذة، تخصصات، باقات) — الكابتن اللي بروفايله كامل بيتوثق أسرع.')))}</Text>
      </View>

      <View style={{ marginTop: 26 }}>
        <Btn label={t('ابدأ استخدام سبورتك')} full onPress={() => navigation?.reset?.({ index: 0, routes: [{ name: 'Tabs' }] })} />
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  step: { fontFamily: fonts.medium, fontSize: size.tiny, color: colors.textDim },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text, textAlign: 'right', marginTop: 22 },
  sub: { fontFamily: fonts.body, fontSize: size.small, color: colors.textDim, textAlign: 'right', marginTop: 8, lineHeight: 22 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.infoSoft, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  rowHint: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 3, lineHeight: 19 },
  note: { marginTop: 18, padding: 14, borderRadius: radius.md, backgroundColor: colors.surfaceUp },
  noteText: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', lineHeight: 20 },
});
