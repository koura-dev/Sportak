import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Layers, Search } from 'lucide-react-native';
import { Btn, Card, Chip, Field, Pill, Screen } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { captains, programs as programsApi } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

type Program = {
  id: string;
  name: string;
  isTemplate: boolean;
  days: { id: string; dayKey: string; name: string; workoutTitle: string; exercises: { id: string; exerciseId: string; name: string; sets: string; reps: number; restSeconds: number }[] }[];
};

export const TemplatesScreen: React.FC<any> = ({ navigation }) => {
  const list = useApiResource<{ programs: Program[] }>(() => programsApi.list({ templates: true }) as Promise<{ programs: Program[] }>, {
    programs: [],
  });
  const trainees = useApiResource<{ trainees: { id: string; name: string }[] }>(() => captains.trainees() as any, { trainees: [] });
  const create = useApiAction(programsApi.create);
  const addExercise = useApiAction(programsApi.addExercise);

  const [search, setSearch] = useState('');
  const [traineeId, setTraineeId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const templates = (list.data.programs || []).filter((p) => p.isTemplate);
  const rows = search.trim() ? templates.filter((p) => p.name.includes(search.trim())) : templates;
  const traineeList = trainees.data.trainees || [];

  const copyToTrainee = async (template: Program) => {
    if (!traineeId) {
      Alert.alert(t('اختار متدرب الأول'), t('اختار المتدرب من فوق عشان تنزل له القالب'));
      return;
    }
    setBusyId(template.id);
    const created = await create.run({
      name: template.name,
      traineeId,
      isTemplate: false,
      days: template.days.map((d) => ({ dayKey: d.dayKey, name: d.name, workoutTitle: d.workoutTitle })),
    } as any);

    if (!created) {
      setBusyId(null);
      Alert.alert(t('مش عارفين ننزل القالب'), create.error || t('حاول تاني'));
      return;
    }

    let failed = 0;
    const serverDays = created.program.days || [];
    for (const day of template.days) {
      const target = serverDays.find((d) => d.dayKey === day.dayKey) || serverDays[template.days.indexOf(day)];
      if (!target) continue;
      for (const ex of day.exercises) {
        const ok = await addExercise.run(target.id, {
          exerciseId: ex.exerciseId,
          sets: ex.sets,
          reps: ex.reps,
          restSeconds: ex.restSeconds,
        });
        if (!ok) failed += 1;
      }
    }
    setBusyId(null);

    if (failed) {
      Alert.alert(t('البرنامج اتنزل'), `${t("بس")} ${failed} ${t("تمرين مش اتنقلوا. افتح البرنامج وزودهم.")}`);
    } else {
      Alert.alert(t('تم'), t('القالب اتنزل للمتدرب وكل تمارينه اتنقلت'), [
        { text: t('تمام'), onPress: () => navigation?.navigate?.('ProgramBuilder', { programId: created.program.id }) },
      ]);
    }
  };

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>{t('مكتبة القوالب')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <Field placeholder={t('ابحث في القوالب')} value={search} onChangeText={setSearch} icon={<Search size={18} color={colors.textFaint} />} />

      {traineeList.length > 0 ? (
        <View style={{ gap: 8 }}>
          <Text style={s.pickLabel}>{t('تنزل القالب لمين؟')}</Text>
          <View style={s.chips}>
            {traineeList.map((tr) => (
              <Chip key={tr.id} label={tr.name} active={traineeId === tr.id} onPress={() => setTraineeId(traineeId === tr.id ? null : tr.id)} />
            ))}
          </View>
        </View>
      ) : (
        <Text style={s.pickLabel}>{t('لسه مفيش متدربين، فمش هتقدر تنزل قالب لحد دلوقتي.')}</Text>
      )}

      {list.loading && !templates.length ? (
        <SectionLoading label={t('بنجيب القوالب')} />
      ) : list.error && !templates.length ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : templates.length === 0 ? (
        <View style={{ marginTop: 8 }}>
          <EmptyState
            title={t('مفيش قوالب لسه')}
            hint={t('أي برنامج بتعمله وتخليه قالب هيظهر هنا وتقدر تنزله لأي متدرب')}
            action={{ label: t('اعمل قالب'), onPress: () => navigation?.navigate?.('ProgramBuilder') }}
          />
        </View>
      ) : rows.length === 0 ? (
        <EmptyState title={t('مفيش نتايج')} hint={t('جرّب اسم تاني')} />
      ) : (
        <View style={{ gap: 12, marginTop: 4 }}>
          {rows.map((tp) => (
            <Card key={tp.id}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
                <View style={s.icon}><Layers size={18} color={colors.info} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={s.tplTitle}>{tp.name}</Text>
                  <Text style={s.tplMeta}>
                    {tp.days.length} {t('أيام')}· {tp.days.reduce((n, d) => n + d.exercises.length, 0)} {t('تمرين')}
                  </Text>
                </View>
                <Pill label={t('قالب')} tone="info" />
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                <Btn
                  label={busyId === tp.id ? t('بننزل…') : t('استخدم القالب')}
                  small
                  style={{ flex: 1 }}
                  onPress={busyId ? undefined : () => copyToTrainee(tp)}
                />
                <Btn label={t('معاينة')} small variant="ghost" style={{ width: 96 }} onPress={() => navigation?.navigate?.('ProgramBuilder', { programId: tp.id })} />
              </View>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text },
  icon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.infoSoft, alignItems: 'center', justifyContent: 'center' },
  tplTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  tplMeta: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textFaint, textAlign: 'right', marginTop: 3 },
  pickLabel: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
