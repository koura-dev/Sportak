import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Clock, MessageCircle } from 'lucide-react-native';
import { Btn, Card, Pill, Ring, Screen } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { subscriptions } from '../data/store';
import { useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { t } from '../i18n';

type Sub = { id: string; status: string; captainName?: string; planName?: string; price: number; createdAt: string; receiptUrl: string | null };

export const PaymentPendingScreen: React.FC<any> = ({ navigation, route }) => {
  const subId: string | undefined = route?.params?.subscriptionId;
  const list = useApiResource<{ subscriptions: Sub[] }>(() => subscriptions.list() as Promise<{ subscriptions: Sub[] }>, {
    subscriptions: [],
  });

  const rows = list.data.subscriptions || [];
  const sub = (subId ? rows.find((s) => s.id === subId) : undefined) || rows.find((s) => s.status === 'pending') || null;

  return (
    <Screen scroll bottomPad={60}>
      {list.loading && !rows.length ? (
        <SectionLoading label={t('بنجيب حالة الطلب')} />
      ) : list.error && !rows.length ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : !sub ? (
        <EmptyState title={t('مفيش طلب في الانتظار')} hint={t('لو دفعت لكابتن، الطلب هيظهر هنا لحد ما يأكده')} action={{ label: t('اشتراكاتي'), onPress: () => navigation?.navigate?.('Subscriptions') }} />
      ) : (
        <>
          <View style={s.center}>
            <Ring size={96} stroke={7} value={sub.status === 'pending' ? 0.66 : 1} color={sub.status === 'pending' ? colors.amber : colors.mint}>
              <Clock size={34} color={sub.status === 'pending' ? colors.amber : colors.mint} />
            </Ring>
            <Text style={s.title}>{sub.status === 'pending' ? t('في انتظار تأكيد الكابتن') : sub.status === 'active' ? t('اشتراكك اتفعّل') : t('الطلب اتقفل')}</Text>
            <Text style={s.sub}>
              {sub.status === 'pending'
                ? t('الكابتن بيراجع التحويل، والتأكيد بياخد من دقايق لساعة.')
                : sub.status === 'active'
                ? t('الكابتن أكد الدفع، اشتراكك شغال دلوقتي.')
                : t('الطلب مش في حالة انتظار دلوقتي. شوف اشتراكاتك للتفاصيل.')}
            </Text>
            <Pill label={`${sub.captainName || t('كابتن')} · ${sub.planName || t('باقة')}`} tone="neutral" style={{}} />
          </View>

          <Card style={{ marginTop: 26 }}>
            <Text style={s.cardTitle}>{t('الخطوات')}</Text>
            {[
              { t: t('رفعت إثبات التحويل'), done: Boolean(sub.receiptUrl) || sub.status !== 'pending' },
              { t: t('الكابتن يراجع التحويل'), done: sub.status === 'active', current: sub.status === 'pending' },
              { t: t('الاشتراك يتفعل والبرنامج يوصلك'), done: sub.status === 'active' },
            ].map((x, i) => (
              <View key={x.t} style={s.step}>
                <View style={[s.dot, x.done && { backgroundColor: colors.mint }, x.current && { backgroundColor: colors.amber }]}>
                  <Text style={s.dotText}>{x.done ? '✓' : i + 1}</Text>
                </View>
                <Text style={[s.stepText, x.done && { color: colors.ink }]}>{x.t}</Text>
              </View>
            ))}
          </Card>

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
            <Btn label={t('اشتراكاتي')} variant="soft" style={{ flex: 1 }} onPress={() => navigation?.navigate?.('Subscriptions')} />
            <Btn label={t('كلّم الكابتن')} style={{ flex: 1 }} icon={<MessageCircle size={16} color="#fff" />} onPress={() => navigation?.navigate?.('Tabs', { screen: 'Chat' })} />
          </View>
          <Pressable style={{ alignItems: 'center', marginTop: 14 }} onPress={list.refresh}>
            <Text style={s.refresh}>{t('حدّث الحالة')}</Text>
          </Pressable>
        </>
      )}
    </Screen>
  );
};

const s = StyleSheet.create({
  center: { alignItems: 'center', marginTop: 30, gap: 10 },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.ink, textAlign: 'center' },
  sub: { fontFamily: fonts.body, fontSize: size.small, color: colors.muted, textAlign: 'center', lineHeight: 22, paddingHorizontal: 12 },
  cardTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right', marginBottom: 12 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  dot: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.bgTint, alignItems: 'center', justifyContent: 'center' },
  dotText: { fontFamily: fonts.bold, fontSize: 10, color: '#fff' },
  stepText: { fontFamily: fonts.body, fontSize: size.small, color: colors.muted, textAlign: 'right', flex: 1 },
  refresh: { fontFamily: fonts.medium, fontSize: size.tiny, color: colors.primary },
});
