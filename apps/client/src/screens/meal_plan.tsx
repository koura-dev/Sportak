import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Check, Clock, Utensils, X } from 'lucide-react-native';
import { Btn, Card, Pill, Progress, Screen, Section } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { mealPlans as mealPlansApi } from '../data/store';
import type { MealPlan } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { t } from '../i18n';

export const MealPlanScreen: React.FC<any> = ({ navigation }) => {
  const list = useApiResource<{ plans: MealPlan[] }>(() => mealPlansApi.list() as Promise<{ plans: MealPlan[] }>, { plans: [] });
  const mark = useApiAction(mealPlansApi.mark);

  const plans = list.data.plans || [];
  const [activeId, setActiveId] = useState<string | null>(null);
  const plan = plans.find((p) => p.id === activeId) || plans[0] || null;

  const adherence = useMemo(() => {
    if (!plan) return { done: 0, total: 0 };
    const done = plan.meals.filter((m) => plan.adherence.some((a) => a.mealId === m.id && a.status === 'done')).length;
    return { done, total: plan.meals.length };
  }, [plan]);

  const setStatus = async (mealId: string, status: 'done' | 'skipped') => {
    if (!plan) return;
    const res = await mark.run(plan.id, { mealId, status });
    if (res) list.refresh();
    else Alert.alert(t('مش عارفين نسجل الوجبة'), mark.error || t('حاول تاني'));
  };

  const statusOf = (mealId: string) => plan?.adherence.find((a) => a.mealId === mealId)?.status ?? null;

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.ink2} />
        </Pressable>
        <Text style={s.title}>{t('خطة الأكل')}</Text>
        <View style={{ width: 42 }} />
      </View>

      {list.loading && !plans.length ? (
        <SectionLoading label={t('بنجيب خطتك')} />
      ) : list.error && !plans.length ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : !plan ? (
        <EmptyState title={t('مفيش خطة أكل')} hint={t('كابتنك لسه مبعتلكش خطة. كلّمه على الشات لو محتاجها.')} action={{ label: t('افتح الشات'), onPress: () => navigation?.navigate?.('Chat') }} />
      ) : (
        <>
          {plans.length > 1 ? (
            <View style={s.switcher}>
              {plans.map((p) => (
                <Pressable key={p.id} onPress={() => setActiveId(p.id)} style={[s.switchItem, plan.id === p.id && s.switchActive]}>
                  <Text style={[s.switchText, plan.id === p.id && { color: colors.primary }]}>{p.title}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={s.icon}><Utensils size={18} color={colors.mint} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.planTitle}>{plan.title}</Text>
                <Text style={s.planMeta}>
                  {t('من')}{plan.captainName || t('كابتنك')} · {plan.meals.length} {t('وجبات')}
                </Text>
              </View>
              <Pill label={`${adherence.done}/${adherence.total} ${t("النهاردة")}`} tone={adherence.done === adherence.total && adherence.total > 0 ? 'mint' : 'neutral'} />
            </View>
            {plan.notes ? <Text style={s.notes}>{plan.notes}</Text> : null}
            <View style={{ marginTop: 12 }}>
              <Progress value={adherence.total ? adherence.done / adherence.total : 0} tone={colors.mint} />
            </View>
          </Card>

          <Section title={t('وجبات النهاردة')} />
          {plan.meals.length === 0 ? (
            <EmptyState title={t('الخطة لسه فاضية')} hint={t('كابتنك لسه بيضيف الوجبات')} />
          ) : (
            <View style={{ gap: 10 }}>
              {plan.meals.map((meal) => {
                const status = statusOf(meal.id);
                return (
                  <Card key={meal.id}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={[s.mealIcon, status === 'done' && { backgroundColor: colors.mintSoft }]}>
                        {status === 'done' ? <Check size={16} color={colors.mint} /> : <Clock size={16} color={colors.muted} />}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={s.mealName}>{meal.name}</Text>
                        {meal.timeLabel ? <Text style={s.mealTime}>{meal.timeLabel}</Text> : null}
                      </View>
                      {status ? <Pill label={status === 'done' ? t('اتاكلت') : t('متخطية')} tone={status === 'done' ? 'mint' : 'neutral'} /> : null}
                    </View>

                    {meal.items.length ? (
                      <View style={{ gap: 4, marginTop: 10 }}>
                        {meal.items.map((item) => (
                          <Text key={item.id} style={s.itemLine}>
                            • {item.name} {item.quantity ? `— ${item.quantity}` : ''}
                          </Text>
                        ))}
                      </View>
                    ) : null}

                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                      <Btn label={t('اتاكلت')} small style={{ flex: 1 }} icon={<Check size={15} color="#fff" />} onPress={() => setStatus(meal.id, 'done')} />
                      <Btn label={t('متخطية')} small variant="ghost" style={{ flex: 1 }} icon={<X size={15} color={colors.ink2} />} onPress={() => setStatus(meal.id, 'skipped')} />
                    </View>
                  </Card>
                );
              })}
            </View>
          )}

          <Text style={s.note}>{t('الخطة إرشادية ومبنية على هدفك، ومش بديل عن استشارة طبية.')}</Text>
        </>
      )}
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  switcher: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  switchItem: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  switchActive: { borderColor: colors.primarySoft, backgroundColor: colors.primarySoft },
  switchText: { fontFamily: fonts.medium, fontSize: size.tiny, color: colors.muted },
  icon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.mintSoft, alignItems: 'center', justifyContent: 'center' },
  planTitle: { fontFamily: fonts.kufi, fontSize: size.h3 - 2, color: colors.ink, textAlign: 'right' },
  planMeta: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 3 },
  notes: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.muted, textAlign: 'right', marginTop: 10, lineHeight: 20 },
  mealIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.bgTint, alignItems: 'center', justifyContent: 'center' },
  mealName: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  mealTime: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 2 },
  itemLine: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right' },
  note: { fontFamily: fonts.body, fontSize: 9.5, color: colors.faint, textAlign: 'right', marginTop: 14, lineHeight: 18 },
});
