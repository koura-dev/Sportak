import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, Info } from 'lucide-react-native';
import { Btn, Card, Pill, Screen, SectionTitle, StatTile } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { subscriptions } from '../data/store';
import { useApiResource } from '../data/useApi';
import { colors, fonts, gradients, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';
import { t } from '../i18n';

type Sub = {
  id: string;
  traineeName?: string;
  planName?: string;
  price: number;
  period: string;
  status: 'pending' | 'active' | 'expired' | 'cancelled' | 'rejected';
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  paymentMethod: string | null;
};

const statusPill = (st: Sub['status']): { label: string; tone: 'success' | 'warn' | 'neutral' | 'danger' } => {
  if (st === 'active') return { label: t('مدفوع'), tone: 'success' };
  if (st === 'pending') return { label: t('في انتظار التحصيل'), tone: 'warn' };
  if (st === 'expired') return { label: t('منتهي'), tone: 'neutral' };
  return { label: t('ملغي'), tone: 'danger' };
};

export const EarningsScreen: React.FC<any> = ({ navigation }) => {
  const list = useApiResource<{ subscriptions: Sub[] }>(() => subscriptions.list() as Promise<{ subscriptions: Sub[] }>, {
    subscriptions: [],
  });

  const rows = list.data.subscriptions || [];

  const totals = useMemo(() => {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const paid = rows.filter((r) => r.status === 'active');
    const pending = rows.filter((r) => r.status === 'pending');
    const thisMonth = paid
      .filter((r) => (r.startDate ? new Date(r.startDate) >= monthStart : false))
      .reduce((n, r) => n + r.price, 0);
    const collected = paid.reduce((n, r) => n + r.price, 0);
    const waiting = pending.reduce((n, r) => n + r.price, 0);
    return { thisMonth, collected, waiting, activeCount: paid.length, pendingCount: pending.length };
  }, [rows]);

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>{t('الأرباح')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <LinearGradient colors={gradients.hero as any} style={s.hero}>
        <Text style={s.heroLabel}>{t('محصّل من الاشتراكات الشغالة')}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Text style={s.heroValue}>{totals.collected.toLocaleString('en-US')}</Text>
          <Text style={s.heroCur}>{t('ج.م')}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
          <Btn label={t('اسحب على فودافون كاش')} small style={{ flex: 1 }} onPress={() => notAvailable(t('السحب'))} />
          <Btn label={t('إنستاباي')} small variant="ghost" style={{ flex: 1 }} onPress={() => notAvailable(t('السحب'))} />
        </View>
        <View style={s.heroFoot}>
          <Info size={13} color={colors.textFaint} />
          <Text style={s.heroFootText}>{t('الفلوس بتتحول على محفظتك انت مباشرة من المتدرب، سبورتك مش بتاخد نسبة دلوقتي')}</Text>
        </View>
      </LinearGradient>

      <View style={s.stats}>
        <StatTile label={t('اشتراكات الشهر')} value={totals.thisMonth.toLocaleString('en-US')} hint={`${totals.activeCount} ${t("اشتراك شغال")}`} />
        <StatTile label={t('في انتظار التحصيل')} value={totals.waiting.toLocaleString('en-US')} hint={`${totals.pendingCount} ${t("طلب")}`} hintTone={colors.warn} />
      </View>

      <SectionTitle title={t('الاشتراكات')} />
      {list.loading && !rows.length ? (
        <SectionLoading label={t('بنجيب الاشتراكات')} />
      ) : list.error && !rows.length ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : rows.length === 0 ? (
        <EmptyState title={t('مفيش اشتراكات لسه')} hint={t('أول ما تقبل طلب متدرب، اشتراكه هيظهر هنا بالفلوس اللي دفعها')} />
      ) : (
        <Card padded={false} style={{ overflow: 'hidden' }}>
          {rows.map((r, i) => {
            const pill = statusPill(r.status);
            return (
              <View key={r.id} style={[s.row, i < rows.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]}>
                <View style={{ flex: 1 }}>
                  <Text style={s.rowName}>{r.traineeName || t('متدرب')}</Text>
                  <Text style={s.rowMeta}>
                    {r.planName || t('باقة')} · {new Date(r.startDate || r.createdAt).toLocaleDateString('ar-EG')}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-start', gap: 6 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
                    <Text style={s.rowPrice}>{r.price.toLocaleString('en-US')}</Text>
                    <Text style={s.rowCur}>{t('ج.م')}</Text>
                  </View>
                  <Pill label={pill.label} tone={pill.tone} />
                </View>
              </View>
            );
          })}
        </Card>
      )}
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text },
  hero: { marginTop: 14, borderRadius: radius.xl, padding: space.x4, borderWidth: 1, borderColor: colors.line },
  heroLabel: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right' },
  heroValue: { fontFamily: fonts.display, fontSize: 30, color: colors.text, lineHeight: 42 },
  heroCur: { fontFamily: fonts.medium, fontSize: size.small, color: colors.textDim, marginBottom: 7 },
  heroFoot: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  heroFootText: { fontFamily: fonts.body, fontSize: 9.5, color: colors.textFaint, flex: 1, textAlign: 'right', lineHeight: 18 },
  stats: { flexDirection: 'row', gap: 10, marginTop: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: space.x3 },
  rowName: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  rowMeta: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 3 },
  rowPrice: { fontFamily: fonts.kufi, fontSize: size.body, color: colors.text },
  rowCur: { fontFamily: fonts.medium, fontSize: 10, color: colors.dim },
});
