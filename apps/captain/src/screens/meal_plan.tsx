import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Clock, Plus, Trash2, Utensils } from 'lucide-react-native';
import { Btn, Card, Chip, Field, Pill, Screen, SectionTitle } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { captains, mealPlans as mealPlansApi } from '../data/store';
import type { MealPlan } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

type DraftMeal = { name: string; timeLabel: string; items: { name: string; quantity: string }[] };

export const MealPlanScreen: React.FC<any> = ({ navigation, route }) => {
  const presetTrainee: string | undefined = route?.params?.traineeId;

  const trainees = useApiResource<{ trainees: { id: string; name: string }[] }>(() => captains.trainees() as any, { trainees: [] });
  const [traineeId, setTraineeId] = useState<string | null>(presetTrainee ?? null);

  const list = useApiResource<{ plans: MealPlan[] }>(
    () => mealPlansApi.list(traineeId ? { traineeId } : {}) as Promise<{ plans: MealPlan[] }>,
    { plans: [] },
    [traineeId]
  );

  const create = useApiAction(mealPlansApi.create);
  const remove = useApiAction(mealPlansApi.remove);
  const addMeal = useApiAction(mealPlansApi.addMeal);
  const addItem = useApiAction(mealPlansApi.addItem);
  const removeMeal = useApiAction(mealPlansApi.removeMeal);

  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [meals, setMeals] = useState<DraftMeal[]>([{ name: t('الفطار'), timeLabel: t('8:00 ص'), items: [] }]);
  const [itemDraft, setItemDraft] = useState<{ [key: number]: { name: string; quantity: string } }>({});

  const plans = list.data.plans || [];
  const traineeList = trainees.data.trainees || [];

  const addDraftMeal = () => setMeals((prev) => [...prev, { name: '', timeLabel: '', items: [] }]);
  const setMealField = (index: number, field: 'name' | 'timeLabel', value: string) =>
    setMeals((prev) => prev.map((m, i) => (i === index ? { ...m, [field]: value } : m)));
  const addDraftItem = (index: number) => {
    const draft = itemDraft[index];
    if (!draft?.name?.trim()) return;
    setMeals((prev) => prev.map((m, i) => (i === index ? { ...m, items: [...m.items, { name: draft.name.trim(), quantity: draft.quantity || '' }] } : m)));
    setItemDraft((prev) => ({ ...prev, [index]: { name: '', quantity: '' } }));
  };

  const save = async () => {
    if (!traineeId) {
      Alert.alert(t('اختار متدرب'), t('الخطة بتتعمل لمتدرب واحد'));
      return;
    }
    if (!title.trim()) {
      Alert.alert(t('اسم الخطة ناقص'), t('اكتب اسم للخطة'));
      return;
    }
    const clean = meals.filter((m) => m.name.trim());
    const res = await create.run({
      traineeId,
      title: title.trim(),
      notes: notes.trim(),
      meals: clean.map((m) => ({ name: m.name.trim(), timeLabel: m.timeLabel, items: m.items })),
    });
    if (res) {
      setFormOpen(false);
      setTitle('');
      setNotes('');
      setMeals([{ name: t('الفطار'), timeLabel: t('8:00 ص'), items: [] }]);
      list.refresh();
      Alert.alert(t('تم'), t('الخطة اتبعتت للمتدرب'));
    } else {
      Alert.alert(t('مش عارفين نحفظ الخطة'), create.error || t('حاول تاني'));
    }
  };

  const confirmDelete = (plan: MealPlan) => {
    Alert.alert(t('تحذف الخطة؟'), t('المتدرب مش هيشوفها تاني'), [
      { text: t('رجوع'), style: 'cancel' },
      {
        text: t('احذف'),
        style: 'destructive',
        onPress: async () => {
          const ok = await remove.run(plan.id);
          if (ok) list.refresh();
          else Alert.alert(t('مش عارفين نحذف'), remove.error || t('حاول تاني'));
        },
      },
    ]);
  };

  const quickAddMeal = async (plan: MealPlan) => {
    const res = await addMeal.run(plan.id, { name: t('وجبة جديدة'), timeLabel: '' });
    if (res) list.refresh();
    else Alert.alert(t('مش عارفين نضيف وجبة'), addMeal.error || t('حاول تاني'));
  };

  const quickAddItem = async (mealId: string) => {
    const res = await addItem.run(mealId, { name: t('مكون'), quantity: '' });
    if (res) list.refresh();
    else Alert.alert(t('مش عارفين نضيف مكون'), addItem.error || t('حاول تاني'));
  };

  const deleteMeal = async (mealId: string) => {
    const ok = await removeMeal.run(mealId);
    if (ok) list.refresh();
    else Alert.alert(t('مش عارفين نحذف الوجبة'), removeMeal.error || t('حاول تاني'));
  };

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>{t('خطط الأكل')}</Text>
        <Pressable style={s.back} onPress={() => setFormOpen((v) => !v)}>
          <Plus size={18} color={colors.accent} />
        </Pressable>
      </View>

      {traineeList.length ? (
        <View style={{ gap: 8 }}>
          <Text style={s.label}>{t('المتدرب')}</Text>
          <View style={s.chips}>
            {traineeList.map((tr) => (
              <Chip key={tr.id} label={tr.name} active={traineeId === tr.id} onPress={() => setTraineeId(traineeId === tr.id ? null : tr.id)} />
            ))}
          </View>
        </View>
      ) : (
        <EmptyState title={t('مفيش متدربين')} hint={t('خطة الأكل بتتعمل لمتدرب مشترك معاك')} />
      )}

      {formOpen ? (
        <Card>
          <Text style={s.formTitle}>{t('خطة جديدة')}</Text>
          <View style={{ gap: 10, marginTop: 10 }}>
            <Field label={t('اسم الخطة')} placeholder={t('خطة تنشيف 4 أسابيع')} value={title} onChangeText={setTitle} />
            <Field label={t((t('ملاحظات (اختياري)')))} multilineRows={2} value={notes} onChangeText={setNotes} />

            {meals.map((meal, index) => (
              <View key={index} style={s.mealDraft}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={{ flex: 1 }}><Field label={t('الوجبة')} placeholder={t('الفطار')} value={meal.name} onChangeText={(v) => setMealField(index, 'name', v)} /></View>
                  <View style={{ width: 110 }}><Field label={t('الوقت')} placeholder={t('8:00 ص')} value={meal.timeLabel} onChangeText={(v) => setMealField(index, 'timeLabel', v)} /></View>
                </View>
                {meal.items.map((item, itemIndex) => (
                  <Text key={itemIndex} style={s.itemLine}>• {item.name} {item.quantity ? `— ${item.quantity}` : ''}</Text>
                ))}
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end', marginTop: 8 }}>
                  <View style={{ flex: 1 }}><Field placeholder={t('مكون')} value={itemDraft[index]?.name || ''} onChangeText={(v) => setItemDraft((prev) => ({ ...prev, [index]: { name: v, quantity: prev[index]?.quantity || '' } }))} /></View>
                  <View style={{ width: 90 }}><Field placeholder={t('الكمية')} value={itemDraft[index]?.quantity || ''} onChangeText={(v) => setItemDraft((prev) => ({ ...prev, [index]: { name: prev[index]?.name || '', quantity: v } }))} /></View>
                  <Pressable style={s.addItemBtn} onPress={() => addDraftItem(index)}>
                    <Plus size={16} color={colors.accent} />
                  </Pressable>
                </View>
              </View>
            ))}

            <Btn label={t('ضيف وجبة')} small variant="soft" onPress={addDraftMeal} />
            <Btn label={create.busy ? t('بنحفظ…') : t('احفظ وابعت للمتدرب')} full onPress={create.busy ? undefined : save} />
          </View>
        </Card>
      ) : null}

      <SectionTitle title={t('الخطط')} />
      {list.loading && !plans.length ? (
        <SectionLoading label={t('بنجيب الخطط')} />
      ) : list.error && !plans.length ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : plans.length === 0 ? (
        <EmptyState
          title={t('مفيش خطط أكل')}
          hint={t('اختار متدرب واعمل خطة بوجباتها ومكوناتها، وهو هيشوفها في تطبيقه')}
          action={{ label: t('خطة جديدة'), onPress: () => setFormOpen(true) }}
        />
      ) : (
        <View style={{ gap: 10 }}>
          {plans.map((plan) => (
            <Card key={plan.id}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={s.icon}><Utensils size={17} color={colors.success} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={s.planTitle}>{plan.title}</Text>
                  <Text style={s.planMeta}>
                    {plan.traineeName || t('متدرب')} · {plan.meals.length} {t('وجبات')}
                  </Text>
                </View>
                <Pressable hitSlop={8} onPress={() => confirmDelete(plan)}>
                  <Trash2 size={15} color={colors.textFaint} />
                </Pressable>
              </View>

              {plan.notes ? <Text style={s.notes}>{plan.notes}</Text> : null}

              <View style={{ gap: 10, marginTop: 12 }}>
                {plan.meals.map((meal) => (
                  <View key={meal.id} style={s.mealRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Clock size={13} color={colors.textDim} />
                      <Text style={s.mealName}>{meal.name}</Text>
                      {meal.timeLabel ? <Pill label={meal.timeLabel} tone="neutral" /> : null}
                      <View style={{ flex: 1 }} />
                      <Pressable hitSlop={8} onPress={() => deleteMeal(meal.id)}>
                        <Trash2 size={13} color={colors.textFaint} />
                      </Pressable>
                    </View>
                    {meal.items.map((item) => (
                      <Text key={item.id} style={s.itemLine}>• {item.name} {item.quantity ? `— ${item.quantity}` : ''}</Text>
                    ))}
                    <Pressable onPress={() => quickAddItem(meal.id)} hitSlop={6}>
                      <Text style={s.addItemText}>{t('+ مكون')}</Text>
                    </Pressable>
                  </View>
                ))}
              </View>

              <View style={{ marginTop: 12 }}>
                <Btn label={t('ضيف وجبة للخطة')} small variant="ghost" onPress={() => quickAddMeal(plan)} />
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
  title: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text },
  label: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  formTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  mealDraft: { padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, gap: 6 },
  addItemBtn: { width: 46, height: 46, borderRadius: radius.md, borderWidth: 1, borderColor: colors.accentLine, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  itemLine: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 4 },
  addItemText: { fontFamily: fonts.medium, fontSize: size.tiny, color: colors.accent, textAlign: 'right', marginTop: 6 },
  icon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' },
  planTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  planMeta: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 3 },
  notes: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 10, lineHeight: 19 },
  mealRow: { paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.lineSoft },
  mealName: { fontFamily: fonts.medium, fontSize: size.tiny, color: colors.text },
});
