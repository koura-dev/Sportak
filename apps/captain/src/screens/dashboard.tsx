import React, { useMemo } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Bell, CalendarClock, ChevronLeft, Dumbbell, Plus, Star, UserPlus, Users, Wallet } from 'lucide-react-native';
import { Avatar, Btn, Card, Pill, Screen, SectionTitle, StatTile } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { captains, sessions, subscriptions } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, gradients, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

const quick = [
  { id: 'q1', label: t('برنامج جديد'), icon: <Dumbbell size={19} color={colors.accent} />, go: 'ProgramBuilder' },
  { id: 'q2', label: t('باقة جديدة'), icon: <Plus size={19} color={colors.info} />, go: 'AddPlan' },
  { id: 'q3', label: t('متدرب جديد'), icon: <UserPlus size={19} color={colors.success} />, go: 'Requests' },
  { id: 'q4', label: t('الأرباح'), icon: <Wallet size={19} color={colors.warn} />, go: 'Earnings' },
];

const WEEK_LETTERS = [t('ح'), t('ن'), t('ث'), t('ر'), t('خ'), t('ج'), t('س')];

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
};

const endOfToday = () => {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d.toISOString();
};

const clock = (iso: string) => {
  const d = new Date(iso);
  const h = d.getHours();
  const m = d.getMinutes();
  const suffix = h >= 12 ? t('م') : t('ص');
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, '0')} ${suffix}`;
};

type Dash = {
  captain: { id: string; name: string; avatarUrl: string | null; rating: number | null; reviewsCount: number | null; verified: boolean };
  counts: { activeSubscriptions: number; pendingRequests: number; todaySessions: number };
  earnings: { thisMonth: number; lastMonth: number; pending: number };
  week: { day: string; sessions: number }[];
};

type Sub = { id: string; traineeName?: string; planName?: string; price: number; createdAt: string; status: string };

export const DashboardScreen: React.FC<any> = ({ navigation }) => {
  const dash = useApiResource<Dash | null>(() => captains.dashboard() as Promise<Dash>, null);
  const today = useApiResource<{ sessions: any[] }>(() => sessions.list({ from: startOfToday(), to: endOfToday() }), { sessions: [] });
  const pending = useApiResource<{ subscriptions: Sub[] }>(() => subscriptions.list('pending') as Promise<{ subscriptions: Sub[] }>, {
    subscriptions: [],
  });
  const approve = useApiAction(subscriptions.approve);
  const reject = useApiAction(subscriptions.reject);

  const data = dash.data;
  const todayList = today.data.sessions || [];
  const requests = pending.data.subscriptions || [];

  const weekBars = useMemo(() => {
    const rows = data?.week?.length ? data.week : [];
    const max = Math.max(...rows.map((r) => r.sessions), 1);
    return rows.map((r) => ({ value: r.sessions, height: Math.max(6, (r.sessions / max) * 24), letter: WEEK_LETTERS[new Date(r.day).getDay()] }));
  }, [data?.week]);

  const growth =
    data && data.earnings.lastMonth > 0
      ? Math.round(((data.earnings.thisMonth - data.earnings.lastMonth) / data.earnings.lastMonth) * 100)
      : null;

  const decide = async (id: string, ok: boolean) => {
    const result = ok ? await approve.run(id) : await reject.run(id);
    if (result) {
      await Promise.all([pending.refresh(), dash.refresh(), today.refresh()]);
    } else {
      Alert.alert(t('مش عارفين ننفّذ الطلب'), approve.error || reject.error || t('حاول تاني بعد شوية'));
    }
  };

  if (dash.loading && !data) return <Screen scroll><SectionLoading label={t('بنجيب بياناتك')} /></Screen>;
  if (dash.error && !data) return <Screen scroll><ErrorState message={dash.error} onRetry={dash.refresh} /></Screen>;
  if (!data) return <Screen scroll><EmptyState title={t('مفيش بيانات لسه')} hint={t('حاول تحدّث الصفحة')} action={{ label: t('تحديث'), onPress: dash.refresh }} /></Screen>;

  return (
    <Screen scroll>
      {/* top bar */}
      <View style={s.topBar}>
        <View style={s.userRow}>
          <Avatar name={data.captain.name} size={46} online />
          <View>
            <Text style={s.hello}>{t('مساء الخير، كابتن')}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={s.name}>{data.captain.name}</Text>
              {data.captain.verified ? <View style={s.verified} /> : null}
            </View>
          </View>
        </View>
        <Pressable style={s.bell} onPress={() => navigation?.navigate?.('Notifications')}>
          <Bell size={19} color={colors.textDim} />
        </Pressable>
      </View>

      {/* hero */}
      <LinearGradient colors={gradients.hero as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
        <View style={s.heroTop}>
          <View style={{ flex: 1 }}>
            <Text style={s.heroLabel}>{t('أرباح الشهر')}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
              <Text style={s.heroValue}>{data.earnings.thisMonth.toLocaleString('en-US')}</Text>
              <Text style={s.heroCur}>{t('ج.م')}</Text>
            </View>
            <View style={s.deltaRow}>
              {growth === null ? (
                <Text style={s.deltaText}>{t('أول شهر ليك على سبورتك')}</Text>
              ) : (
                <>
                  <Pill label={`${growth >= 0 ? '+' : ''}${growth}%`} tone={growth >= 0 ? 'success' : 'warn'} />
                  <Text style={s.deltaText}>{t('عن الشهر اللي فات')}</Text>
                </>
              )}
            </View>
          </View>
          <View style={s.pendingBox}>
            <Text style={s.heroLabelSmall}>{t('مستحق')}</Text>
            <Text style={s.pendingValue}>{data.earnings.pending.toLocaleString('en-US')}</Text>
            <Text style={s.heroLabelSmall}>{t('ج.م')}</Text>
          </View>
        </View>
        <View style={s.heroDivider} />
        <View style={s.heroBottom}>
          <View style={{ flex: 1 }}>
            <Text style={s.heroLabelSmall}>{t('حصص آخر 7 أيام')}</Text>
            <Text style={s.heroSmall}>
              {data.week.reduce((sum, d) => sum + d.sessions, 0)} {t('حصة')}
            </Text>
          </View>
          <View style={s.weekChart}>
            {weekBars.map((bar, i) => (
              <View key={i} style={s.barCol}>
                <View style={[s.bar, { height: bar.height }, i === weekBars.length - 1 && { backgroundColor: colors.accent }]} />
                <Text style={[s.barLabel, i === weekBars.length - 1 && { color: colors.text }]}>{bar.letter}</Text>
              </View>
            ))}
          </View>
        </View>
      </LinearGradient>

      {/* stats */}
      <View style={s.statsRow}>
        <StatTile label={t('متدربين نشطين')} value={`${data.counts.activeSubscriptions}`} hint={t('اشتراك شغّال')} icon={<Users size={15} color={colors.textFaint} />} />
        <StatTile label={t('طلبات جديدة')} value={`${data.counts.pendingRequests}`} hint={t('محتاجة ردك')} hintTone={colors.warn} icon={<UserPlus size={15} color={colors.textFaint} />} />
        <StatTile
          label={t('التقييم')}
          value={data.captain.rating ? String(data.captain.rating) : '—'}
          hint={data.captain.reviewsCount ? `${data.captain.reviewsCount} ${t("تقييم")}` : t('مفيش تقييمات')}
          hintTone={colors.textDim}
          icon={<Star size={15} color={colors.textFaint} />}
        />
      </View>

      {/* quick actions */}
      <View style={s.quickRow}>
        {quick.map((q) => (
          <Pressable key={q.id} style={s.quick} onPress={() => navigation?.navigate?.(q.go)}>
            <View style={s.quickIcon}>{q.icon}</View>
            <Text style={s.quickLabel}>{q.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* today */}
      <SectionTitle title={t('حصة النهاردة')} action={todayList.length ? `${todayList.length} ${t("مواعيد")}` : t('الحجوزات')} onPress={() => navigation?.navigate?.('Bookings')} />
      {today.loading && !todayList.length ? (
        <SectionLoading />
      ) : today.error && !todayList.length ? (
        <ErrorState message={today.error} onRetry={today.refresh} />
      ) : todayList.length === 0 ? (
        <EmptyState title={t('مفيش حصص النهاردة')} hint={t('أي حصة تحجزها للمتدربين هتظهر هنا')} />
      ) : (
        <Card padded={false} style={{ overflow: 'hidden' }}>
          {todayList.map((sess, i) => (
            <Pressable
              key={sess.id}
              onPress={() => navigation?.navigate?.('TraineeProfile', { traineeId: sess.traineeId })}
              style={[s.session, i < todayList.length - 1 && s.sessionBorder]}
            >
              <View style={s.timeChip}>
                <Text style={s.timeText}>{clock(sess.scheduledAt)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.sessName}>{sess.traineeName || sess.title || t('حصة')}</Text>
                <Text style={s.sessKind}>{sess.title || t('حصة تدريب')} · {sess.durationMinutes} {t('دقيقة')}</Text>
              </View>
              <ChevronLeft size={18} color={colors.textFaint} />
            </Pressable>
          ))}
        </Card>
      )}

      {/* requests */}
      <SectionTitle title={t('طلبات محتاجة ردك')} action={requests.length ? t('الكل') : undefined} onPress={() => navigation?.navigate?.('Requests')} />
      {pending.loading && !requests.length ? (
        <SectionLoading />
      ) : pending.error && !requests.length ? (
        <ErrorState message={pending.error} onRetry={pending.refresh} />
      ) : requests.length === 0 ? (
        <EmptyState title={t('مفيش طلبات جديدة')} hint={t('أول ما حد يطلب باقة منك هتلاقيها هنا')} />
      ) : (
        <View style={{ gap: 10 }}>
          {requests.slice(0, 3).map((r) => (
            <Card key={r.id} onPress={() => navigation?.navigate?.('Requests')}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Avatar name={r.traineeName || t('متدرب')} size={40} />
                <View style={{ flex: 1 }}>
                  <Text style={s.reqName}>{r.traineeName || t('متدرب')}</Text>
                  <Text style={s.reqPlan}>{r.planName || t('باقة')}</Text>
                </View>
                <View style={{ alignItems: 'flex-start' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
                    <Text style={s.reqPrice}>{r.price.toLocaleString('en-US')}</Text>
                    <Text style={s.reqCur}>{t('ج.م')}</Text>
                  </View>
                  <Text style={s.reqWhen}>{new Date(r.createdAt).toLocaleDateString('ar-EG')}</Text>
                </View>
              </View>
              <View style={s.reqActions}>
                <Btn label={t('قبول')} small style={{ flex: 1 }} onPress={() => decide(r.id, true)} />
                <Btn label={t('رفض')} small variant="ghost" style={{ flex: 1 }} onPress={() => decide(r.id, false)} />
              </View>
            </Card>
          ))}
        </View>
      )}

      {/* next payout */}
      <Card style={s.payout}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={s.payoutIcon}><CalendarClock size={18} color={colors.success} /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.payoutTitle}>{t('مستحقاتك')}</Text>
            <Text style={s.payoutSub}>{data.earnings.pending.toLocaleString('en-US')} {t('ج.م في انتظار التحصيل')}</Text>
          </View>
          <Pressable onPress={() => navigation?.navigate?.('Earnings')}>
            <Text style={[s.link, { color: colors.success }]}>{t('التفاصيل')}</Text>
          </Pressable>
        </View>
      </Card>
    </Screen>
  );
};

const s = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  hello: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textFaint, textAlign: 'right' },
  name: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text },
  verified: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.success },
  bell: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },

  hero: { marginTop: 18, borderRadius: radius.xl, padding: space.x4, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroLabel: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', letterSpacing: 0.3 },
  heroValue: { fontFamily: fonts.display, fontSize: 32, color: colors.text, lineHeight: 44 },
  heroCur: { fontFamily: fonts.medium, fontSize: size.small, color: colors.textDim, marginBottom: 8 },
  deltaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  deltaText: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim },
  pendingBox: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: colors.line },
  pendingValue: { fontFamily: fonts.display, fontSize: 18, color: colors.text },
  heroDivider: { height: 1, backgroundColor: colors.line, marginVertical: space.x3 },
  heroBottom: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  weekChart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', width: 128 },
  barCol: { width: 15, alignItems: 'center', gap: 5 },
  bar: { width: 8, borderRadius: 2, backgroundColor: 'rgba(151,162,182,0.28)' },
  barLabel: { fontFamily: fonts.medium, fontSize: 9.5, color: colors.textDim, marginTop: 1 },
  heroLabelSmall: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textFaint, textAlign: 'right' },
  heroSmall: { fontFamily: fonts.kufi, fontSize: size.small, color: colors.text, textAlign: 'right', marginTop: 2 },

  statsRow: { flexDirection: 'row', gap: 10, marginTop: 14 },

  quickRow: { flexDirection: 'row', gap: 8, marginTop: 14, justifyContent: 'space-between' },
  quick: { flex: 1, alignItems: 'center', gap: 7, paddingVertical: 12, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  quickIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.surfaceUp, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.textDim },

  session: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: space.x3 },
  sessionBorder: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  timeChip: { width: 68, height: 38, borderRadius: 11, backgroundColor: colors.accentSoft, borderWidth: 1, borderColor: colors.accentLine, alignItems: 'center', justifyContent: 'center' },
  timeText: { fontFamily: fonts.kufi, fontSize: 11, color: colors.accent },
  sessName: { fontFamily: fonts.medium, fontSize: size.body, color: colors.text, textAlign: 'right' },
  sessKind: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textFaint, textAlign: 'right', marginTop: 2 },

  reqName: { fontFamily: fonts.medium, fontSize: size.body, color: colors.text, textAlign: 'right' },
  reqPlan: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 2 },
  reqCur: { fontFamily: fonts.medium, fontSize: 10, color: colors.dim },
  reqPrice: { fontFamily: fonts.kufi, fontSize: size.body, color: colors.text },
  reqWhen: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint, marginTop: 2, textAlign: 'left' },
  reqActions: { flexDirection: 'row', gap: 8, marginTop: 12 },

  payout: { marginTop: 16 },
  payoutIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' },
  payoutTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  payoutSub: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 2 },
  link: { fontFamily: fonts.medium, fontSize: size.small },
});
