import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Plus, TrendingDown, TrendingUp } from 'lucide-react-native';
import { Bars, Btn, Card, Pill, Screen, Section } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { progress as progressApi } from '../data/store';
import { useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { t } from '../i18n';

type Measurement = {
  id: string;
  weight: number | null;
  bodyFat: number | null;
  chest: number | null;
  waist: number | null;
  arms: number | null;
  thighs: number | null;
  notes: string;
  loggedAt: string;
};

export const ProgressScreen: React.FC<any> = ({ navigation }) => {
  const list = useApiResource<{ measurements: Measurement[] }>(() => progressApi.list() as Promise<{ measurements: Measurement[] }>, {
    measurements: [],
  });

  const rows = list.data.measurements || [];

  const weights = useMemo(
    () => rows.map((m) => m.weight).filter((w): w is number => typeof w === 'number').slice(0, 20).reverse(),
    [rows]
  );
  const first = weights[0];
  const last = weights[weights.length - 1];
  const delta = weights.length >= 2 ? Math.round((last - first) * 10) / 10 : null;
  const latest = rows[0] || null;

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.ink2} />
        </Pressable>
        <Text style={s.title}>{t('متابعتي')}</Text>
        <Pressable style={s.back} onPress={() => navigation?.navigate?.('LogMeasurement')}>
          <Plus size={18} color={colors.primary} />
        </Pressable>
      </View>

      {list.loading && !rows.length ? (
        <SectionLoading label={t('بنجيب قياساتك')} />
      ) : list.error && !rows.length ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : rows.length === 0 ? (
        <View style={{ marginTop: 16 }}>
          <EmptyState
            title={t('لسه مسجلتش قياس')}
            hint={t('سجل وزنك وقياساتك عشان تتابع الفرق، وكابتنك بيشوفها')}
            action={{ label: t('سجّل قياس'), onPress: () => navigation?.navigate?.('LogMeasurement') }}
          />
        </View>
      ) : (
        <>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View>
                <Text style={s.label}>{t('الوزن الحالي')}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
                  <Text style={s.big}>{last ?? '—'}</Text>
                  <Text style={s.unit}>{t('كجم')}</Text>
                </View>
                {delta !== null ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 }}>
                    {delta <= 0 ? <TrendingDown size={13} color={colors.mint} /> : <TrendingUp size={13} color={colors.amber} />}
                    <Text style={[s.delta, { color: delta <= 0 ? colors.mint : '#B77800' }]}>
                      {delta > 0 ? '+' : ''}
                      {delta} {t('كجم من أول قياس')}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Pill label={`${rows.length} ${t("قياس")}`} tone="neutral" />
            </View>
            {weights.length >= 2 ? (
              <View style={{ marginTop: 14 }}>
                <Bars data={weights} tone={colors.mint} height={58} />
              </View>
            ) : null}
          </Card>

          {latest ? (
            <View style={s.grid}>
              {[
                { label: t('دهون الجسم'), value: latest.bodyFat, suffix: '%' },
                { label: t('الصدر'), value: latest.chest, suffix: t('سم') },
                { label: t('الوسط'), value: latest.waist, suffix: t('سم') },
                { label: t('الذراع'), value: latest.arms, suffix: t('سم') },
                { label: t('الفخذ'), value: latest.thighs, suffix: t('سم') },
              ]
                .filter((x) => x.value !== null && x.value !== undefined)
                .map((x) => (
                  <View key={x.label} style={s.cell}>
                    <Text style={s.cellLabel}>{x.label}</Text>
                    <Text style={s.cellValue}>
                      {x.value} {x.suffix}
                    </Text>
                  </View>
                ))}
            </View>
          ) : null}

          <Section title={t('كل القياسات')} />
          <View style={{ gap: 10 }}>
            {rows.map((m) => (
              <Card key={m.id}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={s.date}>{new Date(m.loggedAt).toLocaleDateString('ar-EG')}</Text>
                  {m.weight ? (
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
                      <Text style={s.weight}>{m.weight}</Text>
                      <Text style={s.unit}>{t('كجم')}</Text>
                    </View>
                  ) : (
                    <Text style={s.date}>{t('مفيش وزن')}</Text>
                  )}
                </View>
                {m.notes ? <Text style={s.note}>{m.notes}</Text> : null}
              </Card>
            ))}
          </View>

          <View style={{ marginTop: 16 }}>
            <Btn label={t('سجّل قياس جديد')} full onPress={() => navigation?.navigate?.('LogMeasurement')} />
          </View>
        </>
      )}
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  label: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.muted, textAlign: 'right' },
  big: { fontFamily: fonts.display, fontSize: 30, color: colors.ink },
  unit: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  delta: { fontFamily: fonts.body, fontSize: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  cell: { width: '48%', padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  cellLabel: { fontFamily: fonts.body, fontSize: 10, color: colors.faint, textAlign: 'right' },
  cellValue: { fontFamily: fonts.kufi, fontSize: size.small, color: colors.ink, textAlign: 'right', marginTop: 4 },
  date: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.muted },
  weight: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  note: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 8, lineHeight: 19 },
});
