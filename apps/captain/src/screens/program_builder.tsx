import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Dumbbell, Plus, Trash2 } from 'lucide-react-native';
import { Avatar, Btn, Card, Chip, Field, Pill, Screen, SectionTitle } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { captains, programs as programsApi } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

const WEEK = [
  { key: 'sat', label: t('السبت') },
  { key: 'sun', label: t('الأحد') },
  { key: 'mon', label: t('الاثنين') },
  { key: 'tue', label: t('الثلاثاء') },
  { key: 'wed', label: t('الأربعاء') },
  { key: 'thu', label: t('الخميس') },
  { key: 'fri', label: t('الجمعة') },
];

type LibraryExercise = { id: string; name: string; muscleGroup: string | null };

type Draft = {
  dayKey: string;
  label: string;
  exercises: { exerciseId: string; name: string; sets: string; reps: number; restSeconds: number }[];
};

type Program = {
  id: string;
  traineeId: string | null;
  name: string;
  description: string;
  isTemplate: boolean;
  active: boolean;
  days: {
    id: string;
    dayKey: string;
    name: string;
    workoutTitle: string;
    exercises: { id: string; exerciseId: string; name: string; sets: string; reps: number; restSeconds: number }[];
  }[];
};

export const ProgramBuilderScreen: React.FC<any> = ({ navigation, route }) => {
  const programId: string | undefined = route?.params?.programId;

  const trainees = useApiResource<{ trainees: { id: string; name: string; goal: string | null; planName: string }[] }>(
    () => captains.trainees() as any,
    { trainees: [] }
  );
  const library = useApiResource<{ exercises: LibraryExercise[] }>(() => programsApi.library({}), { exercises: [] });
  const existing = useApiResource<{ program: Program } | null>(
    () => (programId ? (programsApi.get(programId) as unknown as Promise<{ program: Program }>) : Promise.resolve(null)),
    null,
    [programId]
  );

  const [name, setName] = useState('');
  const [traineeId, setTraineeId] = useState<string | null>(null);
  const [isTemplate, setIsTemplate] = useState(false);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [activeDay, setActiveDay] = useState<string>('sat');
  const [exerciseQuery, setExerciseQuery] = useState('');
  const [saved, setSaved] = useState<string | null>(null);

  const create = useApiAction(programsApi.create);
  const addDay = useApiAction(programsApi.addDay);
  const addExercise = useApiAction(programsApi.addExercise);
  const removeExercise = useApiAction(programsApi.removeExercise);
  const removeProgram = useApiAction(programsApi.remove);

  const editing = Boolean(programId) && Boolean(existing.data?.program);
  const program = existing.data?.program;

  const traineeOptions = trainees.data.trainees || [];
  const activeTrainee = useMemo(() => traineeOptions.find((tr) => tr.id === traineeId) || null, [traineeOptions, traineeId]);

  const libraryFiltered = useMemo(() => {
    const q = exerciseQuery.trim();
    const rows = library.data.exercises || [];
    return (q ? rows.filter((e) => e.name.includes(q) || (e.muscleGroup || '').includes(q)) : rows).slice(0, 40);
  }, [library.data.exercises, exerciseQuery]);

  const currentDraft = drafts.find((d) => d.dayKey === activeDay);

  const toggleDay = (key: string) => {
    setDrafts((prev) => {
      if (prev.some((d) => d.dayKey === key)) return prev.filter((d) => d.dayKey !== key);
      const label = WEEK.find((w) => w.key === key)?.label || key;
      return [...prev, { dayKey: key, label, exercises: [] }];
    });
    setActiveDay(key);
  };

  const addToDay = (ex: LibraryExercise) => {
    if (!currentDraft) {
      Alert.alert(t('اختار يوم الأول'), t('حدد يوم من أيام الأسبوع قبل ما تضيف تمرين'));
      return;
    }
    setDrafts((prev) =>
      prev.map((d) =>
        d.dayKey !== activeDay
          ? d
          : { ...d, exercises: [...d.exercises, { exerciseId: ex.id, name: ex.name, sets: '3', reps: 12, restSeconds: 60 }] }
      )
    );
  };

  const removeFromDay = (exerciseId: string, index: number) => {
    setDrafts((prev) => prev.map((d) => (d.dayKey !== activeDay ? d : { ...d, exercises: d.exercises.filter((_, i) => i !== index) })));
  };

  const save = async () => {
    const title = name.trim();
    if (!title) {
      Alert.alert(t('اسم البرنامج ناقص'), t('اكتب اسم للبرنامج الأول'));
      return;
    }
    if (drafts.length === 0) {
      Alert.alert(t('مفيش أيام'), t('اختار يوم واحد على الأقل'));
      return;
    }
    const created = await create.run({
      name: title,
      traineeId: traineeId ?? undefined,
      isTemplate,
      days: drafts.map((d) => ({ dayKey: d.dayKey, name: d.label, workoutTitle: d.label })),
    } as any);
    if (!created) {
      Alert.alert(t('مش عارفين نحفظ البرنامج'), create.error || t('حاول تاني'));
      return;
    }
    // Push the exercises into the days the server just created.
    const serverDays = created.program.days || [];
    let failed = 0;
    for (const draft of drafts) {
      const day = serverDays.find((d) => d.dayKey === draft.dayKey);
      if (!day) continue;
      for (const ex of draft.exercises) {
        const ok = await addExercise.run(day.id, { exerciseId: ex.exerciseId, sets: ex.sets, reps: ex.reps, restSeconds: ex.restSeconds });
        if (!ok) failed += 1;
      }
    }
    setSaved(created.program.id);
    if (failed) {
      Alert.alert(t('البرنامج اتحفظ'), `${t("بس")} ${failed} ${t("تمرين مش اتحفظوا. افتح البرنامج وضيفهم تاني.")}`);
    } else {
      Alert.alert(t('تم'), t('البرنامج اتحفظ وكل تمارينه اتسجلت'));
    }
    navigation?.replace?.('ProgramBuilder', { programId: created.program.id });
  };

  const removeCurrentExercise = async (id: string) => {
    const ok = await removeExercise.run(id);
    if (ok) existing.refresh();
    else Alert.alert(t('مش عارفين نحذف التمرين'), removeExercise.error || t('حاول تاني'));
  };

  const addExerciseToExisting = async (ex: LibraryExercise) => {
    const day = program?.days?.[0];
    if (!day) {
      Alert.alert(t('البرنامج مفيش فيه أيام'), t('ضيف يوم الأول من الشاشة دي'));
      return;
    }
    const ok = await addExercise.run(day.id, { exerciseId: ex.id, sets: '3', reps: 12, restSeconds: 60 });
    if (ok) existing.refresh();
    else Alert.alert(t('مش عارفين نضيف التمرين'), addExercise.error || t('حاول تاني'));
  };

  const addFirstDay = async () => {
    if (!program) return;
    const used = new Set(program.days.map((d) => d.dayKey));
    const next = WEEK.find((w) => !used.has(w.key));
    if (!next) {
      Alert.alert('كل أيام الأسبوع موجودة');
      return;
    }
    const ok = await addDay.run(program.id, { dayKey: next.key, name: next.label, workoutTitle: next.label });
    if (ok) existing.refresh();
    else Alert.alert(t('مش عارفين نضيف يوم'), addDay.error || t('حاول تاني'));
  };

  const deleteProgram = () => {
    if (!program) return;
    Alert.alert(t('تحذف البرنامج؟'), t('ده هيمسح كل أيامه وتمارينه'), [
      { text: t('إلغاء'), style: 'cancel' },
      {
        text: t('احذف'),
        style: 'destructive',
        onPress: async () => {
          const ok = await removeProgram.run(program.id);
          if (ok) navigation?.goBack?.();
          else Alert.alert(t('مش عارفين نحذف'), removeProgram.error || t('حاول تاني'));
        },
      },
    ]);
  };

  /* ------------------------------------------------------------- editing */

  if (programId && existing.loading && !program) {
    return <Screen><SectionLoading label={t('بنجيب البرنامج')} /></Screen>;
  }
  if (programId && existing.error && !program) {
    return <Screen><ErrorState message={existing.error} onRetry={existing.refresh} /></Screen>;
  }

  if (editing && program) {
    return (
      <Screen scroll bottomPad={130}>
        <View style={s.top}>
          <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
            <ArrowRight size={20} color={colors.textDim} />
          </Pressable>
          <Text style={s.title}>{program.name}</Text>
          <Pressable style={s.back} onPress={deleteProgram}>
            <Trash2 size={17} color={colors.danger} />
          </Pressable>
        </View>

        <Card>
          <Text style={s.progName}>{program.name}</Text>
          <Text style={s.progMeta}>
            {program.isTemplate ? t('قالب') : t('برنامج متدرب')} · {program.days.length} {t('أيام')}·{' '}
            {program.days.reduce((n, d) => n + d.exercises.length, 0)} {t('تمرين')}
          </Text>
        </Card>

        {program.days.length === 0 ? (
          <EmptyState title={t('مفيش أيام في البرنامج')} hint={t('ضيف يوم عشان تبدأ تحط تمارين')} action={{ label: t('ضيف يوم'), onPress: addFirstDay }} />
        ) : (
          program.days.map((day) => (
            <View key={day.id}>
              <SectionTitle title={day.name} action={`${day.exercises.length} ${t("تمرين")}`} />
              {day.exercises.length === 0 ? (
                <EmptyState title={t('اليوم فاضي')} hint={t('اختار تمرين من المكتبة تحت')} />
              ) : (
                <Card padded={false} style={{ overflow: 'hidden' }}>
                  {day.exercises.map((ex, i) => (
                    <View key={ex.id} style={[s.exRow, i < day.exercises.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]}>
                      <Dumbbell size={16} color={colors.textFaint} />
                      <View style={{ flex: 1 }}>
                        <Text style={s.exName}>{ex.name}</Text>
                        <Text style={s.exMeta}>
                          {ex.sets} {t('مجموعات')}× {ex.reps} {t('تكرار')}· {t('راحة')}{ex.restSeconds} {t('ثانية')}
                        </Text>
                      </View>
                      <Pressable hitSlop={8} onPress={() => removeCurrentExercise(ex.id)}>
                        <Trash2 size={15} color={colors.textFaint} />
                      </Pressable>
                    </View>
                  ))}
                </Card>
              )}
            </View>
          ))
        )}

        <SectionTitle title={t('مكتبة التمارين')} action={t('ضيف لأول يوم')} onPress={addFirstDay} />
        <Field placeholder={t('دوّر على تمرين')} value={exerciseQuery} onChangeText={setExerciseQuery} />
        <Card padded={false} style={{ overflow: 'hidden' }}>
          {libraryFiltered.length === 0 ? (
            <View style={{ padding: space.x3 }}>
              <Text style={s.exMeta}>{t('مفيش تمارين مطابقة')}</Text>
            </View>
          ) : (
            libraryFiltered.map((ex, i) => (
              <Pressable
                key={ex.id}
                onPress={() => addExerciseToExisting(ex)}
                style={[s.exRow, i < libraryFiltered.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]}
              >
                <Plus size={16} color={colors.accent} />
                <View style={{ flex: 1 }}>
                  <Text style={s.exName}>{ex.name}</Text>
                  <Text style={s.exMeta}>{ex.muscleGroup || t('عام')}</Text>
                </View>
              </Pressable>
            ))
          )}
        </Card>
      </Screen>
    );
  }

  /* ------------------------------------------------------------ creating */

  return (
    <Screen scroll bottomPad={140}>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>{t('برنامج جديد')}</Text>
        <View style={{ width: 38 }} />
      </View>

      <Field label={t('اسم البرنامج')} placeholder={t('مثال: تضخيم 4 أيام')} value={name} onChangeText={setName} />

      <SectionTitle title={t('لمين البرنامج؟')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
        <Chip label={t('قالب عام')} active={isTemplate} onPress={() => { setIsTemplate(true); setTraineeId(null); }} />
        {traineeOptions.map((tr) => (
          <Chip
            key={tr.id}
            label={tr.name}
            active={traineeId === tr.id}
            onPress={() => { setTraineeId(tr.id); setIsTemplate(false); }}
          />
        ))}
      </ScrollView>
      {traineeOptions.length === 0 ? (
        <Text style={s.hint}>{t('لسه مفيش متدربين. تقدر تعمل قالب عام وتنزله لأي متدرب بعدين.')}</Text>
      ) : activeTrainee ? (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Avatar name={activeTrainee.name} size={42} />
            <View style={{ flex: 1 }}>
              <Text style={s.exName}>{activeTrainee.name}</Text>
              <Text style={s.exMeta}>{activeTrainee.goal || t('مفيش هدف')} · {activeTrainee.planName}</Text>
            </View>
            <Pill label={t('مختار')} tone="accent" />
          </View>
        </Card>
      ) : null}

      <SectionTitle title={t('أيام التمرين')} action={`${drafts.length} ${t("أيام")}`} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
        {WEEK.map((d) => (
          <Chip key={d.key} label={d.label} active={drafts.some((x) => x.dayKey === d.key)} onPress={() => toggleDay(d.key)} />
        ))}
      </ScrollView>

      {drafts.length === 0 ? (
        <EmptyState title={t('اختار أيام التمرين')} hint={t('دوس على أي يوم فوق، وبعدها ضيف تمارينه')} />
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
            {drafts.map((d) => (
              <Chip key={d.dayKey} label={`${d.label} (${d.exercises.length})`} active={activeDay === d.dayKey} onPress={() => setActiveDay(d.dayKey)} />
            ))}
          </ScrollView>

          {currentDraft && currentDraft.exercises.length > 0 ? (
            <Card padded={false} style={{ overflow: 'hidden' }}>
              {currentDraft.exercises.map((ex, i) => (
                <View key={`${ex.exerciseId}-${i}`} style={[s.exRow, i < currentDraft.exercises.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]}>
                  <Dumbbell size={16} color={colors.textFaint} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.exName}>{ex.name}</Text>
                    <Text style={s.exMeta}>{ex.sets} × {ex.reps} · {t('راحة')}{ex.restSeconds} {t('ث')}</Text>
                  </View>
                  <Pressable hitSlop={8} onPress={() => removeFromDay(ex.exerciseId, i)}>
                    <Trash2 size={15} color={colors.textFaint} />
                  </Pressable>
                </View>
              ))}
            </Card>
          ) : (
            <EmptyState title={t('اليوم لسه فاضي')} hint={t('اختار تمرين من المكتبة تحت')} />
          )}
        </>
      )}

      <SectionTitle title={t('مكتبة التمارين')} />
      <Field placeholder={t('دوّر على تمرين')} value={exerciseQuery} onChangeText={setExerciseQuery} />
      {library.loading && !library.data.exercises.length ? (
        <SectionLoading label={t('بنجيب التمارين')} />
      ) : library.error && !library.data.exercises.length ? (
        <ErrorState message={library.error} onRetry={library.refresh} />
      ) : libraryFiltered.length === 0 ? (
        <EmptyState title={t('مفيش تمارين')} hint={t('جرّب كلمة تانية')} />
      ) : (
        <Card padded={false} style={{ overflow: 'hidden' }}>
          {libraryFiltered.map((ex, i) => (
            <Pressable
              key={ex.id}
              onPress={() => addToDay(ex)}
              style={[s.exRow, i < libraryFiltered.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]}
            >
              <Plus size={16} color={colors.accent} />
              <View style={{ flex: 1 }}>
                <Text style={s.exName}>{ex.name}</Text>
                <Text style={s.exMeta}>{ex.muscleGroup || t('عام')}</Text>
              </View>
            </Pressable>
          ))}
        </Card>
      )}

      <View style={{ marginTop: 18 }}>
        <Btn
          label={create.busy ? t('بنحفظ…') : t('احفظ البرنامج')}
          full
          onPress={create.busy ? undefined : save}
        />
      </View>
      {saved ? <Text style={s.hint}>{t('البرنامج اتحفظ. تقدر ترجعله من شاشة البرامج.')}</Text> : null}
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  back: { width: 38, height: 38, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text },
  chips: { gap: 8, paddingVertical: 2 },
  hint: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', lineHeight: 20 },
  progName: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text, textAlign: 'right' },
  progMeta: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 3 },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: space.x3, paddingVertical: 12 },
  exName: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  exMeta: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 2 },
});
