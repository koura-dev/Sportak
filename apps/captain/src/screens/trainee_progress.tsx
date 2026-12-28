import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Plus, TrendingDown, TrendingUp } from 'lucide-react-native';
import { Bars, Btn, Card, Field, Pill, Screen, SectionTitle } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { captains, progress as progressApi } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

type Measurement = {
  id: string;
  weight: number | null;
  bodyFat: number | null;
  chest: number | null;
  waist: number | null;
  arms: number | null;
  thighs: number | null;
  loggedAt: string;
};

export const TraineeProgressScreen: React.FC<any> = ({ navigation, route }) => {
  const traineeId: string = route?.params?.traineeId ?? '';

  const list = useApiResource<{ measurements: Measurement[] }>(
    () => (traineeId ? (progressApi.list(traineeId) as Promise<{ measurements: Measurement[] }>) : Promise.resolve({ measurements: [] })),
    { measurements: [] },
    [traineeId]
  );
  const trainees = useApiResource<{ trainees: { id: string; name: string }[] }>(() => captains.trainees() as any, { trainees: [] });
  const log = useApiAction(progressApi.log);

  const [formOpen, setFormOpen] = useState(false);
  const [weight, setWeight] = useState('');
  const [bodyFat, setBodyFat] = useState('');
  const [waist, setWaist] = useState('');
  const [chest, setChest] = useState('');
  const [arms, setArms] = useState('');
  const [thighs, setThighs] = useState('');

  const num = (text: string) => {
    const value = Number(text.replace(',', '.').trim());
    return text.trim() === '' || !Number.isFinite(value) ? null : value;
  };

  const save = async () => {
    if (!traineeId) return;
    const payload = {
      traineeId,
      weight: num(weight),
      bodyFat: num(bodyFat),
      waist: num(waist),
      chest: num(chest),
      arms: num(arms),
      thighs: num(thighs),
    };
    if ([payload.weight, payload.bodyFat, payload.waist, payload.chest, payload.arms, payload.thighs].every((v) => v === null)) {
      Alert.alert(t('مفيش قياس'), t('سجل قياس واحد على الأقل'));
      return;
    }
    const res = await log.run(payload as any);
    if (res) {
      setWeight(''); setBodyFat(''); setWaist(''); setChest(''); setArms(''); setThighs('');
      setFormOpen(false);
      list.refresh();
      Alert.alert(t('تم'), t('القياس اتسجل باسمك وبان للمتدرب'));
    } else {
      Alert.alert(t('مش عارفين نسجل القياس'), log.error || t('حاول تاني'));
    }
  };

  const rows = list.data.measurements || [];
  const name = (trainees.data.trainees || []).find((t) => t.id === traineeId)?.name || t('المتدرب');

  const weights = useMemo(
    () => rows.map((m) => m.weight).filter((w): w is number => typeof w === 'number').slice(0, 20).reverse(),
    [rows]
  );
  const first = weights[0];
  const last = weights[weights.length - 1];
  const delta = weights.length >= 2 ? Math.round((last - first) * 10) / 10 : null;

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>{t('قياسات')}{name}</Text>
        <Pressable style={s.back} onPress={() => setFormOpen((v) => !v)}>
          <Plus size={18} color={colors.accent} />
        </Pressable>
      </View>

      {formOpen ? (
        <Card>
          <Text style={s.cardLabel}>{t('سجل قياس للمتدرب')}</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <View style={{ flex: 1 }}><Field placeholder={t('الوزن')} keyboardType="numeric" value={weight} onChangeText={setWeight} /></View>
            <View style={{ flex: 1 }}><Field placeholder={t('دهون %')} keyboardType="numeric" value={bodyFat} onChangeText={setBodyFat} /></View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            <View style={{ flex: 1 }}><Field placeholder={t('الصدر')} keyboardType="numeric" value={chest} onChangeText={setChest} /></View>
            <View style={{ flex: 1 }}><Field placeholder={t('الوسط')} keyboardType="numeric" value={waist} onChangeText={setWaist} /></View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            <View style={{ flex: 1 }}><Field placeholder={t('الذراع')} keyboardType="numeric" value={arms} onChangeText={setArms} /></View>
            <View style={{ flex: 1 }}><Field placeholder={t('الفخذ')} keyboardType="numeric" value={thighs} onChangeText={setThighs} /></View>
          </View>
          <View style={{ marginTop: 12 }}>
            <Btn label={log.busy ? t('بنسجل…') : t('احفظ القياس')} small full onPress={log.busy ? undefined : save} />
          </View>
        </Card>
      ) : null}

      {list.loading && !rows.length ? (
        <SectionLoading label={t('بنجيب القياسات')} />
      ) : list.error && !rows.length ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : rows.length === 0 ? (
        <View style={{ marginTop: 16 }}>
          <EmptyState title={t('مفيش قياسات')} hint={t('المتدرب هو اللي بيسجل وزنه وقياساته من تطبيقه، وأول ما يسجل هتلاقيها هنا')} />
        </View>
      ) : (
        <>
          {weights.length >= 2 ? (
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View>
                  <Text style={s.cardLabel}>{t('الوزن')}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
                    <Text style={s.big}>{last}</Text>
                    <Text style={s.unit}>{t('كجم')}</Text>
                    {delta !== null ? (
                      <Pill label={`${delta > 0 ? '+' : ''}${delta}`} tone={delta <= 0 ? 'success' : 'warn'} icon={delta <= 0 ? <TrendingDown size={11} color={colors.success} /> : <TrendingUp size={11} color={colors.warn} />} />
                    ) : null}
                  </View>
                </View>
                <Text style={s.cardLabel}>{rows.length} {t('قياس')}</Text>
              </View>
              <View style={{ marginTop: 12 }}>
                <Bars data={weights} tone={colors.success} height={60} />
              </View>
            </Card>
          ) : null}

          <SectionTitle title={t('كل القياسات')} />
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
                <View style={s.grid}>
                  {[
                    { label: t('دهون'), value: m.bodyFat, suffix: '%' },
                    { label: t('صدر'), value: m.chest, suffix: t('سم') },
                    { label: t('وسط'), value: m.waist, suffix: t('سم') },
                    { label: t('ذراع'), value: m.arms, suffix: t('سم') },
                    { label: t('فخذ'), value: m.thighs, suffix: t('سم') },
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
  title: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text },
  cardLabel: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right' },
  big: { fontFamily: fonts.display, fontSize: 28, color: colors.text },
  unit: { fontFamily: fonts.body, fontSize: 11, color: colors.textDim },
  date: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim },
  weight: { fontFamily: fonts.display, fontSize: 18, color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  cell: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.sm, backgroundColor: colors.surfaceUp },
  cellLabel: { fontFamily: fonts.body, fontSize: 9.5, color: colors.textFaint },
  cellValue: { fontFamily: fonts.medium, fontSize: 11, color: colors.text, marginTop: 2 },
});
