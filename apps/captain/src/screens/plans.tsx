import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Check, Plus } from 'lucide-react-native';
import { Card, Pill, Screen, Toggle } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { plans as plansApi } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

type Plan = {
  id: string;
  name: string;
  description: string;
  price: number;
  period: string;
  popular: boolean;
  features: string[];
  active: boolean;
};

export const PlansScreen: React.FC<any> = ({ navigation }) => {
  const list = useApiResource<{ plans: Plan[] }>(() => plansApi.mine() as Promise<{ plans: Plan[] }>, { plans: [] });
  const update = useApiAction(plansApi.update);
  const remove = useApiAction(plansApi.remove);

  const rows = list.data.plans || [];

  const toggleActive = async (p: Plan) => {
    const ok = await update.run(p.id, { active: !p.active });
    if (ok) list.refresh();
    else Alert.alert(t('مش عارفين نعدّل الباقة'), update.error || t('حاول تاني'));
  };

  const confirmDelete = (p: Plan) => {
    Alert.alert(t('تحذف الباقة؟'), t('لو حد اشترك فيها قبل كده، هتتقفل مش هتتمسح، عشان اشتراكاته تفضل شغالة.'), [
      { text: t('رجوع'), style: 'cancel' },
      {
        text: t('احذف'),
        style: 'destructive',
        onPress: async () => {
          const ok = await remove.run(p.id);
          if (ok) list.refresh();
          else Alert.alert(t('مش عارفين نحذف'), remove.error || t('حاول تاني'));
        },
      },
    ]);
  };

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>{t('الباقات والأسعار')}</Text>
        <Pressable style={s.back} onPress={() => navigation?.navigate?.('AddPlan')}>
          <Plus size={18} color={colors.accent} />
        </Pressable>
      </View>

      {list.loading && !rows.length ? (
        <SectionLoading label={t('بنجيب باقتك')} />
      ) : list.error && !rows.length ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : rows.length === 0 ? (
        <View style={{ marginTop: 16 }}>
          <EmptyState
            title={t('مفيش باقات لسه')}
            hint={t('اعمل باقتك الأولى عشان تظهر للمتدربين في الاستكشاف ويقدروا يشتركوا')}
            action={{ label: t('اعمل باقة'), onPress: () => navigation?.navigate?.('AddPlan') }}
          />
        </View>
      ) : (
        <View style={{ gap: 12, marginTop: 16 }}>
          {rows.map((p) => (
            <Card key={p.id}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={s.planTitle}>{p.name}</Text>
                    {p.active ? <Pill label={t('متاحة')} tone="success" /> : <Pill label={t('موقوفة')} tone="neutral" />}
                  </View>
                  <Text style={s.planMeta}>
                    {p.period} · {p.price.toLocaleString('en-US')} {t('ج.م')}
                  </Text>
                </View>
                <Pressable onPress={() => navigation?.navigate?.('AddPlan', { planId: p.id })} hitSlop={8}>
                  <Text style={s.edit}>{t('تعديل')}</Text>
                </Pressable>
              </View>

              {p.description ? <Text style={s.desc}>{p.description}</Text> : null}

              {p.features.length ? (
                <View style={s.features}>
                  {p.features.map((f) => (
                    <View key={f} style={s.feature}>
                      <Check size={12} color={colors.success} />
                      <Text style={s.featureText}>{f}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              <View style={s.foot}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Toggle on={p.active} onChange={() => toggleActive(p)} />
                  <Text style={s.footText}>{p.active ? t('ظاهرة للمتدربين') : t('مخفية')}</Text>
                </View>
                <Pressable onPress={() => confirmDelete(p)} hitSlop={8}>
                  <Text style={s.remove}>{t('حذف')}</Text>
                </Pressable>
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
  planTitle: { fontFamily: fonts.kufi, fontSize: size.h3 - 1, color: colors.text, textAlign: 'right' },
  planMeta: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 3 },
  edit: { fontFamily: fonts.medium, fontSize: size.tiny, color: colors.accent },
  remove: { fontFamily: fonts.medium, fontSize: size.tiny, color: colors.danger },
  desc: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 10, lineHeight: 19 },
  features: { gap: 7, marginTop: 12 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  featureText: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right' },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.lineSoft },
  footText: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim },
});
