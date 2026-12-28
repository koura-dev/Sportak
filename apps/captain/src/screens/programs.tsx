import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, Copy, Dumbbell, Plus, Utensils } from 'lucide-react-native';
import { Card, Pill, Screen, SectionTitle } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { captains, programs as programsApi } from '../data/store';
import { useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';
import { t } from '../i18n';

type Program = {
  id: string;
  traineeId: string | null;
  name: string;
  description: string;
  isTemplate: boolean;
  active: boolean;
  createdAt: string;
  days: { id: string; name: string; workoutTitle: string; exercises: { id: string }[] }[];
};

export const ProgramsScreen: React.FC<any> = ({ navigation }) => {
  const list = useApiResource<{ programs: Program[] }>(() => programsApi.list() as Promise<{ programs: Program[] }>, { programs: [] });
  const trainees = useApiResource<{ trainees: { id: string; name: string }[] }>(
    () => captains.trainees() as Promise<{ trainees: { id: string; name: string }[] }>,
    { trainees: [] }
  );

  const all = list.data.programs || [];
  const nameOf = useMemo(() => {
    const map = new Map((trainees.data.trainees || []).map((tr) => [tr.id, tr.name]));
    return (id: string | null) => (id ? map.get(id) || t('متدرب') : null);
  }, [trainees.data.trainees]);

  const assigned = all.filter((p) => !p.isTemplate && p.traineeId);
  const templates = all.filter((p) => p.isTemplate);

  return (
    <Screen scroll>
      <View style={s.head}>
        <View>
          <Text style={s.title}>{t('البرامج')}</Text>
          <Text style={s.sub}>{all.length ? `${all.length} ${t("برنامج")}` : t('لسه مفيش برامج')}</Text>
        </View>
        <Pressable style={s.iconBtn} onPress={() => navigation?.navigate?.('ProgramBuilder')}>
          <Plus size={19} color={colors.accent} />
        </Pressable>
      </View>

      <Card tone="accent" style={s.cta} onPress={() => navigation?.navigate?.('ProgramBuilder')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={s.ctaIcon}><Dumbbell size={20} color={colors.accent} /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.ctaTitle}>{t('ابني برنامج جديد')}</Text>
            <Text style={s.ctaSub}>{t('اختار المتدرب، الأيام، والتمارين')}</Text>
          </View>
          <ChevronLeft size={18} color={colors.accent} />
        </View>
      </Card>

      <SectionTitle title={t('برامج المتدربين')} />
      {list.loading && !all.length ? (
        <SectionLoading label={t('بنجيب البرامج')} />
      ) : list.error && !all.length ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : assigned.length === 0 ? (
        <EmptyState title={t('مفيش برامج مخصصة')} hint={t('ابني برنامج لأي متدرب من الزرار فوق')} />
      ) : (
        <View style={{ gap: 10 }}>
          {assigned.map((p) => (
            <Card key={p.id} onPress={() => navigation?.navigate?.('ProgramBuilder', { programId: p.id })}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={s.progIcon}><Dumbbell size={17} color={colors.info} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={s.progName}>{p.name}</Text>
                  <Text style={s.progMeta}>
                    {nameOf(p.traineeId)} · {p.days.length} {t('أيام')}· {p.days.reduce((n, d) => n + d.exercises.length, 0)} {t('تمرين')}
                  </Text>
                </View>
                {!p.active ? <Pill label={t('موقوف')} tone="neutral" /> : null}
                <ChevronLeft size={16} color={colors.textFaint} />
              </View>
            </Card>
          ))}
        </View>
      )}

      <SectionTitle title={t('قوالب جاهزة')} action={templates.length ? t('الكل') : undefined} onPress={() => navigation?.navigate?.('Templates')} />
      {templates.length === 0 ? (
        <EmptyState title={t('مفيش قوالب')} hint={t('أي برنامج بتعمله كقالب هيظهر هنا وتقدر تنزله لأي متدرب')} />
      ) : (
        <View style={{ gap: 10 }}>
          {templates.slice(0, 3).map((tp) => (
            <Card key={tp.id} onPress={() => navigation?.navigate?.('Templates')}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={s.tplIcon}><Copy size={16} color={colors.textDim} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={s.tplTitle}>{tp.name}</Text>
                  <Text style={s.tplMeta}>{tp.days.length} {t('أيام')}· {tp.days.reduce((n, d) => n + d.exercises.length, 0)} {t('تمرين')}</Text>
                </View>
                <ChevronLeft size={16} color={colors.textFaint} />
              </View>
            </Card>
          ))}
        </View>
      )}

      <SectionTitle title={t('خطط التغذية')} />
      <Card onPress={() => notAvailable(t('خطط التغذية'))}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={[s.tplIcon, { backgroundColor: colors.successSoft }]}><Utensils size={16} color={colors.success} /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.tplTitle}>{t('خطط الأكل')}</Text>
            <Text style={s.tplMeta}>{t('مش متاحة دلوقتي — هتيجي في تحديث جاي')}</Text>
          </View>
        </View>
      </Card>
    </Screen>
  );
};

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 4 },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text, textAlign: 'right' },
  sub: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 3 },
  iconBtn: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  cta: { marginTop: 12 },
  ctaIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  ctaTitle: { fontFamily: fonts.kufi, fontSize: size.body, color: colors.text, textAlign: 'right' },
  ctaSub: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 2 },
  progIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.infoSoft, alignItems: 'center', justifyContent: 'center' },
  progName: { fontFamily: fonts.medium, fontSize: size.body, color: colors.text, textAlign: 'right' },
  progMeta: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 2 },
  tplIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.surfaceUp, alignItems: 'center', justifyContent: 'center' },
  tplTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  tplMeta: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 2 },
});
