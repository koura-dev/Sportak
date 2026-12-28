import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, Search, SlidersHorizontal } from 'lucide-react-native';
import { Avatar, Card, Chip, Field, Pill, Screen } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { captains } from '../data/store';
import { useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';
import { t } from '../i18n';

type Trainee = {
  id: string;
  name: string;
  avatarUrl: string | null;
  goal: string | null;
  planName: string;
  status: 'pending' | 'active' | 'expired' | 'cancelled' | 'rejected';
  price: number;
  period: string;
  endDate: string | null;
  nextSession: string | null;
  latestMeasurement: { weight: number | null; body_fat: number | null; logged_at: string } | null;
};

const filters = [t('الكل'), t('نشط'), t('بينتهي قريب'), t('متوقف')];

const daysLeft = (endDate: string | null) => {
  if (!endDate) return null;
  return Math.ceil((new Date(endDate).getTime() - Date.now()) / 86400000);
};

const statusOf = (tr: Trainee): { label: string; tone: 'success' | 'warn' | 'neutral' | 'danger' } => {
  if (tr.status !== 'active') {
    if (tr.status === 'pending') return { label: t('طلب جديد'), tone: 'warn' };
    if (tr.status === 'rejected' || tr.status === 'cancelled') return { label: t('متوقف'), tone: 'danger' };
    return { label: t('منتهي'), tone: 'neutral' };
  }
  const left = daysLeft(tr.endDate);
  if (left !== null && left <= 7) return { label: `${t("بينتهي بعد")} ${Math.max(left, 0)} ${t("يوم")}`, tone: 'warn' };
  return { label: t('نشط'), tone: 'success' };
};

const when = (iso: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  const time = d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' });
  return sameDay ? `${t("النهاردة")} ${time}` : `${d.toLocaleDateString('ar-EG')} · ${time}`;
};

export const TraineesScreen: React.FC<any> = ({ navigation }) => {
  const [filter, setFilter] = useState(t('الكل'));
  const [search, setSearch] = useState('');
  const { data, loading, error, refresh } = useApiResource<{ trainees: Trainee[] }>(
    () => captains.trainees() as Promise<{ trainees: Trainee[] }>,
    { trainees: [] }
  );

  const all = data.trainees || [];

  const list = useMemo(() => {
    const q = search.trim();
    return all.filter((tr) => {
      const matchesFilter =
        filter === t('الكل')
          ? true
          : filter === t('نشط')
          ? tr.status === 'active'
          : filter === t('بينتهي قريب')
          ? tr.status === 'active' && (daysLeft(tr.endDate) ?? 99) <= 7
          : tr.status !== 'active';
      const matchesSearch = !q || tr.name.includes(q) || (tr.planName || '').includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [all, filter, search]);

  const activeCount = all.filter((tr) => tr.status === 'active').length;

  return (
    <Screen scroll>
      <View style={s.head}>
        <View>
          <Text style={s.title}>{t('متدربيني')}</Text>
          <Text style={s.sub}>
            {all.length ? `${all.length} ${t("متدرب ·")} ${activeCount} ${t("نشط")}` : t('لسه مفيش متدربين')}
          </Text>
        </View>
        <Pressable style={s.iconBtn} onPress={() => notAvailable(t('فلاتر إضافية'))}>
          <SlidersHorizontal size={18} color={colors.textDim} />
        </Pressable>
      </View>

      <Field
        placeholder={t('ابحث باسم المتدرب أو الباقة')}
        value={search}
        onChangeText={setSearch}
        icon={<Search size={18} color={colors.textFaint} />}
      />

      <View style={s.chips}>
        {filters.map((f) => (
          <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
        ))}
      </View>

      {loading && !all.length ? (
        <SectionLoading label={t('بنجيب متدربينك')} />
      ) : error && !all.length ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : all.length === 0 ? (
        <View style={{ marginTop: 16 }}>
          <EmptyState
            title={t('لسه مفيش متدربين')}
            hint={t('أول ما حد يطلب باقة منك ويوافق عليها، هتلاقيه هنا ببياناته وتقدمه')}
            action={{ label: t('شوف الطلبات'), onPress: () => navigation?.navigate?.('Requests') }}
          />
        </View>
      ) : list.length === 0 ? (
        <View style={{ marginTop: 16 }}>
          <EmptyState title={t('مفيش نتايج')} hint={t('جرّب اسم تاني أو غيّر الفلتر')} />
        </View>
      ) : (
        <View style={{ gap: 10, marginTop: 16 }}>
          {list.map((tr) => {
            const st = statusOf(tr);
            const left = daysLeft(tr.endDate);
            const next = when(tr.nextSession);
            const weight = tr.latestMeasurement?.weight;
            return (
              <Card key={tr.id} onPress={() => navigation?.navigate?.('TraineeProfile', { traineeId: tr.id })}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
                  <Avatar name={tr.name} size={44} online={tr.status === 'active'} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.name}>{tr.name}</Text>
                    <Text style={s.meta}>
                      {tr.goal || t('مفيش هدف محدد')} · {tr.planName}
                    </Text>
                  </View>
                  <Pill label={st.label} tone={st.tone} />
                </View>

                {tr.status === 'active' && left !== null ? (
                  <View style={s.footRow}>
                    <Text style={s.footText}>{t('فاضل')}{Math.max(left, 0)} {t('يوم في الاشتراك')}</Text>
                    {weight ? <Text style={s.footText}>{t('آخر وزن')}{weight} {t('كجم')}</Text> : null}
                  </View>
                ) : null}

                <View style={s.footRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View style={[s.dot, { backgroundColor: next ? colors.accent : colors.textFaint }]} />
                    <Text style={s.footText}>{next ? `${t("حصة:")} ${next}` : t('مفيش حصة جاية')}</Text>
                  </View>
                  <ChevronLeft size={15} color={colors.textFaint} />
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
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 14 },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text, textAlign: 'right' },
  sub: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 3 },
  iconBtn: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' },
  name: { fontFamily: fonts.medium, fontSize: size.body, color: colors.text, textAlign: 'right' },
  meta: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 2 },
  footRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  footText: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent },
});
