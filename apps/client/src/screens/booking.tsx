import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, CalendarClock, Check } from 'lucide-react-native';
import { Btn, Card, Chip, Screen, Section } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { bookings as bookingsApi } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { t } from '../i18n';

type Availability = { weekly: { weekday: number; startTime: string; endTime: string }[]; slots: string[]; slotMinutes: number };

const dayLabel = (iso: string) =>
  new Date(iso).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'short' });

const timeLabel = (iso: string) =>
  new Date(iso).toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' });

export const BookingScreen: React.FC<any> = ({ navigation, route }) => {
  const captainId: string | undefined = route?.params?.captainId;
  const captainName: string = route?.params?.captainName ?? t('الكابتن');

  const availability = useApiResource<Availability>(
    () => (captainId ? (bookingsApi.availability(captainId) as unknown as Promise<Availability>) : Promise.resolve({ weekly: [], slots: [], slotMinutes: 60 })),
    { weekly: [], slots: [], slotMinutes: 60 },
    [captainId]
  );
  const create = useApiAction(bookingsApi.create);

  const slots = availability.data.slots || [];
  const byDay = useMemo(() => {
    const map = new Map<string, string[]>();
    slots.forEach((iso) => {
      const key = new Date(iso).toDateString();
      const list = map.get(key) || [];
      list.push(iso);
      map.set(key, list);
    });
    return Array.from(map.entries());
  }, [slots]);

  const [day, setDay] = useState<string | null>(null);
  const activeDay = day && byDay.some(([d]) => d === day) ? day : byDay[0]?.[0] ?? null;
  const times = byDay.find(([d]) => d === activeDay)?.[1] ?? [];

  const book = (iso: string) => {
    Alert.alert(t('تأكيد الحجز'), `${dayLabel(iso)} · ${timeLabel(iso)}`, [
      { text: t('رجوع'), style: 'cancel' },
      {
        text: t('احجز'),
        onPress: async () => {
          const res = await create.run({ captainId, startsAt: iso });
          if (res) {
            availability.refresh();
            Alert.alert(t('تم إرسال الطلب'), t('الكابتن هيأكد الحصة وهيوصلك إشعار'), [
              { text: t('تمام'), onPress: () => navigation?.navigate?.('Bookings') },
            ]);
          } else {
            Alert.alert(t('مش عارفين نحجز'), create.error || t('حاول تاني'));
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
        <Text style={s.title}>{t('احجز حصة')}</Text>
        <View style={{ width: 42 }} />
      </View>

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={s.icon}><CalendarClock size={18} color={colors.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.coach}>{captainName}</Text>
            <Text style={s.meta}>{t('الحصة')}{availability.data.slotMinutes || 60} {t('دقيقة')}</Text>
          </View>
          <Pressable onPress={() => navigation?.navigate?.('Bookings')}>
            <Text style={s.link}>{t('حجوزاتي')}</Text>
          </Pressable>
        </View>
      </Card>

      {availability.loading && !slots.length ? (
        <SectionLoading label={t('بنجيب المواعيد')} />
      ) : availability.error && !slots.length ? (
        <ErrorState message={availability.error} onRetry={availability.refresh} />
      ) : slots.length === 0 ? (
        <EmptyState title={t('مفيش مواعيد فاضية')} hint={t('الكابتن لسه مضبطش مواعيده أو كل المواعيد محجوزة. جرّب تاني بعدين أو كلّمه على الشات.')} />
      ) : (
        <>
          <Section title={t('اختار اليوم')} />
          <View style={s.chips}>
            {byDay.map(([d, list]) => (
              <Chip key={d} label={`${dayLabel(d)} (${list.length})`} active={activeDay === d} onPress={() => setDay(d)} />
            ))}
          </View>

          <Section title={t('اختار الميعاد')} />
          <View style={{ gap: 8 }}>
            {times.map((iso) => (
              <Card key={iso} onPress={() => book(iso)}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Check size={16} color={colors.mint} />
                  <Text style={s.slot}>{timeLabel(iso)}</Text>
                  <View style={{ flex: 1 }} />
                  <Text style={s.link}>{t('احجز')}</Text>
                </View>
              </Card>
            ))}
          </View>
          <Text style={s.note}>{t('الحجز متاح للمتدربين المشتركين مع الكابتن، والكابتن بيأكد الطلب.')}</Text>
        </>
      )}
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  icon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  coach: { fontFamily: fonts.kufi, fontSize: size.h3 - 2, color: colors.ink, textAlign: 'right' },
  meta: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 3 },
  link: { fontFamily: fonts.medium, fontSize: size.tiny, color: colors.primary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slot: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink },
  note: { fontFamily: fonts.body, fontSize: 10, color: colors.faint, textAlign: 'right', marginTop: 14, lineHeight: 18 },
});
