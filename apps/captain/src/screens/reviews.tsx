import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Star } from 'lucide-react-native';
import { Avatar, Card, Pill, Progress, Screen, SectionTitle } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { captains, reviews as reviewsApi } from '../data/store';
import { useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

type Review = { id: string; traineeName?: string; rating: number; comment: string | null; createdAt: string };

export const ReviewsScreen: React.FC<any> = ({ navigation }) => {
  const me = useApiResource<{ user: { id: string; name: string } } | null>(() => captains.me() as any, null);
  const captainId = me.data?.user?.id;

  const list = useApiResource<{ reviews: Review[] }>(
    () => (captainId ? (reviewsApi.forCaptain(captainId) as Promise<{ reviews: Review[] }>) : Promise.resolve({ reviews: [] })),
    { reviews: [] },
    [captainId]
  );

  const rows = list.data.reviews || [];

  const summary = useMemo(() => {
    const total = rows.length;
    const average = total ? rows.reduce((n, r) => n + r.rating, 0) / total : 0;
    const dist = [5, 4, 3, 2, 1].map((stars) => {
      const count = rows.filter((r) => r.rating === stars).length;
      return { stars, value: total ? count / total : 0, count };
    });
    const happy = total ? Math.round((rows.filter((r) => r.rating >= 4).length / total) * 100) : 0;
    return { total, average: Math.round(average * 10) / 10, dist, happy };
  }, [rows]);

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>{t('تقييماتي')}</Text>
        <View style={{ width: 40 }} />
      </View>

      {list.loading && !rows.length ? (
        <SectionLoading label={t('بنجيب التقييمات')} />
      ) : list.error && !rows.length ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : rows.length === 0 ? (
        <View style={{ marginTop: 16 }}>
          <EmptyState title={t('لسه مفيش تقييمات')} hint={t('أول ما متدرب يقيّمك، هتلاقي التقييم وملخص النجوم هنا')} />
        </View>
      ) : (
        <>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <View style={{ alignItems: 'center' }}>
                <Text style={s.big}>{summary.average}</Text>
                <View style={{ flexDirection: 'row', gap: 2, marginTop: 4 }}>
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Star key={i} size={12} color={colors.gold} fill={i < Math.round(summary.average) ? colors.gold : 'transparent'} />
                  ))}
                </View>
                <Text style={s.count}>{summary.total} {t('تقييم')}</Text>
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                {summary.dist.map((d) => (
                  <View key={d.stars} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={s.starLabel}>{d.stars}</Text>
                    <View style={{ flex: 1 }}><Progress value={d.value} tone={colors.gold} height={5} /></View>
                    <Text style={s.pct}>{d.count}</Text>
                  </View>
                ))}
              </View>
            </View>
          </Card>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <Pill label={`${summary.happy}${t("% راضيين")}`} tone="success" />
          </View>

          <SectionTitle title={t('آخر التقييمات')} />
          <View style={{ gap: 10 }}>
            {rows.map((r) => (
              <Card key={r.id}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Avatar name={r.traineeName || t('متدرب')} size={38} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.name}>{r.traineeName || t('متدرب')}</Text>
                    <View style={{ flexDirection: 'row', gap: 2, marginTop: 3 }}>
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <Star key={i} size={11} color={colors.gold} fill={colors.gold} />
                      ))}
                    </View>
                  </View>
                  <Text style={s.date}>{new Date(r.createdAt).toLocaleDateString('ar-EG')}</Text>
                </View>
                {r.comment ? <Text style={s.text}>{r.comment}</Text> : null}
              </Card>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text },
  big: { fontFamily: fonts.display, fontSize: 34, color: colors.text },
  count: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint, marginTop: 4 },
  starLabel: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint, width: 8 },
  pct: { fontFamily: fonts.body, fontSize: 9.5, color: colors.textFaint, width: 22, textAlign: 'left' },
  name: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  date: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint },
  text: { fontFamily: fonts.body, fontSize: size.small, color: colors.textDim, textAlign: 'right', lineHeight: 20, marginTop: 10 },
});
