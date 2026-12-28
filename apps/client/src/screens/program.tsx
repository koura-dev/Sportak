import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, ChevronLeft, Dumbbell } from 'lucide-react-native';
import { Avatar, Card, Pill, Progress, Screen, Section } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { programs as programsApi, subscriptions } from '../data/store';
import { useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { t } from '../i18n';

type Program = {
  id: string;
  captainId: string;
  traineeId: string | null;
  name: string;
  description: string;
  active: boolean;
  days: { id: string; name: string; workoutTitle: string; exercises: { id: string; name: string; completed: boolean }[] }[];
};

type Sub = { id: string; captainName?: string; planName?: string; endDate: string | null; status: string };

export const ProgramScreen: React.FC<any> = ({ navigation }) => {
  const list = useApiResource<{ programs: Program[] }>(() => programsApi.list() as Promise<{ programs: Program[] }>, { programs: [] });
  const subs = useApiResource<{ subscriptions: Sub[] }>(() => subscriptions.list('active') as Promise<{ subscriptions: Sub[] }>, {
    subscriptions: [],
  });

  const programs = list.data.programs || [];
  const activeSub = (subs.data.subscriptions || [])[0] || null;
  const program = programs[0] || null;

  const totals = useMemo(() => {
    if (!program) return { exercises: 0, done: 0 };
    const exercises = program.days.reduce((n, d) => n + d.exercises.length, 0);
    const done = program.days.reduce((n, d) => n + d.exercises.filter((e) => e.completed).length, 0);
    return { exercises, done };
  }, [program]);

  const daysLeft = activeSub?.endDate ? Math.max(Math.ceil((new Date(activeSub.endDate).getTime() - Date.now()) / 86400000), 0) : null;

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.iconBtn} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.ink2} />
        </Pressable>
        <Text style={s.title}>{t('برنامجي')}</Text>
        <View style={{ width: 42 }} />
      </View>

      {list.loading && !programs.length ? (
        <SectionLoading label={t('بنجيب برنامجك')} />
      ) : list.error && !programs.length ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : !program ? (
        <EmptyState
          title={t('مفيش برنامج لسه')}
          hint={t('الكابتن بيبني البرنامج بعد ما اشتراكك يتأكد. كلّمه على الشات لو محتاج حاجة.')}
          action={{ label: t('افتح الشات'), onPress: () => navigation?.navigate?.('Chat') }}
        />
      ) : (
        <>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar name={activeSub?.captainName || t('الكابتن')} size={42} />
              <View style={{ flex: 1 }}>
                <Text style={s.coachName}>{activeSub?.captainName || t('الكابتن')}</Text>
                <Text style={s.coachMeta}>{activeSub?.planName || program.name}</Text>
              </View>
              {daysLeft !== null ? <Pill label={`${t("فاضل")} ${daysLeft} ${t("يوم")}`} tone="primary" /> : null}
            </View>
            {totals.exercises > 0 ? (
              <View style={{ marginTop: 12 }}>
                <Progress value={totals.done / totals.exercises} />
                <Text style={s.hint}>
                  {totals.done} {t('من')}{totals.exercises} {t('تمرين خلصتهم')}
                </Text>
              </View>
            ) : null}
          </Card>

          <Section title={t('البرنامج')} />
          <Card>
            <Text style={s.coachName}>{program.name}</Text>
            <Text style={s.coachMeta}>
              {program.days.length} {t('أيام')}· {totals.exercises} {t('تمرين')}
            </Text>
            {program.description ? <Text style={[s.coachMeta, { marginTop: 8, lineHeight: 20 }]}>{program.description}</Text> : null}
          </Card>

          <Section title={t('أيام التمرين')} />
          {program.days.length === 0 ? (
            <EmptyState title={t('البرنامج لسه فاضي')} hint={t('الكابتن لسه بيضيف الأيام والتمارين')} />
          ) : (
            <View style={{ gap: 10 }}>
              {program.days.map((d, i) => {
                const done = d.exercises.filter((e) => e.completed).length;
                return (
                  <Card
                    key={d.id}
                    onPress={() => navigation?.navigate?.('Workout', { programId: program.id, dayId: d.id })}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <View style={[s.dayNum, done === d.exercises.length && d.exercises.length > 0 && { backgroundColor: colors.mintSoft }]}>
                        <Text style={[s.dayNumText, done === d.exercises.length && d.exercises.length > 0 && { color: colors.mint }]}>{i + 1}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={s.weekTitle}>{d.name}</Text>
                        <Text style={s.weekMeta}>
                          {d.exercises.length ? `${done} ${t("من")} ${d.exercises.length} ${t("خلصوا")}` : t('مفيش تمارين لسه')}
                        </Text>
                      </View>
                      <ChevronLeft size={16} color={colors.faint} />
                    </View>
                  </Card>
                );
              })}
            </View>
          )}
        </>
      )}
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  iconBtn: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  coachName: { fontFamily: fonts.kufi, fontSize: size.h3 - 1, color: colors.ink, textAlign: 'right' },
  coachMeta: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.muted, textAlign: 'right', marginTop: 2 },
  hint: { fontFamily: fonts.body, fontSize: 9.5, color: colors.muted, textAlign: 'right', marginTop: 6 },
  dayNum: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.bgTint, alignItems: 'center', justifyContent: 'center' },
  dayNumText: { fontFamily: fonts.display, fontSize: 14, color: colors.ink2 },
  weekTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  weekMeta: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 3 },
});
