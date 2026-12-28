import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Plus, X } from 'lucide-react-native';
import { Btn, Card, Field, Screen, Toggle } from '../components/ui';
import { SectionLoading } from '../components/states';
import { plans as plansApi } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

/** Canonical values sent to the API. Shown through t() so the stored value never changes with the language. */
const PERIODS = ['شهر واحد', 'شهرين', '3 شهور', '6 شهور', 'سنة'];

export const AddPlanScreen: React.FC<any> = ({ navigation, route }) => {
  const planId: string | undefined = route?.params?.planId;

  const existing = useApiResource<{ plans: { id: string; name: string; description: string; price: number; period: string; features: string[]; active: boolean }[] }>(
    () => plansApi.mine(),
    { plans: [] }
  );
  const editing = planId ? (existing.data.plans || []).find((p) => p.id === planId) : undefined;

  const [name, setName] = useState(editing?.name ?? '');
  const [price, setPrice] = useState(editing ? String(editing.price) : '');
  const [period, setPeriod] = useState(editing?.period ?? PERIODS[0]);
  const [description, setDescription] = useState(editing?.description ?? '');
  const [features, setFeatures] = useState<string[]>(editing?.features ?? []);
  const [featureDraft, setFeatureDraft] = useState('');
  const [active, setActive] = useState(editing?.active ?? true);
  const [hydrated, setHydrated] = useState(Boolean(editing));

  const create = useApiAction(plansApi.create);
  const update = useApiAction(plansApi.update);

  // Fill the form once the plan being edited arrives from the API.
  React.useEffect(() => {
    if (!editing || hydrated) return;
    setName(editing.name);
    setPrice(String(editing.price));
    setPeriod(editing.period);
    setDescription(editing.description);
    setFeatures(editing.features);
    setActive(editing.active);
    setHydrated(true);
  }, [editing, hydrated]);

  const addFeature = () => {
    const text = featureDraft.trim();
    if (!text) return;
    setFeatures((prev) => [...prev, text]);
    setFeatureDraft('');
  };

  const save = async () => {
    const title = name.trim();
    const amount = Number(price);
    if (!title) {
      Alert.alert(t('اسم الباقة ناقص'), t('اكتب اسم للباقة'));
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert(t('السعر غلط'), t('اكتب سعر صحيح بالجنيه'));
      return;
    }

    const payload = { name: title, price: amount, period, description: description.trim(), features, active };

    const result = planId ? await update.run(planId, payload) : await create.run(payload);
    if (result) {
      navigation?.goBack?.();
    } else {
      Alert.alert(t('مش عارفين نحفظ الباقة'), create.error || update.error || t('حاول تاني'));
    }
  };

  if (planId && existing.loading && !hydrated) {
    return <Screen><SectionLoading label={t('بنجيب الباقة')} /></Screen>;
  }

  return (
    <Screen scroll bottomPad={120}>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>{planId ? t('تعديل الباقة') : t('باقة جديدة')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={{ gap: 16 }}>
        <Field label={t('اسم الباقة')} placeholder={t('باقة التضخيم')} value={name} onChangeText={setName} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Field label={t((t('السعر (ج.م)')))} placeholder="1200" keyboardType="numeric" value={price} onChangeText={setPrice} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label={t('المدة')} value={period} onChangeText={setPeriod} />
          </View>
        </View>

        <View style={s.periods}>
          {PERIODS.map((p) => (
            <Pressable key={p} onPress={() => setPeriod(p)} style={[s.periodChip, period === p && s.periodChipActive]}>
              <Text style={[s.periodText, period === p && { color: colors.accent }]}>{t(p)}</Text>
            </Pressable>
          ))}
        </View>

        <Field label={t('وصف قصير')} placeholder={t('برنامج تمرين وأكل كامل مع متابعة أسبوعية على الشات.')} multilineRows={2} value={description} onChangeText={setDescription} />

        <View style={{ gap: 10 }}>
          <Text style={s.label}>{t('اللي داخل في الباقة')}</Text>
          {features.map((f, i) => (
            <View key={`${f}-${i}`} style={s.featureRow}>
              <Text style={s.featureText}>{f}</Text>
              <Pressable onPress={() => setFeatures((prev) => prev.filter((_, idx) => idx !== i))} hitSlop={8}>
                <X size={14} color={colors.textFaint} />
              </Pressable>
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Field placeholder={t('مثال: متابعة أسبوعية')} value={featureDraft} onChangeText={setFeatureDraft} onSubmitEditing={addFeature} />
            </View>
            <Pressable style={s.addFeature} onPress={addFeature}>
              <Plus size={16} color={colors.accent} />
            </Pressable>
          </View>
        </View>

        <Card>
          <View style={s.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.toggleTitle}>{t('الباقة متاحة للمتدربين')}</Text>
              <Text style={s.toggleSub}>{t('هتظهر في بروفايلك ويقدروا يشتركوا فيها')}</Text>
            </View>
            <Toggle on={active} onChange={() => setActive((v) => !v)} />
          </View>
        </Card>

        <Btn label={create.busy || update.busy ? t('بنحفظ…') : t('احفظ الباقة')} full onPress={create.busy || update.busy ? undefined : save} />
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text },
  label: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  periods: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  periodChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  periodChipActive: { borderColor: colors.accentLine, backgroundColor: colors.accentSoft },
  periodText: { fontFamily: fonts.medium, fontSize: size.tiny, color: colors.textDim },
  featureRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 11, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  featureText: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', flex: 1 },
  addFeature: { width: 46, height: 46, borderRadius: radius.md, borderWidth: 1, borderColor: colors.accentLine, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  toggleTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  toggleSub: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 3 },
});
