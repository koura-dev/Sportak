import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, Award, BadgeCheck, Bookmark, ChevronLeft, MessageCircle, Star, Users } from 'lucide-react-native';
import { Avatar, Btn, Card, Pill, Screen, Section, Stars } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { captains, chat, misc } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, gradients, radius, size, softShadow, space } from '../theme/tokens';
import { t } from '../i18n';

type Profile = {
  captain: {
    id: string;
    name: string;
    title: string;
    bio: string;
    category: string | null;
    tags: string[];
    rating: number | null;
    reviewsCount: number | null;
    traineesCount: number | null;
    experienceYears: number | null;
    achievements: string;
    avatarUrl: string | null;
    city: string | null;
    verified: boolean;
    priceFrom: number | null;
  };
  plans: { id: string; name: string; description: string; price: number; period: string; popular: boolean; discount: string | null; features: string[]; active: boolean }[];
  reviews: { id: string; traineeName?: string; rating: number; comment: string | null; createdAt: string }[];
  certificates: { id: string; title: string; fileUrl: string }[];
  results: { id: string; title: string; duration: string; imageUrl: string | null }[];
};

export const CaptainProfileScreen: React.FC<any> = ({ navigation, route }) => {
  const captainId: string = route?.params?.coachId ?? '';

  const profile = useApiResource<Profile | null>(
    () => (captainId ? (captains.profile(captainId) as Promise<Profile>) : Promise.resolve(null)),
    null,
    [captainId]
  );
  const favorites = useApiResource<{ favorites: { captainId: string }[] }>(() => misc.favorites(), { favorites: [] });
  const openChat = useApiAction(chat.openWith);
  const addFav = useApiAction(misc.addFavorite);
  const removeFav = useApiAction(misc.removeFavorite);

  const data = profile.data;
  const isFavorite = (favorites.data.favorites || []).some((f) => f.captainId === captainId);

  const message = async () => {
    if (!data) return;
    const res = await openChat.run(data.captain.id);
    if (res) {
      navigation?.navigate?.('ChatThread', { chatId: res.conversationId, name: data.captain.name, peerId: data.captain.id });
    } else {
      Alert.alert(t('مش عارفين نفتح الشات'), openChat.error || t('حاول تاني بعد شوية'));
    }
  };

  const toggleFavorite = async () => {
    const res = isFavorite ? await removeFav.run(captainId) : await addFav.run(captainId);
    if (res) favorites.refresh();
    else Alert.alert(t('مش عارفين نحفظ'), addFav.error || removeFav.error || t('حاول تاني بعد شوية'));
  };

  if (profile.loading && !data) return <Screen><SectionLoading label={t('بنجيب بروفايل الكابتن')} /></Screen>;
  if (profile.error && !data) return <Screen><ErrorState message={profile.error} onRetry={profile.refresh} /></Screen>;
  if (!data) return <Screen><EmptyState title={t('الكابتن مش موجود')} hint={t('ممكن يكون الرابط قديم')} /></Screen>;

  const coach = data.captain;
  const plans = (data.plans || []).filter((p) => p.active);
  const reviews = data.reviews || [];
  const cheapest = plans.length ? plans.reduce((min, p) => (p.price < min.price ? p : min), plans[0]) : null;

  const goCheckout = (plan: Profile['plans'][number]) =>
    navigation?.navigate?.('Checkout', {
      planId: plan.id,
      captainId: coach.id,
      planTitle: plan.name,
      planPrice: plan.price,
      planDuration: plan.period,
    });

  return (
    <Screen bottomPad={140}>
      <View style={s.top}>
        <Pressable style={s.iconBtn} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.ink2} />
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable style={s.iconBtn} onPress={message}>
            <MessageCircle size={18} color={colors.ink2} />
          </Pressable>
          <Pressable style={[s.iconBtn, isFavorite && { backgroundColor: colors.primarySoft }]} onPress={toggleFavorite}>
            <Bookmark size={18} color={isFavorite ? colors.primary : colors.ink2} fill={isFavorite ? colors.primary : 'transparent'} />
          </Pressable>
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
          <Text style={s.title}>{coach.title || t('كابتن')}</Text>
          {coach.tags.length ? (
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              {coach.tags.map((tg) => (
                <Pill key={tg} label={tg} tone="primary" />
              ))}
            </View>
          ) : null}
        </View>

        <View style={s.stats}>
          {[
            { l: t('التقييم'), v: coach.rating ? `${coach.rating}` : '—', icon: <Star size={13} color={colors.gold} fill={colors.gold} /> },
            { l: t('متدربين'), v: `${coach.traineesCount ?? 0}`, icon: <Users size={13} color={colors.primary} /> },
            { l: t('سنين خبرة'), v: `${coach.experienceYears ?? 0}`, icon: <Award size={13} color={colors.mint} /> },
          ].map((x) => (
            <View key={x.l} style={s.stat}>
              {x.icon}
              <Text style={s.statValue}>{x.v}</Text>
              <Text style={s.statLabel}>{x.l}</Text>
            </View>
          ))}
        </View>
      </Card>

      <Section title={t('عن الكابتن')} />
      <Card>
        <Text style={s.bio}>{coach.bio || t('الكابتن لسه مكتبش نبذة عنه.')}</Text>
        {data.certificates?.length ? (
          <View style={s.certRow}>
            {data.certificates.map((c) => (
              <View key={c.id} style={s.cert}>
                <BadgeCheck size={13} color={colors.mint} />
                <Text style={s.certText}>{c.title}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </Card>

      <Section title={t('الباقات')} />
      {plans.length === 0 ? (
        <EmptyState title={t('مفيش باقات منشورة')} hint={t('الكابتن لسه منزلش باقات، جرّب كابتن تاني أو كلّمه على الشات')} action={{ label: t('كلّمه'), onPress: message }} />
      ) : (
        <View style={{ gap: 10 }}>
          {plans.map((p) => (
            <Card key={p.id} onPress={() => goCheckout(p)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={s.planTitle}>{p.name}</Text>
                    {p.popular ? <Pill label={t('الأكثر طلباً')} tone="amber" /> : null}
                  </View>
                  <Text style={s.planMeta}>
                    {p.period} · {p.features.length ? `${p.features.length} ${t("مميزات")}` : t('من غير مميزات مكتوبة')}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
                  <Text style={s.planPrice}>{p.price.toLocaleString('en-US')}</Text>
                  <Text style={s.planCur}>{t('ج.م')}</Text>
                </View>
                <ChevronLeft size={16} color={colors.faint} />
              </View>
            </Card>
          ))}
        </View>
      )}

      <Section title={t('تقييمات المتدربين')} />
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={s.bigRating}>{coach.rating ? coach.rating : '—'}</Text>
          <View style={{ flex: 1 }}>
            <Stars value={coach.rating ?? 0} count={coach.reviewsCount ?? 0} size={13} />
            <Text style={s.ratingHint}>
              {coach.reviewsCount ? `${t("بناءً على")} ${coach.reviewsCount} ${t("تقييم")}` : t('لسه مفيش تقييمات')}
            </Text>
          </View>
        </View>
        {reviews.length === 0 ? (
          <Text style={[s.ratingHint, { marginTop: 12 }]}>{t('أول ما المتدربين يقيّموه، التقييمات هتظهر هنا.')}</Text>
        ) : (
          reviews.slice(0, 5).map((r) => (
            <View key={r.id} style={s.review}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Avatar name={r.traineeName || t('متدرب')} size={32} />
                <Text style={s.reviewName}>{r.traineeName || t('متدرب')}</Text>
                <View style={{ flex: 1 }} />
                <Stars value={r.rating} />
              </View>
              {r.comment ? <Text style={s.reviewText}>{r.comment}</Text> : null}
            </View>
          ))
        )}
      </Card>

      {cheapest ? (
        <View style={s.sticky}>
          <View>
            <Text style={s.stickyLabel}>{t('يبدأ من')}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
              <Text style={s.stickyPrice}>{cheapest.price.toLocaleString('en-US')}</Text>
              <Text style={s.stickyCur}>{t('ج.م')}</Text>
            </View>
          </View>
          <Btn
            label={t('احجز حصة')}
            variant="soft"
            style={{ flex: 1 }}
            onPress={() => navigation?.navigate?.('Booking', { captainId: coach.id, captainName: coach.name })}
          />
          <Btn label={t('اشترك دلوقتي')} style={{ flex: 1 }} onPress={() => goCheckout(cheapest)} />
        </View>
      ) : null}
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
  reviewName: { fontFamily: fonts.medium, fontSize: size.tiny, color: colors.ink },
  reviewText: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 8, lineHeight: 19 },
  sticky: { position: 'absolute', left: 20, right: 20, bottom: 24, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.white, borderRadius: radius.lg, padding: 12, ...softShadow },
  stickyLabel: { fontFamily: fonts.body, fontSize: 9.5, color: colors.muted, textAlign: 'right' },
  stickyPrice: { fontFamily: fonts.display, fontSize: 19, color: colors.ink },
  stickyCur: { fontFamily: fonts.body, fontSize: 10, color: colors.muted },
});
