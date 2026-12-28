import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, CalendarCheck, ChevronLeft } from 'lucide-react-native';
import { Avatar, Btn, Card, Pill, Progress, Screen, Section } from '../components/ui';
import { subscriptions } from '../data/mock';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';

export const SubscriptionsScreen: React.FC<any> = ({ navigation }) => (
  <Screen>
    <View style={s.top}>
      <Pressable style={s.back} onPress={() => navigation?.goBack?.()}><ArrowRight size={20} color={colors.ink2} /></Pressable>
      <Text style={s.title}>اشتراكاتي</Text>
      <View style={{ width: 42 }} />
    </View>

    <View style={{ gap: 12, marginTop: 16 }}>
      {subscriptions.map((sub) => (
        <Card key={sub.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Avatar name={sub.coach} size={44} />
            <View style={{ flex: 1 }}>
              <Text style={s.coach}>{sub.coach}</Text>
              <Text style={s.plan}>{sub.plan}</Text>
            </View>
            <Pill label={sub.status} tone={sub.status === 'نشط' ? 'mint' : 'neutral'} />
          </View>
          <View style={{ marginTop: 14 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={s.meta}>{sub.end}</Text>
              <Text style={s.pct}>{Math.round(sub.progress * 100)}%</Text>
            </View>
            <Progress value={sub.progress} tone={sub.status === 'نشط' ? colors.primary : colors.faint} />
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            <Btn label="افتح البرنامج" small style={{ flex: 1 }} onPress={() => navigation?.navigate?.('Program')} icon={<CalendarCheck size={15} color="#fff" />} />
            <Btn label="التفاصيل" small variant="ghost" style={{ width: 100 }} onPress={() => navigation?.navigate?.('ChatThread', { chatId: 'c1' })} />
          </View>
        </Card>
      ))}
    </View>

    <Section title="مقترح ليك" />
    <Card onPress={() => navigation?.navigate?.('Explore')}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={s.icon}><CalendarCheck size={17} color={colors.primary} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.sugTitle}>كمّل مع كابتن جديد</Text>
          <Text style={s.sugMeta}>4 كباتن متاحين في نفس رياضتك</Text>
        </View>
        <ChevronLeft size={16} color={colors.faint} />
      </View>
    </Card>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.ink },
  coach: { fontFamily: fonts.kufi, fontSize: size.h3 - 1, color: colors.ink, textAlign: 'right' },
  plan: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 2 },
  meta: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted },
  pct: { fontFamily: fonts.bold, fontSize: 10.5, color: colors.primary },
  icon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  sugTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  sugMeta: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 2 },
});
