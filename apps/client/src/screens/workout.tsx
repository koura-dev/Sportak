import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, Check, Clock, Dumbbell, Pause, Play, RotateCcw } from 'lucide-react-native';
import { Btn, Card, Pill, Progress, Screen, Section } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { programs as programsApi } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, gradients, radius, size, softShadow, space } from '../theme/tokens';
import { t } from '../i18n';

type Exercise = {
  id: string;
  name: string;
  sets: string;
  reps: number;
  restSeconds: number;
  completed: boolean;
  muscleGroup: string | null;
};

type Program = {
  id: string;
  name: string;
  days: { id: string; name: string; exercises: Exercise[] }[];
};

/** "3" / "3-4" / "٣" → the number of sets to run. */
const setCount = (sets: string) => {
  const match = String(sets || '').replace(/[\u0660-\u0669]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).match(/\d+/);
  const value = match ? Number(match[0]) : 3;
  return Math.min(Math.max(value, 1), 12);
};

const clock = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
};

type Phase = 'idle' | 'work' | 'rest' | 'done';

const Timer: React.FC<{ exercise: Exercise; onFinished: () => void }> = ({ exercise, onFinished }) => {
  const totalSets = setCount(exercise.sets);
  const rest = Math.max(exercise.restSeconds || 60, 5);

  const [phase, setPhase] = useState<Phase>('idle');
  const [setIndex, setSetIndex] = useState(1);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const finishedRef = useRef(false);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setPhase('done');
    setRunning(false);
    onFinished();
  }, [onFinished]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSeconds((prev) => (phase === 'rest' ? Math.max(prev - 1, 0) : prev + 1));
    }, 1000);
    return () => clearInterval(id);
  }, [running, phase]);

  // The rest countdown reaching zero moves to the next set, or finishes the exercise.
  useEffect(() => {
    if (!running || phase !== 'rest' || seconds > 0) return;
    if (setIndex >= totalSets) {
      finish();
      return;
    }
    setSetIndex((n) => n + 1);
    setPhase('work');
    setSeconds(0);
  }, [running, phase, seconds, setIndex, totalSets, finish]);

  const start = () => {
    if (phase === 'idle' || phase === 'done') {
      finishedRef.current = false;
      setSetIndex(1);
      setSeconds(0);
      setPhase('work');
    }
    setRunning(true);
  };

  const pause = () => setRunning(false);

  const reset = () => {
    finishedRef.current = false;
    setRunning(false);
    setPhase('idle');
    setSetIndex(1);
    setSeconds(0);
  };

  const endSet = () => {
    if (setIndex >= totalSets) {
      finish();
      return;
    }
    setPhase('rest');
    setSeconds(rest);
    setRunning(true);
  };

  const label =
    phase === 'done'
      ? t('خلصت التمرين')
      : phase === 'rest'
      ? `${t("راحة قبل السِت")} ${setIndex + 1}`
      : phase === 'work'
      ? `${t("السِت")} ${setIndex} ${t("من")} ${totalSets}`
      : `${totalSets} ${t("سِت ×")} ${exercise.reps} ${t("تكرار")}`;

  const value = clock(seconds);
  const progress = phase === 'rest' ? 1 - seconds / rest : 0;

  return (
    <View style={s.timer}>
      <View style={s.timerHead}>
        <Text style={s.timerLabel}>{label}</Text>
        <Pill label={`${t("راحة")} ${rest} ${t("ث")}`} tone="neutral" />
      </View>

      <Text style={[s.timerValue, phase === 'done' && { color: colors.mint }]}>{phase === 'done' ? '✓' : value}</Text>

      {phase === 'rest' ? <Progress value={Math.max(0, Math.min(1, progress))} tone={colors.primary} /> : null}

      <View style={s.timerActions}>
        {phase === 'done' ? (
          <Btn label={t('إعادة')} small variant="soft" style={{ flex: 1 }} icon={<RotateCcw size={15} color={colors.ink2} />} onPress={reset} />
        ) : running ? (
          <Btn label={t('وقف مؤقت')} small variant="soft" style={{ flex: 1 }} icon={<Pause size={15} color={colors.ink2} />} onPress={pause} />
        ) : (
          <Btn label={phase === 'idle' ? t('ابدأ') : t('كمّل')} small style={{ flex: 1 }} icon={<Play size={15} color="#fff" />} onPress={start} />
        )}
        <Btn label={t('خلصت السِت')} small variant="ghost" style={{ flex: 1 }} onPress={endSet} />
        <Pressable style={s.resetBtn} onPress={reset} hitSlop={8}>
          <RotateCcw size={16} color={colors.muted} />
        </Pressable>
      </View>
    </View>
  );
};

