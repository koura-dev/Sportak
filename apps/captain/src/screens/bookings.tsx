import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, CalendarClock, Check, Clock, X } from 'lucide-react-native';
import { Btn, Card, Chip, Field, Pill, Screen, SectionTitle } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { bookings as bookingsApi, captains } from '../data/store';
import type { AvailabilitySlot, Booking } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

const DAYS = [t('الأحد'), t('الاثنين'), t('الثلاثاء'), t('الأربعاء'), t('الخميس'), t('الجمعة'), t('السبت')];

const statusPill = (status: Booking['status']) => {
  if (status === 'pending') return { label: t('محتاج تأكيد'), tone: 'warn' as const };
  if (status === 'confirmed' || status === 'scheduled') return { label: t('مؤكد'), tone: 'success' as const };
  if (status === 'cancelled') return { label: t('ملغي'), tone: 'danger' as const };
  if (status === 'completed') return { label: t('خلصت'), tone: 'neutral' as const };
  return { label: t('مفيش حضور'), tone: 'neutral' as const };
};

const when = (iso: string) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'short' })} · ${d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' })}`;
};

export const BookingsScreen: React.FC<any> = ({ navigation }) => {
  const [tab, setTab] = useState<'requests' | 'hours'>('requests');

  const mine = useApiResource<{ bookings: Booking[] }>(() => bookingsApi.list({ upcoming: true }) as Promise<{ bookings: Booking[] }>, { bookings: [] });
  const past = useApiResource<{ bookings: Booking[] }>(() => bookingsApi.list({ past: true }) as Promise<{ bookings: Booking[] }>, { bookings: [] });
  const me = useApiResource<{ user: { id: string } } | null>(() => captains.me() as any, null);
  const availability = useApiResource<{ weekly: AvailabilitySlot[]; slots: string[] }>(
    () => (me.data?.user?.id ? (bookingsApi.availability(me.data.user.id) as Promise<{ weekly: AvailabilitySlot[]; slots: string[] }>) : Promise.resolve({ weekly: [], slots: [] })),
    { weekly: [], slots: [] },
    [me.data?.user?.id]
  );

  const confirm = useApiAction(bookingsApi.confirm);
  const cancel = useApiAction(bookingsApi.cancel);
  const saveHours = useApiAction(bookingsApi.setAvailability);

  const [weekly, setWeekly] = useState<AvailabilitySlot[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [day, setDay] = useState(1);
  const [from, setFrom] = useState('17:00');
  const [to, setTo] = useState('21:00');

  useEffect(() => {
    if (hydrated || availability.loading) return;
    setWeekly(availability.data.weekly || []);
    setHydrated(true);
  }, [availability.data.weekly, availability.loading, hydrated]);

  const upcoming = mine.data.bookings || [];
  const history = past.data.bookings || [];
  const pending = upcoming.filter((b) => b.status === 'pending');

  const refreshAll = async () => {
    await Promise.all([mine.refresh(), past.refresh(), availability.refresh()]);
  };

  const doConfirm = async (id: string) => {
    const res = await confirm.run(id);
    if (res) refreshAll();
    else Alert.alert(t('مش عارفين نأكد'), confirm.error || t('حاول تاني'));
  };

  const doCancel = (id: string) => {
    Alert.alert(t('تلغي الحصة؟'), t('المتدرب هيوصله إشعار بالإلغاء'), [
      { text: t('رجوع'), style: 'cancel' },
      {
        text: t('إلغاء الحصة'),
        style: 'destructive',
        onPress: async () => {
          const res = await cancel.run(id);
          if (res) refreshAll();
          else Alert.alert(t('مش عارفين نلغي'), cancel.error || t('حاول تاني'));
        },
      },
    ]);
  };

  const addSlot = () => {
    if (!/^\d{2}:\d{2}$/.test(from) || !/^\d{2}:\d{2}$/.test(to) || to <= from) {
      Alert.alert(t('وقت غير صحيح'), t('اكتب الوقت بصيغة 18:00، والنهاية بعد البداية'));
      return;
    }
    setWeekly((prev) => [...prev, { weekday: day, startTime: from, endTime: to }]);
  };

  const save = async () => {
    const res = await saveHours.run(weekly);
    if (res) {
      availability.refresh();
      Alert.alert(t('تم'), t('مواعيدك اتحدثت والمتدربين هيشوفوها'));
    } else {
      Alert.alert(t('مش عارفين نحفظ'), saveHours.error || t('حاول تاني'));
    }
  };

  const grouped = useMemo(() => {
    const map = new Map<number, AvailabilitySlot[]>();
    weekly.forEach((s) => {
      const list = map.get(s.weekday) || [];
      list.push(s);
      map.set(s.weekday, list);
    });
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [weekly]);

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>{t('الحجوزات')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={s.tabs}>
        <Chip label={`${t('الحجوزات')}${pending.length ? ` (${pending.length})` : ''}`} active={tab === 'requests'} onPress={() => setTab('requests')} />
        <Chip label={t('مواعيدي')} active={tab === 'hours'} onPress={() => setTab('hours')} />
      </View>

      {tab === 'requests' ? (
        <>
          <SectionTitle title={t('الجاية')} action={`${upcoming.length}`} />
          {mine.loading && !upcoming.length ? (
            <SectionLoading label={t('بنجيب حجوزاتك')} />
          ) : mine.error && !upcoming.length ? (
            <ErrorState message={mine.error} onRetry={mine.refresh} />
          ) : upcoming.length === 0 ? (
            <EmptyState title={t('مفيش حجوزات جاية')} hint={t('اضبط مواعيدك من «مواعيدي» عشان المتدربين يقدروا يحجزوا')} action={{ label: t('اضبط مواعيدي'), onPress: () => setTab('hours') }} />
          ) : (
            <View style={{ gap: 10 }}>
              {upcoming.map((b) => {
                const pill = statusPill(b.status);
                return (
                  <Card key={b.id}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
                      <View style={s.icon}><CalendarClock size={17} color={colors.accent} /></View>
                      <View style={{ flex: 1 }}>
                        <Text style={s.name}>{b.traineeName || t('متدرب')}</Text>
                        <Text style={s.meta}>{when(b.scheduledAt)} · {b.durationMinutes} {t('دقيقة')}</Text>
                      </View>
                      <Pill label={pill.label} tone={pill.tone} />
                    </View>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                      {b.status === 'pending' ? (
                        <Btn label={t('أكد الحصة')} small style={{ flex: 1 }} icon={<Check size={15} color="#fff" />} onPress={() => doConfirm(b.id)} />
                      ) : null}
                      <Btn label={t('إلغاء')} small variant="ghost" style={{ flex: 1 }} onPress={() => doCancel(b.id)} />
                    </View>
                  </Card>
                );
              })}
            </View>
          )}

          <SectionTitle title={t('اللي فات')} />
          {history.length === 0 ? (
            <Text style={s.emptyNote}>{t('مفيش حصص فاتت لسه')}</Text>
          ) : (
            <Card padded={false} style={{ overflow: 'hidden' }}>
              {history.slice(0, 20).map((b, i) => {
                const pill = statusPill(b.status);
                return (
                  <View key={b.id} style={[s.row, i < Math.min(history.length, 20) - 1 && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.name}>{b.traineeName || t('متدرب')}</Text>
                      <Text style={s.meta}>{when(b.scheduledAt)}</Text>
                    </View>
                    <Pill label={pill.label} tone={pill.tone} />
                  </View>
                );
              })}
            </Card>
          )}
        </>
      ) : (
        <>
          <SectionTitle title={t('أيام وساعات الشغل')} />
          <Card>
            <Text style={s.hint}>{t('حدد الأيام والساعات اللي بتدرب فيها، والمتدربين هيشوفوا المواعيد الفاضية بس.')}</Text>
            <View style={s.pickerRow}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {DAYS.map((d, i) => (
                  <Chip key={d} label={d} active={day === i} onPress={() => setDay(i)} />
                ))}
              </ScrollView>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <View style={{ flex: 1 }}><Field label={t('من')} value={from} onChangeText={setFrom} placeholder="17:00" /></View>
              <View style={{ flex: 1 }}><Field label={t('لـ')} value={to} onChangeText={setTo} placeholder="21:00" /></View>
            </View>
            <View style={{ marginTop: 12 }}>
              <Btn label={t('ضيف الموعد')} small variant="soft" onPress={addSlot} />
            </View>
          </Card>

          <SectionTitle title={t('مواعيدك الحالية')} />
          {grouped.length === 0 ? (
            <EmptyState title={t('مفيش مواعيد')} hint={t('ضيف يوم وساعة عشان المتدربين يحجزوا')} />
          ) : (
            <View style={{ gap: 8 }}>
              {grouped.map(([weekday, slots]) => (
                <Card key={weekday}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Clock size={16} color={colors.textDim} />
                    <Text style={s.name}>{DAYS[weekday]}</Text>
                    <View style={{ flex: 1 }} />
                  </View>
                  <View style={{ gap: 8, marginTop: 10 }}>
                    {slots.map((slot, index) => (
                      <View key={`${slot.startTime}-${index}`} style={s.slotRow}>
                        <Text style={s.slotText}>{slot.startTime} — {slot.endTime}</Text>
                        <Pressable
                          hitSlop={8}
                          onPress={() => setWeekly((prev) => prev.filter((x) => !(x.weekday === slot.weekday && x.startTime === slot.startTime && x.endTime === slot.endTime)))}
                        >
                          <X size={15} color={colors.danger} />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                </Card>
              ))}
            </View>
          )}

          <View style={{ marginTop: 16 }}>
            <Btn label={saveHours.busy ? t('بنحفظ…') : t('احفظ مواعيدي')} full onPress={saveHours.busy ? undefined : save} />
          </View>

          {availability.data.slots?.length ? (
            <Text style={s.hint}>{t('عندك')}{availability.data.slots.length} {t('موعد فاضي في الأسبوعين الجايين.')}</Text>
          ) : null}
        </>
      )}
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text },
  tabs: { flexDirection: 'row', gap: 8, marginTop: 12, marginBottom: 4 },
  icon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  meta: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: space.x3 },
  hint: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', lineHeight: 20, marginTop: 8 },
  emptyNote: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textFaint, textAlign: 'right' },
  pickerRow: { marginTop: 12 },
  slotRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.sm, backgroundColor: colors.surfaceUp },
  slotText: { fontFamily: fonts.medium, fontSize: size.tiny, color: colors.text },
});
