import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, CalendarCheck } from 'lucide-react-native';
import { Avatar, Btn, Card, Pill, Progress, Screen } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { chat, subscriptions } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { t } from '../i18n';

type Sub = {
  id: string;
  captainId: string;
  planId: string;
  status: 'pending' | 'active' | 'expired' | 'cancelled' | 'rejected';
  price: number;
  period: string;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  captainName?: string;
  planName?: string;
};

const pill = (st: Sub['status']): { label: string; tone: 'mint' | 'amber' | 'neutral' | 'rose' } => {
  if (st === 'active') return { label: t('نشط'), tone: 'mint' };
  if (st === 'pending') return { label: t('في انتظار موافقة الكابتن'), tone: 'amber' };
  if (st === 'expired') return { label: t('منتهي'), tone: 'neutral' };
  return { label: t('ملغي'), tone: 'rose' };
};

const progressOf = (sub: Sub) => {
  if (!sub.startDate || !sub.endDate) return 0;
  const start = new Date(sub.startDate).getTime();
  const end = new Date(sub.endDate).getTime();
  if (end <= start) return 1;
  return Math.max(0, Math.min(1, (Date.now() - start) / (end - start)));
};

export const SubscriptionsScreen: React.FC<any> = ({ navigation }) => {
  const list = useApiResource<{ subscriptions: Sub[] }>(() => subscriptions.list() as Promise<{ subscriptions: Sub[] }>, {
    subscriptions: [],
  });
  const cancel = useApiAction(subscriptions.cancel);
  const openChat = useApiAction(chat.openWith);

  const rows = list.data.subscriptions || [];

  const askCancel = (sub: Sub) => {
    Alert.alert(t('تلغي الاشتراك؟'), t('لو الكابتن موافق على الإلغاء، الاشتراك هيقف والشات هيفضل شغال.'), [
      { text: t('رجوع'), style: 'cancel' },
      {
        text: t('إلغاء الاشتراك'),
        style: 'destructive',
        onPress: async () => {
          const ok = await cancel.run(sub.id);
          if (ok) list.refresh();
          else Alert.alert(t('مش عارفين نلغي'), cancel.error || t('حاول تاني'));
        },
      },
    ]);
  };

  const message = async (sub: Sub) => {
    const res = await openChat.run(sub.captainId);
    if (res) navigation?.navigate?.('ChatThread', { chatId: res.conversationId, name: sub.captainName, peerId: sub.captainId });
    else Alert.alert(t('مش عارفين نفتح الشات'), openChat.error || t('حاول تاني'));
  };

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.ink2} />
        </Pressable>
        <Text style={s.title}>{t('اشتراكاتي')}</Text>
        <View style={{ width: 42 }} />
      </View>

      {list.loading && !rows.length ? (
        <SectionLoading label={t('بنجيب اشتراكاتك')} />
      ) : list.error && !rows.length ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : rows.length === 0 ? (
        <View style={{ marginTop: 16 }}>
          <EmptyState
            title={t('مفيش اشتراكات')}
            hint={t('اختار كابتن واشترك في باقة عشان تبدأ')}
            action={{ label: t('استكشف الكباتن'), onPress: () => navigation?.navigate?.('Explore') }}
          />
        </View>
      ) : (
        <View style={{ gap: 12, marginTop: 16 }}>
          {rows.map((sub) => {
            const p = pill(sub.status);
            const progress = progressOf(sub);
            return (
              <Card key={sub.id}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Avatar name={sub.captainName || t('الكابتن')} size={44} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.coach}>{sub.captainName || t('الكابتن')}</Text>
                    <Text style={s.plan}>
                      {sub.planName || t('باقة')} · {sub.price.toLocaleString('en-US')} {t('ج.م')}/ {sub.period}
                    </Text>
                  </View>
                  <Pill label={p.label} tone={p.tone} />
                </View>

                {sub.status === 'active' && sub.endDate ? (
                  <View style={{ marginTop: 12 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                      <Text style={s.meta}>{t('بينتهي')}{new Date(sub.endDate).toLocaleDateString('ar-EG')}</Text>
                      <Text style={s.pct}>{Math.round(progress * 100)}%</Text>
                    </View>
                    <Progress value={progress} />
                  </View>
                ) : null}

                <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
                  {sub.status === 'active' ? (
                    <Btn
                      label={t('افتح البرنامج')}
                      small
                      style={{ flex: 1 }}
                      onPress={() => navigation?.navigate?.('Program')}
                      icon={<CalendarCheck size={15} color="#fff" />}
                    />
                  ) : sub.status === 'pending' ? (
                    <Btn label={t('كلّم الكابتن')} small style={{ flex: 1 }} onPress={() => message(sub)} />
                  ) : (
                    <Btn label={t('اشترك تاني')} small style={{ flex: 1 }} onPress={() => navigation?.navigate?.('Explore')} />
                  )}
                  <Btn
                    label={sub.status === 'pending' ? t('إلغاء الطلب') : t('التفاصيل')}
                    small
                    variant="ghost"
                    style={{ width: 110 }}
                    onPress={() => (sub.status === 'pending' || sub.status === 'active' ? askCancel(sub) : message(sub))}
                  />
                </View>
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  coach: { fontFamily: fonts.kufi, fontSize: size.h3 - 2, color: colors.ink, textAlign: 'right' },
  plan: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 3 },
  meta: { fontFamily: fonts.body, fontSize: 10, color: colors.muted },
  pct: { fontFamily: fonts.medium, fontSize: 10, color: colors.ink2 },
});
