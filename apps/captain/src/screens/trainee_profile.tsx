import React, { useMemo } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Dumbbell, MessageSquare, Phone, Target, TrendingUp } from 'lucide-react-native';
import { Avatar, Bars, Btn, Card, Pill, Screen, SectionTitle } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { captains, chat, progress as progressApi } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

type Trainee = {
  id: string;
  name: string;
  goal: string | null;
  phone: string | null;
  email: string | null;
  sport: string | null;
  level: string | null;
  age: number | null;
  planName: string;
  status: 'pending' | 'active' | 'expired' | 'cancelled' | 'rejected';
  price: number;
  period: string;
  endDate: string | null;
  nextSession: string | null;
  latestMeasurement: { weight: number | null; body_fat: number | null; logged_at: string } | null;
};

type Measurement = {
  id: string;
  weight: number | null;
  bodyFat: number | null;
  chest: number | null;
  waist: number | null;
  arms: number | null;
  thighs: number | null;
  loggedAt: string;
};

export const TraineeProfileScreen: React.FC<any> = ({ navigation, route }) => {
  const traineeId: string = route?.params?.traineeId ?? '';

  const list = useApiResource<{ trainees: Trainee[] }>(() => captains.trainees() as Promise<{ trainees: Trainee[] }>, { trainees: [] });
  const history = useApiResource<{ measurements: Measurement[] }>(
    () => (traineeId ? (progressApi.list(traineeId) as Promise<{ measurements: Measurement[] }>) : Promise.resolve({ measurements: [] })),
    { measurements: [] },
    [traineeId]
  );
  const openChat = useApiAction(chat.openWith);

  const trainee = (list.data.trainees || []).find((tr) => tr.id === traineeId) || null;
  const measurements = history.data.measurements || [];

  const weights = useMemo(
    () => measurements.map((m) => m.weight).filter((w): w is number => typeof w === 'number').slice(0, 12).reverse(),
    [measurements]
  );
  const latest = measurements[0] || null;
  const weightNow = latest?.weight ?? trainee?.latestMeasurement?.weight ?? null;
  const bodyFat = latest?.bodyFat ?? trainee?.latestMeasurement?.body_fat ?? null;

  const daysLeft = trainee?.endDate ? Math.max(Math.ceil((new Date(trainee.endDate).getTime() - Date.now()) / 86400000), 0) : null;
  const delta = weights.length >= 2 ? Math.round((weights[weights.length - 1] - weights[0]) * 10) / 10 : null;

  const message = async () => {
    if (!trainee) return;
    const res = await openChat.run(trainee.id);
    if (res) navigation?.navigate?.('ChatThread', { chatId: res.conversationId, name: trainee.name, peerId: trainee.id });
    else Alert.alert(t('مش عارفين نفتح الشات'), openChat.error || t('حاول تاني'));
  };

  const call = () => {
    if (!trainee?.phone) {
      Alert.alert(t('مفيش رقم'), t('المتدرب مسجلش رقم موبايل'));
      return;
    }
    Linking.openURL(`tel:${trainee.phone}`).catch(() => Alert.alert('مش قادرين نفتح الاتصال'));
  };

  if (list.loading && !trainee) return <Screen><SectionLoading label={t('بنجيب بيانات المتدرب')} /></Screen>;
  if (list.error && !trainee) return <Screen><ErrorState message={list.error} onRetry={list.refresh} /></Screen>;
  if (!trainee) return <Screen><EmptyState title={t('المتدرب مش موجود')} hint={t('ممكن يكون مش من متدربينك')} /></Screen>;

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.topTitle}>{t('ملف المتدرب')}</Text>
        <Pressable style={s.back} onPress={call}>
          <Phone size={18} color={colors.textDim} />
        </Pressable>
      </View>

      <Card style={s.hero}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar name={trainee.name} size={58} online={trainee.status === 'active'} />
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{trainee.name}</Text>
            <Text style={s.meta}>
              {[trainee.age ? `${trainee.age} ${t("سنة")}` : null, trainee.level, trainee.sport].filter(Boolean).join(' · ') || t('مفيش بيانات إضافية')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 7, flexWrap: 'wrap' }}>
              {trainee.goal ? <Pill label={trainee.goal} tone="accent" /> : null}
              <Pill label={trainee.planName} tone="neutral" />
            </View>
          </View>
        </View>

        <View style={s.statsRow}>
          {[
            { label: t('الوزن الحالي'), value: weightNow ? `${weightNow} ${t("كجم")}` : '—' },
            { label: t('دهون الجسم'), value: bodyFat ? `${bodyFat}%` : '—' },
            { label: t('فاضل'), value: daysLeft !== null ? `${daysLeft} ${t("يوم")}` : '—' },
          ].map((x) => (
            <View key={x.label} style={s.stat}>
              <Text style={s.statLabel}>{x.label}</Text>
              <Text style={s.statValue}>{x.value}</Text>
            </View>
          ))}
        </View>
      </Card>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        <Btn label={t('محادثة')} variant="soft" style={{ flex: 1 }} icon={<MessageSquare size={17} color={colors.text} />} onPress={message} />
        <Btn
          label={t('البرنامج')}
          style={{ flex: 1 }}
          icon={<Dumbbell size={17} color="#fff" />}
          onPress={() => navigation?.navigate?.('ProgramBuilder', { traineeId: trainee.id })}
        />
      </View>

      <SectionTitle
        title={t('تقدم الوزن')}
        action={t('كل القياسات')}
        onPress={() => navigation?.navigate?.('TraineeProgress', { traineeId: trainee.id })}
      />
      {history.loading && !measurements.length ? (
        <SectionLoading />
      ) : history.error && !measurements.length ? (
        <ErrorState message={history.error} onRetry={history.refresh} />
      ) : weights.length === 0 ? (
        <EmptyState title={t('مفيش قياسات لسه')} hint={t('سجل أول قياس للمتدرب من زرار كل القياسات')} action={{ label: "سجل قياس", onPress: () => navigation?.navigate?.("TraineeProgress", { traineeId: trainee.id }) }} />
      ) : (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <View>
              <Text style={s.cardLabel}>{t('آخر')}{weights.length} {t('قياس')}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
                <Text style={s.bigValue}>{weights[weights.length - 1]}</Text>
                <Text style={s.unit}>{t('كجم')}</Text>
                {delta !== null ? <Pill label={`${delta > 0 ? '+' : ''}${delta}`} tone={delta <= 0 ? 'success' : 'warn'} /> : null}
              </View>
            </View>
            <TrendingUp size={18} color={colors.success} />
          </View>
          <View style={{ marginTop: 10 }}>
            <Bars data={weights} tone={colors.success} height={54} />
          </View>
        </Card>
      )}

      {latest ? (
        <>
          <SectionTitle title={t('آخر قياس')} />
          <View style={s.grid}>
            {[
              { label: t('الصدر'), value: latest.chest },
              { label: t('الوسط'), value: latest.waist },
              { label: t('الذراع'), value: latest.arms },
              { label: t('الفخذ'), value: latest.thighs },
            ].map((m) => (
              <View key={m.label} style={s.cell}>
                <Text style={s.cellLabel}>{m.label}</Text>
                <Text style={s.cellValue}>{m.value ? `${m.value}` : '—'}</Text>
              </View>
            ))}
          </View>
          <Text style={s.note}>{t('آخر تسجيل:')}{new Date(latest.loggedAt).toLocaleDateString('ar-EG')}</Text>
        </>
      ) : null}

      <SectionTitle title={t('الاشتراك')} />
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={s.progIcon}><Target size={18} color={colors.accent} /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.progTitle}>{trainee.planName}</Text>
            <Text style={s.progMeta}>
              {trainee.price.toLocaleString('en-US')} {t('ج.م')}/ {trainee.period}
              {trainee.endDate ? ` ${t("· بينتهي")} ${new Date(trainee.endDate).toLocaleDateString('ar-EG')}` : ''}
            </Text>
          </View>
          <Pill
            label={trainee.status === 'active' ? t('نشط') : trainee.status === 'pending' ? t('طلب') : t('منتهي')}
            tone={trainee.status === 'active' ? 'success' : trainee.status === 'pending' ? 'warn' : 'neutral'}
          />
        </View>
        {trainee.nextSession ? (
          <Text style={s.note}>{t('الحصة الجاية:')}{new Date(trainee.nextSession).toLocaleString('ar-EG')}</Text>
        ) : (
          <Text style={s.note}>{t('مفيش حصة محجوزة جاية')}</Text>
        )}
      </Card>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  topTitle: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text },
  hero: { marginTop: 16, backgroundColor: colors.surface },
  name: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text, textAlign: 'right' },
  meta: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 3 },
  statsRow: { flexDirection: 'row', gap: 8, marginTop: 16 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.sm, backgroundColor: colors.surfaceUp },
  statLabel: { fontFamily: fonts.body, fontSize: 9.5, color: colors.textFaint, textAlign: 'center' },
  statValue: { fontFamily: fonts.kufi, fontSize: size.small, color: colors.text, marginTop: 4 },
  cardLabel: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right' },
  bigValue: { fontFamily: fonts.display, fontSize: 26, color: colors.text },
  unit: { fontFamily: fonts.body, fontSize: 11, color: colors.textDim },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: '48%', padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  cellLabel: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint, textAlign: 'right' },
  cellValue: { fontFamily: fonts.kufi, fontSize: size.small, color: colors.text, textAlign: 'right', marginTop: 4 },
  note: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint, textAlign: 'right', marginTop: 10 },
  progIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  progTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  progMeta: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 3 },
});
