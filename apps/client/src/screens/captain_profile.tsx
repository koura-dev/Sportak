import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, Award, BadgeCheck, Bookmark, ChevronLeft, MessageCircle, Star, Users } from 'lucide-react-native';
import { Avatar, Btn, Card, Pill, Progress, Screen, Section, Stars, t } from '../components/ui';
import { coaches, plans, reviews } from '../data/mock';
import { colors, fonts, gradients, radius, size, softShadow, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

export const CaptainProfileScreen: React.FC<any> = ({ navigation, route }) => {
  const coach = coaches.find((c) => c.id === route?.params?.coachId) || coaches[0];

  return (
    <Screen bottomPad={140}>
      <View style={s.top}>
        <Pressable style={s.iconBtn} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.ink2} />
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable style={s.iconBtn} onPress={() => notAvailable()}><MessageCircle size={18} color={colors.ink2} /></Pressable>
          <Pressable style={s.iconBtn} onPress={() => notAvailable()}><Bookmark size={18} color={colors.ink2} /></Pressable>
        </View>
      </View>

      <Card style={s.hero}>
        <LinearGradient colors={gradients.soft as any} style={s.heroBg} />
        <View style={{ alignItems: 'center' }}>
          <Avatar name={coach.name} size={84} ring />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
            <Text style={s.name}>{coach.name}</Text>
            {coach.verified ? <BadgeCheck size={17} color={colors.primary} /> : null}
          </View>
          <Text style={s.title}>{coach.title}</Text>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
            {coach.tags.map((tg) => <Pill key={tg} label={tg} tone="primary" />)}
          </View>
        </View>

        <View style={s.stats}>
          {[
            { l: 'التقييم', v: `${coach.rating}`, icon: <Star size={13} color={colors.gold} fill={colors.gold} /> },
            { l: 'متدربين', v: `${coach.trainees}`, icon: <Users size={13} color={colors.primary} /> },
            { l: 'سنين خبرة', v: `${coach.years}`, icon: <Award size={13} color={colors.mint} /> },
          ].map((x) => (
            <View key={x.l} style={s.stat}>
              {x.icon}
              <Text style={s.statValue}>{x.v}</Text>
              <Text style={s.statLabel}>{x.l}</Text>
            </View>
          ))}
        </View>
      </Card>

      <Section title="عن الكابتن" />
      <Card>
        <Text style={s.bio}>{coach.bio}</Text>
        <View style={s.certRow}>
          {coach.certs.map((c) => (
            <View key={c} style={s.cert}>
              <BadgeCheck size={13} color={colors.mint} />
              <Text style={s.certText}>{c}</Text>
            </View>
          ))}
        </View>
      </Card>

      <Section title="الباقات" action="كل الباقات" />
      <View style={{ gap: 10 }}>
        {plans.map((p) => (
          <Card key={p.id} onPress={() => navigation?.navigate?.('Checkout', { planId: p.id })}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={s.planTitle}>{p.title}</Text>
                  {p.popular ? <Pill label="الأكثر طلباً" tone="amber" /> : null}
                </View>
                <Text style={s.planMeta}>{p.duration} · {p.features.length} مميزات</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}><Text style={s.planPrice}>{p.price}</Text><Text style={s.planCur}>ج.م</Text></View>
              <ChevronLeft size={16} color={colors.faint} />
            </View>
          </Card>
        ))}
      </View>

      <Section title="تقييمات المتدربين" action="كل التقييمات" />
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={s.bigRating}>{coach.rating}</Text>
          <View style={{ flex: 1 }}>
            <Stars value={coach.rating} count={coach.reviews} size={13} />
            <View style={{ marginTop: 8 }}><Progress value={0.96} tone={colors.gold} height={6} /></View>
            <Text style={s.ratingHint}>96% من المتدربين راضيين</Text>
          </View>
        </View>
        {reviews.slice(0, 2).map((r) => (
          <View key={r.id} style={s.review}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Avatar name={r.name} size={32} />
              <Text style={s.reviewName}>{r.name}</Text>
              <View style={{ flex: 1 }} />
              <Stars value={r.rating} />
            </View>
            <Text style={s.reviewText}>{r.text}</Text>
          </View>
        ))}
      </Card>

      <View style={s.sticky}>
        <View>
          <Text style={s.stickyLabel}>يبدأ من</Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}><Text style={s.stickyPrice}>{plans[2].price}</Text><Text style={s.stickyCur}>ج.م</Text></View>
        </View>
        <Btn label="اشترك دلوقتي" style={{ flex: 1 }} onPress={() => navigation?.navigate?.('Checkout', { planId: 'p1' })} />
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  iconBtn: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  hero: { marginTop: 16, overflow: 'hidden', paddingTop: space.x5 },
  heroBg: { position: 'absolute', top: 0, left: 0, right: 0, height: 130 },
  name: { fontFamily: fonts.display, fontSize: 20, color: colors.ink, paddingHorizontal: 2, flexShrink: 1 },
  title: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.muted, marginTop: 4 },
  stats: { flexDirection: 'row', gap: 8, marginTop: 18 },
  stat: { flex: 1, alignItems: 'center', backgroundColor: colors.bgTint, borderRadius: radius.sm, paddingVertical: 10, gap: 3 },
  statValue: { fontFamily: fonts.display, fontSize: 15, color: colors.ink },
  statLabel: { fontFamily: fonts.body, fontSize: 9.5, color: colors.muted },
  bio: { fontFamily: fonts.body, fontSize: size.small, color: colors.ink2, textAlign: 'right', lineHeight: 21 },
  certRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  cert: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: colors.mintSoft },
  certText: { fontFamily: fonts.medium, fontSize: 9.5, color: '#039B70' },
  planTitle: { fontFamily: fonts.kufi, fontSize: size.h3 - 2, color: colors.ink },
  planMeta: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 3 },
  planPrice: { fontFamily: fonts.display, fontSize: 16, color: colors.primary },
  planCur: { fontFamily: fonts.body, fontSize: 10, color: colors.primary },
  bigRating: { fontFamily: fonts.display, fontSize: 32, color: colors.ink },
  ratingHint: { fontFamily: fonts.body, fontSize: 9.5, color: colors.muted, textAlign: 'right', marginTop: 5 },
  review: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.lineSoft },
  reviewName: { fontFamily: fonts.medium, fontSize: 11.5, color: colors.ink },
  reviewText: { fontFamily: fonts.body, fontSize: 11, color: colors.ink2, textAlign: 'right', lineHeight: 18, marginTop: 8 },
  sticky: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20, backgroundColor: colors.white, borderRadius: radius.lg, padding: 12, ...softShadow },
  stickyLabel: { fontFamily: fonts.body, fontSize: 9.5, color: colors.muted, textAlign: 'right' },
  stickyCur: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted },
  stickyPrice: { fontFamily: fonts.display, fontSize: 17, color: colors.ink },
});
