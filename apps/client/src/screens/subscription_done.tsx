import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CalendarCheck, CheckCircle2, MessageCircle } from 'lucide-react-native';
import { Btn, Card, Screen } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { subscriptions } from '../data/store';
import { useApiResource } from '../data/useApi';
import { colors, fonts, gradients, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

type Sub = { id: string; status: string; captainName?: string; planName?: string; startDate: string | null; endDate: string | null };

export const SubscriptionDoneScreen: React.FC<any> = ({ navigation, route }) => {
  const subId: string | undefined = route?.params?.subscriptionId;
  const list = useApiResource<{ subscriptions: Sub[] }>(() => subscriptions.list() as Promise<{ subscriptions: Sub[] }>, {
    subscriptions: [],
  });

  const rows = list.data.subscriptions || [];
  const sub = (subId ? rows.find((s) => s.id === subId) : undefined) || rows.find((s) => s.status === 'active') || null;

  return (
    <Screen scroll>
      {list.loading && !rows.length ? (
        <SectionLoading label={t('بنجيب اشتراكك')} />
      ) : list.error && !rows.length ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : !sub ? (
        <EmptyState title={t('مفيش اشتراك شغال')} hint={t('لما اشتراكك يتفعل هتلاقي تفاصيله هنا')} action={{ label: t('استكشف الكباتن'), onPress: () => navigation?.navigate?.('Explore') }} />
      ) : (
        <>
          <LinearGradient colors={gradients.hero as any} style={s.hero}>
            <CheckCircle2 size={44} color="#fff" />
            <Text style={s.heroTitle}>{sub.status === 'active' ? t('اشتراكك شغال') : t('حالة اشتراكك')}</Text>
            <Text style={s.heroSub}>
              {t('مع')}{sub.captainName || t('كابتنك')} · {sub.planName || t('باقة')}
            </Text>
          </LinearGradient>

          <Card style={{}}>
            <View style={{ gap: 12 }}>
              {[
                { t: t('برنامجك في تبويب «برنامجي»'), d: sub.startDate ? `${t("بدأ")} ${new Date(sub.startDate).toLocaleDateString('ar-EG')}` : t('لسه بيتبني') },
                { t: t('كابتنك متاح على الشات'), d: t('اسأل في أي وقت') },
                { t: t('متابعة القياسات'), d: sub.endDate ? `${t("اشتراكك بينتهي")} ${new Date(sub.endDate).toLocaleDateString('ar-EG')}` : t('سجل قياسك من متابعتي') },
              ].map((x) => (
                <View key={x.t} style={s.row}>
                  <View style={s.dot} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.rowTitle}>{x.t}</Text>
                    <Text style={s.rowHint}>{x.d}</Text>
                  </View>
                </View>
              ))}
            </View>
          </Card>

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
            <Btn label={t('برنامجي')} style={{ flex: 1 }} icon={<CalendarCheck size={16} color="#fff" />} onPress={() => navigation?.navigate?.('Program')} />
            <Btn label={t('الشات')} variant="soft" style={{ flex: 1 }} icon={<MessageCircle size={16} color={colors.ink2} />} onPress={() => navigation?.navigate?.('Tabs', { screen: 'Chat' })} />
          </View>
        </>
      )}
    </Screen>
  );
};

const s = StyleSheet.create({
  hero: { borderRadius: radius.xl, padding: space.x5, alignItems: 'center', gap: 8 },
  heroTitle: { fontFamily: fonts.display, fontSize: 22, color: '#fff', textAlign: 'center' },
  heroSub: { fontFamily: fonts.body, fontSize: size.small, color: 'rgba(255,255,255,0.9)', textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.mint, marginTop: 6 },
  rowTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  rowHint: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 3 },
});
