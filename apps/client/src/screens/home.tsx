import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Bell, ChevronLeft, Flame, Search, Sparkles, Target, TrendingDown } from 'lucide-react-native';
import { Avatar, Card, Chip, Progress, Screen, Section, Stars } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { captains as captainsApi, programs as programsApi, subscriptions } from '../data/store';
import { useApiResource } from '../data/useApi';
import { colors, fonts, gradients, radius, size, softShadow, space } from '../theme/tokens';
import { t } from '../i18n';

type Card_ = {
  id: string;
  name: string;
  title: string;
  category: string | null;
  tags: string[];
  rating: number | null;
  reviewsCount: number | null;
  city: string | null;
  verified: boolean;
  priceFrom: number | null;
};

type Program = {
  id: string;
  name: string;
  days: { id: string; dayKey: string; name: string; exercises: { id: string; completed: boolean }[] }[];
};

type Sub = { id: string; captainName?: string; planName?: string; status: string; endDate: string | null };

const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export const HomeScreen: React.FC<any> = ({ navigation }) => {
  const [sport, setSport] = useState(t('الكل'));

  const me = useApiResource<{ user: { name: string; goal: string | null } } | null>(() => captainsApi.me() as any, null);
  const subs = useApiResource<{ subscriptions: Sub[] }>(() => subscriptions.list('active') as any, { subscriptions: [] });
  const programs = useApiResource<{ programs: Program[] }>(() => programsApi.list() as any, { programs: [] });
  const coaches = useApiResource<{ captains: Card_[] }>(
    () => captainsApi.list({ limit: 20 }) as unknown as Promise<{ captains: Card_[] }>,
    { captains: [] }
  );

  const user = me.data?.user || null;
  const activeSub = (subs.data.subscriptions || [])[0] || null;
  const program = (programs.data.programs || [])[0] || null;

  const todayDay = useMemo(() => {
    if (!program) return null;
    const key = DAY_KEYS[new Date().getDay()];
    return program.days.find((d) => d.dayKey === key) || program.days[0] || null;
  }, [program]);

  const doneToday = todayDay ? todayDay.exercises.filter((e) => e.completed).length : 0;
  const totalToday = todayDay ? todayDay.exercises.length : 0;

  const list = coaches.data.captains || [];
  const sports = useMemo(() => {
    const seen = new Set<string>();
    list.forEach((c) => c.category && seen.add(c.category));
    return [t('الكل'), ...Array.from(seen)];
  }, [list]);
  const shown = sport === t('الكل') ? list : list.filter((c) => c.category === sport);

  const daysLeft = activeSub?.endDate ? Math.max(Math.ceil((new Date(activeSub.endDate).getTime() - Date.now()) / 86400000), 0) : null;

  return (
    <Screen scroll>
      <View style={s.top}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Avatar name={user?.name || t('أهلاً')} size={44} />
          <View>
            <Text style={s.hello}>{t('أهلاً بيك')}</Text>
            <Text style={s.name}>{user?.name || '…'}</Text>
          </View>
        </View>
        <Pressable style={s.bell} onPress={() => navigation?.navigate?.('Notifications')}>
          <Bell size={19} color={colors.ink2} />
        </Pressable>
      </View>

      <Pressable style={s.search} onPress={() => navigation?.navigate?.('Explore')}>
        <Search size={18} color={colors.faint} />
        <Text style={s.searchText}>{t('دور على كابتن أو رياضة')}</Text>
      </Pressable>

      {sports.length > 1 ? (
        <View style={s.chips}>
          {sports.map((sp) => (
            <Chip key={sp} label={sp} active={sport === sp} onPress={() => setSport(sp)} />
          ))}
        </View>
      ) : null}

      <LinearGradient colors={gradients.hero as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Sparkles size={16} color="rgba(255,255,255,0.85)" />
          <Text style={s.heroKicker}>{activeSub ? `${t("مع")} ${activeSub.captainName || t('كابتنك')} · ${activeSub.planName || t('باقة')}` : t('هدفك')}</Text>
        </View>
        {activeSub ? (
          <>
            <Text style={s.heroTitle}>{todayDay ? todayDay.name : t('برنامجك')}</Text>
            <Text style={s.heroSub}>
              {totalToday ? `${doneToday} ${t("من")} ${totalToday} ${t("تمارين خلصتهم النهاردة")}` : t('كابتنك لسه بيضيف تمارين النهاردة')}
            </Text>
            <View style={s.weekRow}>
              <Progress value={totalToday ? doneToday / totalToday : 0} tone="#fff" track="rgba(255,255,255,0.28)" height={8} />
              {daysLeft !== null ? (
                <View style={[s.streak, { marginTop: 12 }]}>
                  <Flame size={13} color="#fff" />
                  <Text style={s.streakText}>{t('فاضل')}{daysLeft} {t('يوم في اشتراكك')}</Text>
                </View>
              ) : null}
            </View>
          </>
        ) : (
          <>
            <Text style={s.heroTitle}>{user?.goal ? `${t("هدفك:")} ${user.goal}` : t('ابدأ رحلتك')}</Text>
            <Text style={s.heroSub}>{t('اختار كابتن وباقة، وأول ما اشتراكك يتفعل هتلاقي برنامجك هنا.')}</Text>
          </>
        )}
      </LinearGradient>

      <View style={s.quickRow}>
        {[
          { id: 'q1', label: t('تمرين النهاردة'), icon: <Target size={18} color={colors.primary} />, go: 'Workout' },
          { id: 'q2', label: t('برنامجي'), icon: <TrendingDown size={18} color={colors.mint} />, go: 'Program' },
          { id: 'q3', label: t('خطة الأكل'), icon: <Flame size={18} color={colors.amber} />, go: 'MealPlan' },
        ].map((q) => (
          <Pressable key={q.id} style={s.quick} onPress={() => navigation?.navigate?.(q.go)}>
            <View style={s.quickIcon}>{q.icon}</View>
            <Text style={s.quickLabel}>{q.label}</Text>
          </Pressable>
        ))}
      </View>

      <Section title={t('برنامجك الحالي')} action={program ? t('التفاصيل') : undefined} onPress={() => navigation?.navigate?.('Program')} />
      {programs.loading && !program ? (
        <SectionLoading />
      ) : programs.error && !program ? (
        <ErrorState message={programs.error} onRetry={programs.refresh} />
      ) : !program ? (
        <EmptyState
          title={t('مفيش برنامج لسه')}
          hint={t('الكابتن بيبني برنامجك بعد ما اشتراكك يتأكد')}
          action={{ label: t('استكشف الكباتن'), onPress: () => navigation?.navigate?.('Explore') }}
        />
      ) : (
        <Card onPress={() => navigation?.navigate?.('Workout', { programId: program.id, dayId: todayDay?.id })}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={s.dayBadge}>
              <Text style={s.dayBadgeNum}>
                {doneToday}/{totalToday}
              </Text>
              <Text style={s.dayBadgeLabel}>{t('تمارين')}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.cardTitle}>{todayDay ? todayDay.name : program.name}</Text>
              <Text style={s.cardSub}>{program.name}</Text>
            </View>
            <ChevronLeft size={18} color={colors.faint} />
          </View>
          <View style={{ marginTop: 10 }}>
            <Progress value={totalToday ? doneToday / totalToday : 0} />
          </View>
        </Card>
      )}

      <Section title={t('كباتن مقترحين ليك')} action={list.length ? t('شوف الكل') : undefined} onPress={() => navigation?.navigate?.('Explore')} />
      {coaches.loading && !list.length ? (
        <SectionLoading />
      ) : coaches.error && !list.length ? (
        <ErrorState message={coaches.error} onRetry={coaches.refresh} />
      ) : shown.length === 0 ? (
        <EmptyState title={t('مفيش كباتن لسه')} hint={t('أول ما كابتن يسجل وينشر باقات هتلاقيه هنا')} />
      ) : (
        <View style={{ gap: 12 }}>
          {shown.slice(0, 3).map((c) => (
            <Card key={c.id} onPress={() => navigation?.navigate?.('CaptainProfile', { coachId: c.id })}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Avatar name={c.name} size={52} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Text style={s.coachName}>{c.name}</Text>
                    {c.verified ? <View style={s.verified}><Text style={s.verifiedTick}>✓</Text></View> : null}
                  </View>
                  <Text style={s.coachTitle}>{c.title}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
                    <Stars value={c.rating ?? 0} count={c.reviewsCount ?? 0} />
                    {c.city ? (
                      <>
                        <Text style={s.dotSep}>·</Text>
                        <Text style={s.distance}>{c.city}</Text>
                      </>
                    ) : null}
                  </View>
                </View>
                {c.priceFrom ? (
                  <View style={{ alignItems: 'flex-start' }}>
                    <Text style={s.price}>{c.priceFrom.toLocaleString('en-US')}</Text>
                    <Text style={s.priceCur}>{t('ج.م')}</Text>
                  </View>
                ) : null}
              </View>
              {c.tags.length ? (
                <View style={s.tagRow}>
                  {c.tags.slice(0, 3).map((tg) => (
                    <View key={tg} style={s.tag}><Text style={s.tagText}>{tg}</Text></View>
                  ))}
                </View>
              ) : null}
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  hello: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.muted, textAlign: 'right' },
  name: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.ink },
  bell: { width: 44, height: 44, borderRadius: 16, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  dot: { position: 'absolute', top: 12, left: 13, width: 7, height: 7, borderRadius: 4, backgroundColor: colors.rose },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 54, borderRadius: radius.md, backgroundColor: colors.white, paddingHorizontal: space.x4, marginTop: 18, ...softShadow },
  searchText: { fontFamily: fonts.body, fontSize: size.body, color: colors.faint },
  chips: { flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' },
  hero: { borderRadius: radius.xl, padding: space.x5, marginTop: 18 },
  heroKicker: { fontFamily: fonts.medium, fontSize: size.tiny, color: 'rgba(255,255,255,0.9)', textAlign: 'right' },
  heroTitle: { fontFamily: fonts.display, fontSize: 24, color: '#fff', textAlign: 'right', marginTop: 10 },
  heroSub: { fontFamily: fonts.body, fontSize: size.small, color: 'rgba(255,255,255,0.82)', textAlign: 'right', marginTop: 6 },
  weekRow: { marginTop: 16 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-end', paddingHorizontal: 10, height: 26, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.18)' },
  streakText: { fontFamily: fonts.medium, fontSize: 10, color: '#fff' },
  quickRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  quick: { flex: 1, backgroundColor: colors.white, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center', gap: 8, ...softShadow },
  quickIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.bgTint, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.ink2 },
  dayBadge: { width: 58, height: 58, borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  dayBadgeNum: { fontFamily: fonts.display, fontSize: 16, color: colors.primary },
  dayBadgeLabel: { fontFamily: fonts.body, fontSize: 9, color: colors.primary },
  cardTitle: { fontFamily: fonts.kufi, fontSize: size.h3 - 1, color: colors.ink, textAlign: 'right' },
  cardSub: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 3 },
  coachName: { fontFamily: fonts.kufi, fontSize: size.h3 - 1, color: colors.ink },
  coachTitle: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 2 },
  verified: { width: 15, height: 15, borderRadius: 8, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  verifiedTick: { fontFamily: fonts.bold, fontSize: 9, color: '#fff' },
  dotSep: { color: colors.faint, fontSize: 12 },
  distance: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted },
  price: { fontFamily: fonts.display, fontSize: 16, color: colors.primary },
  priceCur: { fontFamily: fonts.body, fontSize: 9, color: colors.faint },
  tagRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 12 },
  tag: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.bgTint },
  tagText: { fontFamily: fonts.medium, fontSize: 9.5, color: colors.ink2 },
});