export const WorkoutScreen: React.FC<any> = ({ navigation, route }) => {
  const programId: string | undefined = route?.params?.programId;
  const dayId: string | undefined = route?.params?.dayId;

  const program = useApiResource<{ program: Program } | null>(
    () => (programId ? (programsApi.get(programId) as unknown as Promise<{ program: Program }>) : Promise.resolve(null)),
    null,
    [programId]
  );
  const list = useApiResource<{ programs: Program[] }>(() => programsApi.list() as Promise<{ programs: Program[] }>, { programs: [] });
  const toggle = useApiAction(programsApi.updateExercise);

  const [openId, setOpenId] = useState<string | null>(null);

  const loaded = program.data?.program || (list.data.programs || [])[0] || null;
  const day = useMemo(() => {
    if (!loaded) return null;
    if (dayId) return loaded.days.find((d) => d.id === dayId) || loaded.days[0] || null;
    return loaded.days[0] || null;
  }, [loaded, dayId]);

  const done = day ? day.exercises.filter((e) => e.completed).length : 0;
  const total = day ? day.exercises.length : 0;

  const mark = async (id: string, completed: boolean) => {
    const ok = await toggle.run(id, { completed });
    if (ok) {
      program.refresh();
      list.refresh();
    } else {
      Alert.alert(t('مش عارفين نسجل التمرين'), toggle.error || t('حاول تاني'));
    }
  };

  const finishExercise = (id: string) => {
    mark(id, true);
    setOpenId(null);
  };

  if ((program.loading || list.loading) && !loaded) return <Screen><SectionLoading label={t('بنجيب تمرين النهاردة')} /></Screen>;
  if (program.error && list.error && !loaded) return <Screen><ErrorState message={program.error} onRetry={program.refresh} /></Screen>;

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.iconBtn} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.ink2} />
        </Pressable>
        <Text style={s.title}>{t('تمرين النهاردة')}</Text>
        <View style={{ width: 42 }} />
      </View>

      {!loaded || !day ? (
        <EmptyState
          title={t('مفيش تمرين')}
          hint={t('مفيش برنامج نشط أو مفيش أيام لسه. الكابتن بيجهز البرنامج.')}
          action={{ label: t('شوف برنامجي'), onPress: () => navigation?.navigate?.('Program') }}
        />
      ) : (
        <>
          <LinearGradient colors={gradients.hero as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
            <Text style={s.heroKicker}>{loaded.name}</Text>
            <Text style={s.heroTitle}>{day.name}</Text>
            <View style={s.heroMeta}>
              <View style={s.heroChip}>
                <Dumbbell size={13} color="#fff" />
                <Text style={s.heroChipText}>{total} {t('تمارين')}</Text>
              </View>
              {total > 0 ? (
                <View style={s.heroChip}>
                  <Clock size={13} color="#fff" />
                  <Text style={s.heroChipText}>{t('حوالي')}{Math.max(Math.round(total * 8), 10)} {t('دقيقة')}</Text>
                </View>
              ) : null}
            </View>
            <View>
              <Progress value={total ? done / total : 0} tone="#fff" track="rgba(255,255,255,0.28)" height={8} />
              <Text style={s.heroProgress}>
                {done} {t('من')}{total} {t('خلصتهم')}
              </Text>
            </View>
          </LinearGradient>

          <Section title={t('تمارين اليوم')} />
          {total === 0 ? (
            <EmptyState title={t('اليوم فاضي')} hint={t('الكابتن لسه مضافش تمارين لليوم ده')} />
          ) : (
            <View style={{ gap: 10 }}>
              {day.exercises.map((ex, i) => {
                const open = openId === ex.id;
                return (
                  <Card key={ex.id}>
                    <Pressable onPress={() => setOpenId(open ? null : ex.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <View style={[s.num, ex.completed && { backgroundColor: colors.mintSoft }]}>
                        {ex.completed ? <Check size={16} color={colors.mint} /> : <Text style={s.numText}>{i + 1}</Text>}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={s.exName}>{ex.name}</Text>
                        <Text style={s.exMeta}>
                          {ex.sets} {t('مجموعات')}× {ex.reps} {t('تكرار')}· {t('راحة')}{ex.restSeconds} {t('ثانية')}
                        </Text>
                      </View>
                      <Pill label={ex.completed ? t('خلص') : open ? t('شغال') : t('ابدأ')} tone={ex.completed ? 'mint' : open ? 'primary' : 'neutral'} />
                    </Pressable>

                    {open ? (
                      <>
                        <Timer exercise={ex} onFinished={() => finishExercise(ex.id)} />
                        {!ex.completed ? (
                          <Pressable onPress={() => mark(ex.id, true)} style={{ marginTop: 10, alignItems: 'center' }}>
                            <Text style={s.markDone}>{t('علّمه خلص من غير المؤقت')}</Text>
                          </Pressable>
                        ) : (
                          <Pressable onPress={() => mark(ex.id, false)} style={{ marginTop: 10, alignItems: 'center' }}>
                            <Text style={s.markDone}>{t('رجّعه مش مخلص')}</Text>
                          </Pressable>
                        )}
                      </>
                    ) : null}
                  </Card>
                );
              })}
            </View>
          )}
          <Text style={s.footNote}>{t('دوس على التمرين تفتح المؤقت، ولما تخلص آخر سِت بيتعلم خلص عند كابتنك.')}</Text>
        </>
      )}
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  iconBtn: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  hero: { borderRadius: radius.xl, padding: space.x4, gap: 10, marginTop: 8 },
  heroKicker: { fontFamily: fonts.body, fontSize: 11, color: 'rgba(255,255,255,0.8)', textAlign: 'right' },
  heroTitle: { fontFamily: fonts.display, fontSize: 22, color: '#fff', textAlign: 'right' },
  heroMeta: { flexDirection: 'row', gap: 8, justifyContent: 'flex-end' },
  heroChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.16)' },
  heroChipText: { fontFamily: fonts.medium, fontSize: 10, color: '#fff' },
  heroProgress: { fontFamily: fonts.body, fontSize: 10, color: 'rgba(255,255,255,0.85)', textAlign: 'right', marginTop: 6 },
  num: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.bgTint, alignItems: 'center', justifyContent: 'center' },
  numText: { fontFamily: fonts.display, fontSize: 13, color: colors.ink2 },
  exName: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  exMeta: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 3 },
  footNote: { fontFamily: fonts.body, fontSize: 10, color: colors.faint, textAlign: 'right', marginTop: 14, lineHeight: 18 },
  timer: { marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.lineSoft, gap: 10 },
  timerHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  timerLabel: { fontFamily: fonts.medium, fontSize: size.tiny, color: colors.ink2 },
  timerValue: { fontFamily: fonts.display, fontSize: 40, color: colors.ink, textAlign: 'center', letterSpacing: 1 },
  timerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  resetBtn: { width: 40, height: 40, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  markDone: { fontFamily: fonts.body, fontSize: 10.5, color: colors.primary },
});
