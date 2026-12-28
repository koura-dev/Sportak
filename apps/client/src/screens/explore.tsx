import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Search, SlidersHorizontal } from 'lucide-react-native';
import { Avatar, Card, Chip, Field, Pill, Screen, Stars } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { captains } from '../data/store';
import { useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';
import { t } from '../i18n';

type Card_ = {
  id: string;
  name: string;
  title: string;
  category: string | null;
  tags: string[];
  rating: number | null;
  reviewsCount: number | null;
  traineesCount: number | null;
  experienceYears: number | null;
  city: string | null;
  verified: boolean;
  priceFrom: number | null;
};

const sorts = [
  { id: 'rating', label: t('الأعلى تقييم') },
  { id: 'price', label: t('الأرخص') },
  { id: 'verified', label: t('موثّق') },
];

export const ExploreScreen: React.FC<any> = ({ navigation }) => {
  const [search, setSearch] = useState('');
  const [sport, setSport] = useState(t('الكل'));
  const [sort, setSort] = useState('rating');
  const { data, loading, error, refresh } = useApiResource<{ captains: Card_[]; total: number }>(
    () => captains.list({ limit: 50 }) as Promise<{ captains: Card_[]; total: number }>,
    { captains: [], total: 0 }
  );

  const all = data.captains || [];

  const sports = useMemo(() => {
    const seen = new Set<string>();
    all.forEach((c) => {
      if (c.category) seen.add(c.category);
    });
    return [t('الكل'), ...Array.from(seen)];
  }, [all]);

  const list = useMemo(() => {
    const q = search.trim();
    let rows = all.filter((c) => {
      const matchesSport = sport === t('الكل') || c.category === sport;
      const matchesSearch = !q || c.name.includes(q) || (c.title || '').includes(q) || c.tags.some((tg) => tg.includes(q));
      const matchesVerified = sort !== 'verified' || c.verified;
      return matchesSport && matchesSearch && matchesVerified;
    });
    rows = [...rows].sort((a, b) => {
      if (sort === 'price') return (a.priceFrom ?? 1e9) - (b.priceFrom ?? 1e9);
      return (b.rating ?? 0) - (a.rating ?? 0) || (b.reviewsCount ?? 0) - (a.reviewsCount ?? 0);
    });
    return rows;
  }, [all, search, sport, sort]);

  return (
    <Screen scroll>
      <View style={s.head}>
        <View>
          <Text style={s.title}>{t('استكشف الكباتن')}</Text>
          <Text style={s.sub}>
            {loading ? t('بنجيب الكباتن…') : all.length ? `${list.length} ${t("كابتن من")} ${all.length}` : t('لسه مفيش كباتن مسجلين')}
          </Text>
        </View>
        <Pressable style={s.iconBtn} onPress={() => notAvailable(t('فلاتر متقدمة'))}>
          <SlidersHorizontal size={18} color={colors.ink2} />
        </Pressable>
      </View>

      <Field placeholder={t('ابحث باسم الكابتن')} value={search} onChangeText={setSearch} icon={<Search size={18} color={colors.faint} />} style={{}} />

      {sports.length > 1 ? (
        <View style={s.chips}>
          {sports.map((sp) => (
            <Chip key={sp} label={sp} active={sport === sp} onPress={() => setSport(sp)} />
          ))}
        </View>
      ) : null}

      {all.length > 0 ? (
        <View style={s.filters}>
          {sorts.map((f) => (
            <Pressable key={f.id} onPress={() => setSort(f.id)} style={[s.filter, sort === f.id && s.filterActive]}>
              <Text style={[s.filterText, sort === f.id && { color: colors.primary }]}>{f.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {loading && !all.length ? (
        <SectionLoading label={t('بنجيب الكباتن')} />
      ) : error && !all.length ? (
        <View style={{ marginTop: 16 }}>
          <ErrorState message={error} onRetry={refresh} />
        </View>
      ) : all.length === 0 ? (
        <View style={{ marginTop: 16 }}>
          <EmptyState title={t('لسه مفيش كباتن')} hint={t('أول ما كابتن يسجل وينشر باقاته هتلاقيه هنا')} action={{ label: t('تحديث'), onPress: refresh }} />
        </View>
      ) : list.length === 0 ? (
        <View style={{ marginTop: 16 }}>
          <EmptyState title={t('مفيش نتايج')} hint={t('جرّب اسم تاني أو شيل الفلتر')} />
        </View>
      ) : (
        <View style={{ gap: 12, marginTop: 16 }}>
          {list.map((c) => (
            <Card key={c.id} onPress={() => navigation?.navigate?.('CaptainProfile', { coachId: c.id })}>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Avatar name={c.name} size={58} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Text style={s.name}>{c.name}</Text>
                    {c.verified ? <View style={s.verified}><Text style={s.tick}>✓</Text></View> : null}
                  </View>
                  <Text style={s.title2}>{c.title || t('كابتن')}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 5 }}>
                    <Stars value={c.rating ?? 0} count={c.reviewsCount ?? 0} />
                    <Text style={s.dot}>·</Text>
                    <Text style={s.meta}>{c.traineesCount ?? 0} {t('متدرب')}</Text>
                    {c.city ? (
                      <>
                        <Text style={s.dot}>·</Text>
                        <Text style={s.meta}>{c.city}</Text>
                      </>
                    ) : null}
                  </View>
                </View>
              </View>
              <View style={s.foot}>
                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1 }}>
                  {c.tags.slice(0, 3).map((tg) => (
                    <View key={tg} style={s.tag}><Text style={s.tagText}>{tg}</Text></View>
                  ))}
                  {c.tags.length === 0 && c.category ? (
                    <View style={s.tag}><Text style={s.tagText}>{c.category}</Text></View>
                  ) : null}
                </View>
                <View style={{ alignItems: 'flex-start' }}>
                  {c.priceFrom ? (
                    <>
                      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
                        <Text style={s.price}>{c.priceFrom.toLocaleString('en-US')}</Text>
                        <Text style={s.priceCur}>{t('ج.م')}</Text>
                      </View>
                      <Text style={s.per}>{t('يبدأ من')}</Text>
                    </>
                  ) : (
                    <Pill label={t('السعر مش متحدد')} tone="neutral" />
                  )}
                </View>
              </View>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
};

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  title: { fontFamily: fonts.display, fontSize: 24, color: colors.ink, textAlign: 'right' },
  sub: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.muted, textAlign: 'right', marginTop: 3 },
  iconBtn: { width: 44, height: 44, borderRadius: 16, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  chips: { flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' },
  filters: { flexDirection: 'row', gap: 8, marginTop: 12 },
  filter: { paddingHorizontal: 12, height: 32, borderRadius: radius.pill, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  filterActive: { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft },
  filterText: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.muted },
  name: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.ink },
  title2: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 2 },
  verified: { width: 15, height: 15, borderRadius: 8, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  tick: { fontFamily: fonts.bold, fontSize: 9, color: '#fff' },
  dot: { color: colors.faint, fontSize: 12 },
  meta: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted },
  foot: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.lineSoft, gap: 8 },
  tag: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.bgTint },
  tagText: { fontFamily: fonts.medium, fontSize: 9.5, color: colors.ink2 },
  price: { fontFamily: fonts.display, fontSize: 17, color: colors.primary },
  priceCur: { fontFamily: fonts.body, fontSize: 10, color: colors.primary },
  per: { fontFamily: fonts.body, fontSize: 9, color: colors.faint, textAlign: 'left' },
});
