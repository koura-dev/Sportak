import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Bell, ChevronLeft, Flame, Search, Sparkles, Target, TrendingDown } from 'lucide-react-native';
import { Avatar, Btn, Card, Chip, Progress, Screen, Section, Stars, t } from '../components/ui';
import { coaches as demoCoaches, me, sports, todayWorkout, weekDone } from '../data/mock';
import type { Coach } from '../data/mock';
import { captains as captainsApi } from '../data/store';
import type { CaptainCard } from '../data/store';
import { useApiResource } from '../data/useApi';

/** The API returns a captain card; the screen renders the demo `Coach` shape. */
const toCoach = (c: CaptainCard): Coach => ({
  id: c.id,
  name: c.name,
  title: c.title,
  rating: c.rating ?? 0,
  reviews: c.reviewsCount ?? 0,
  price: c.priceFrom ?? 0,
  verified: c.verified,
  tags: c.tags ?? [],
  distance: c.city ?? '—',
  trainees: c.traineesCount ?? 0,
  years: c.experienceYears ?? 0,
  bio: c.bio ?? '',
  certs: [],
});
import { colors, fonts, gradients, radius, size, softShadow, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

export const HomeScreen: React.FC<any> = ({ navigation }) => {
  const [sport, setSport] = useState('الكل');

  // Live captains when the build has a server, the demo list otherwise.
  const { data: coaches } = useApiResource(
    () => captainsApi.list({ limit: 10 }).then((r) => r.captains.map(toCoach)),
    demoCoaches
  );

  return (
    <Screen>
      <View style={s.top}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Avatar name={me.name} size={44} />
          <View>
            <Text style={s.hello}>صباح الخير</Text>
            <Text style={s.name}>{me.name}</Text>
          </View>
        </View>
        <Pressable style={s.bell} onPress={() => notAvailable()}>
          <Bell size={19} color={colors.ink2} />
          <View style={s.dot} />
        </Pressable>
      </View>

      <Pressable style={s.search} onPress={() => navigation?.navigate?.('Explore')}>
        <Search size={18} color={colors.faint} />
        <Text style={s.searchText}>دور على كابتن أو رياضة</Text>
      </Pressable>

      <View style={s.chips}>
        {sports.map((sp) => (
          <Chip key={sp} label={sp} active={sport === sp} onPress={() => setSport(sp)} />
        ))}
      </View>

      <LinearGradient colors={gradients.hero as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Sparkles size={16} color="rgba(255,255,255,0.85)" />
          <Text style={s.heroKicker}>هدفك: {me.goal}</Text>
        </View>
        <Text style={s.heroTitle}>كمّل الأسبوع ده</Text>
        <Text style={s.heroSub}>فاضلك حصة واحدة وتكمل {me.sessionsGoal} حصص</Text>
        <View style={s.weekRow}>
          {weekDone.map((d, i) => (
            <View key={i} style={[s.weekDot, d === 1 && { backgroundColor: '#fff' }]}>
              {d === 1 ? <Text style={s.weekDotText}>✓</Text> : <View style={s.weekDotEmpty} />}
            </View>
          ))}
          <View style={{ flex: 1 }} />
          <View style={s.streak}>
            <Flame size={13} color="#fff" />
            <Text style={s.streakText}>{me.streak} يوم متواصل</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={s.quickRow}>
        {[
          { id: 'q1', label: 'تمرين النهاردة', icon: <Target size={18} color={colors.primary} />, go: 'Workout' },
          { id: 'q2', label: 'برنامجي', icon: <TrendingDown size={18} color={colors.mint} />, go: 'Program' },
          { id: 'q3', label: 'خطة الأكل', icon: <Flame size={18} color={colors.amber} />, go: 'MealPlan' },
        ].map((q) => (
          <Pressable key={q.id} style={s.quick} onPress={() => navigation?.navigate?.(q.go)}>
            <View style={s.quickIcon}>{q.icon}</View>
            <Text style={s.quickLabel}>{q.label}</Text>
          </Pressable>
        ))}
      </View>

      <Section title="برنامجك الحالي" action="التفاصيل" onPress={() => navigation?.navigate?.('Program')} />
      <Card onPress={() => navigation?.navigate?.('Workout')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={s.dayBadge}>
            <Text style={s.dayBadgeNum}>{todayWorkout.done}/{todayWorkout.total}</Text>
            <Text style={s.dayBadgeLabel}>تمارين</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.cardTitle}>{todayWorkout.day}</Text>
            <Text style={s.cardSub}>{todayWorkout.week} · {todayWorkout.minutes} دقيقة</Text>
          </View>
          <ChevronLeft size={18} color={colors.faint} />
        </View>
        <View style={{}}>
          <Progress value={todayWorkout.done / todayWorkout.total} />
        </View>
      </Card>

      <Section title="كباتن مقترحين ليك" action="شوف الكل" onPress={() => navigation?.navigate?.('Explore')} />
      <View style={{ gap: 12 }}>
        {coaches.slice(0, 2).map((c) => (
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
                  <Stars value={c.rating} count={c.reviews} />
                  <Text style={s.dotSep}>·</Text>
                  <Text style={s.distance}>{c.distance}</Text>
                </View>
              </View>
              <View style={{ alignItems: 'flex-start' }}>
                <Text style={s.price}>{c.price}</Text>
                <Text style={s.priceCur}>ج.م / شهر</Text>
              </View>
            </View>
            <View style={s.tagRow}>
              {c.tags.map((tg) => (
                <View key={tg} style={s.tag}><Text style={s.tagText}>{tg}</Text></View>
              ))}
            </View>
          </Card>
        ))}
      </View>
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
  weekRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 16 },
  weekDot: { width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  weekDotText: { fontFamily: fonts.bold, fontSize: 13, color: colors.primary },
  weekDotEmpty: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.55)' },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, height: 26, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.18)' },
  streakText: { fontFamily: fonts.medium, fontSize: 10, color: '#fff' },
  quickRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  quick: { flex: 1, backgroundColor: colors.white, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center', gap: 8, ...softShadow },
  quickIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.bgTint, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.ink2 },
  dayBadge: { width: 54, height: 54, borderRadius: 18, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  dayBadgeNum: { fontFamily: fonts.display, fontSize: 15, color: colors.primary },
  dayBadgeLabel: { fontFamily: fonts.body, fontSize: 9, color: colors.primary },
  cardTitle: { fontFamily: fonts.kufi, fontSize: size.h3 - 1, color: colors.ink, textAlign: 'right' },
  cardSub: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 3 },
  coachName: { fontFamily: fonts.kufi, fontSize: size.h3 - 1, color: colors.ink },
  verified: { width: 15, height: 15, borderRadius: 8, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  verifiedTick: { fontFamily: fonts.bold, fontSize: 9, color: '#fff' },
  coachTitle: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 2 },
  dotSep: { color: colors.faint, fontSize: 12 },
  distance: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted },
  price: { fontFamily: fonts.display, fontSize: 17, color: colors.primary },
  priceCur: { fontFamily: fonts.body, fontSize: 9, color: colors.muted },
  tagRow: { flexDirection: 'row', gap: 6, marginTop: 12, flexWrap: 'wrap' },
  tag: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.bgTint },
  tagText: { fontFamily: fonts.medium, fontSize: 9.5, color: colors.ink2 },
});
