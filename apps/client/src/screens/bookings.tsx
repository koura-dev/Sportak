import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, CalendarClock } from 'lucide-react-native';
import { Btn, Card, Pill, Screen, Section } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { bookings as bookingsApi } from '../data/store';
import type { Booking } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { t } from '../i18n';

const pill = (status: Booking['status']) => {
  if (status === 'pending') return { label: t('في انتظار تأكيد الكابتن'), tone: 'amber' as const };
  if (status === 'confirmed' || status === 'scheduled') return { label: t('مؤكدة'), tone: 'mint' as const };
  if (status === 'cancelled') return { label: t('ملغية'), tone: 'rose' as const };
  if (status === 'completed') return { label: t('خلصت'), tone: 'neutral' as const };
  return { label: t('مفيش حضور'), tone: 'neutral' as const };
};

const when = (iso: string) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'short' })} · ${d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' })}`;
};

export const BookingsScreen: React.FC<any> = ({ navigation }) => {
  const upcoming = useApiResource<{ bookings: Booking[] }>(() => bookingsApi.list({ upcoming: true }) as Promise<{ bookings: Booking[] }>, { bookings: [] });
  const past = useApiResource<{ bookings: Booking[] }>(() => bookingsApi.list({ past: true }) as Promise<{ bookings: Booking[] }>, { bookings: [] });
  const cancel = useApiAction(bookingsApi.cancel);

  const rows = upcoming.data.bookings || [];
  const history = past.data.bookings || [];

  const doCancel = (id: string) => {
    Alert.alert(t('تلغي الحصة؟'), t('الكابتن هيوصله إشعار بالإلغاء'), [
      { text: t('رجوع'), style: 'cancel' },
      {
        text: t('إلغاء'),
        style: 'destructive',
        onPress: async () => {
          const res = await cancel.run(id);
          if (res) {
            upcoming.refresh();
            past.refresh();
          } else {
            Alert.alert(t('مش عارفين نلغي'), cancel.error || t('حاول تاني'));
          }
        },
      },
    ]);
  };

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.ink2} />
        </Pressable>
        <Text style={s.title}>{t('حجوزاتي')}</Text>
        <View style={{ width: 42 }} />
      </View>

      <Section title={t('الجاية')} />
      {upcoming.loading && !rows.length ? (
        <SectionLoading label={t('بنجيب حجوزاتك')} />
      ) : upcoming.error && !rows.length ? (
        <ErrorState message={upcoming.error} onRetry={upcoming.refresh} />
      ) : rows.length === 0 ? (
        <EmptyState title={t('مفيش حجوزات جاية')} hint={t('افتح بروفايل كابتنك واحجز حصة من مواعيده')} action={{ label: t('استكشف الكباتن'), onPress: () => navigation?.navigate?.('Explore') }} />
      ) : (
        <View style={{ gap: 10 }}>
          {rows.map((b) => {
            const p = pill(b.status);
            return (
              <Card key={b.id}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
                  <View style={s.icon}><CalendarClock size={17} color={colors.primary} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.name}>{b.captainName || t('الكابتن')}</Text>
                    <Text style={s.meta}>{when(b.scheduledAt)} · {b.durationMinutes} {t('دقيقة')}</Text>
                  </View>
                  <Pill label={p.label} tone={p.tone} />
                </View>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                  <Btn label={t('كلّم الكابتن')} small variant="ghost" style={{ flex: 1 }} onPress={() => navigation?.navigate?.('Tabs', { screen: 'Chat' })} />
                  <Btn label={t('إلغاء الحصة')} small variant="ghost" style={{ flex: 1 }} onPress={() => doCancel(b.id)} />
                </View>
              </Card>
            );
          })}
        </View>
      )}

      <Section title={t('اللي فات')} />
      {history.length === 0 ? (
        <Text style={s.note}>{t('مفيش حصص فاتت لسه')}</Text>
      ) : (
        <Card padded={false} style={{ overflow: 'hidden' }}>
          {history.slice(0, 20).map((b, i) => {
            const p = pill(b.status);
            return (
              <View key={b.id} style={[s.row, i < Math.min(history.length, 20) - 1 && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]}>
                <View style={{ flex: 1 }}>
                  <Text style={s.name}>{b.captainName || t('الكابتن')}</Text>
                  <Text style={s.meta}>{when(b.scheduledAt)}</Text>
                </View>
                <Pill label={p.label} tone={p.tone} />
              </View>
            );
          })}
        </Card>
      )}
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  icon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: fonts.kufi, fontSize: size.h3 - 2, color: colors.ink, textAlign: 'right' },
  meta: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: space.x3 },
  note: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.faint, textAlign: 'right' },
});
