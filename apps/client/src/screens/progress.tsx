import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Plus, TrendingDown } from 'lucide-react-native';
import { Btn, Card, Pill, Progress, Ring, Screen, Section, Spark } from '../components/ui';
import { me, weightSeries } from '../data/mock';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';

const logs = [
  { d: '28 ديسمبر', w: '78.2', note: 'زيادة بسيطة بعد الأسبوع الحر' },
  { d: '21 ديسمبر', w: '78.9', note: 'التزام كامل بالبرنامج' },
  { d: '14 ديسمبر', w: '79.4', note: 'خففت الكارديو شوية' },
  { d: '7 ديسمبر', w: '80.1', note: 'بداية الشهر' },
];

export const ProgressScreen: React.FC<any> = ({ navigation }) => (
  <Screen>
    <View style={s.top}>
      <Pressable style={s.back} onPress={() => navigation?.goBack?.()}><ArrowRight size={20} color={colors.ink2} /></Pressable>
      <Text style={s.title}>متابعتي</Text>
      <Pressable style={s.back} onPress={() => navigation?.navigate?.('LogMeasurement')}><Plus size={18} color={colors.primary} /></Pressable>
    </View>

    <Card style={{ marginTop: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View>
          <Text style={s.label}>الوزن الحالي</Text>
          <Text style={s.big}>{me.weight} <Text style={s.unit}>كجم</Text></Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
            <TrendingDown size={13} color={colors.mint} />
            <Text style={s.delta}>-4.2 كجم من أول الشهر</Text>
          </View>
        </View>
        <Ring size={74} stroke={7} value={0.6} color={colors.mint}>
          <Text style={s.ringValue}>60%</Text>
          <Text style={s.ringLabel}>من هدفك</Text>
        </Ring>
      </View>
      <View style={{ marginTop: 14 }}><Spark data={weightSeries} color={colors.primary} height={72} /></View>
    </Card>

    <Section title="التزامك هذا الأسبوع" />
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
        <Text style={s.label}>{me.sessionsThisWeek} من {me.sessionsGoal} حصص</Text>
        <Text style={s.pct}>{Math.round((me.sessionsThisWeek / me.sessionsGoal) * 100)}%</Text>
      </View>
      <Progress value={me.sessionsThisWeek / me.sessionsGoal} />
      <View style={s.weekRow}>
        {['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].map((d, i) => (
          <View key={i} style={{ alignItems: 'center', gap: 6 }}>
            <View style={[s.dayDot, i < 5 && { backgroundColor: colors.primarySoft, borderColor: colors.primary }]} />
            <Text style={s.dayLabel}>{d}</Text>
          </View>
        ))}
      </View>
    </Card>

    <Section title="سجل القياسات" action="سجّل قياس" onPress={() => navigation?.navigate?.('LogMeasurement')} />
    <Card padded={false} style={{ overflow: 'hidden' }}>
      {logs.map((l, i) => (
        <View key={l.d} style={[s.logRow, i < logs.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]}>
          <View style={{ width: 82 }}>
            <Text style={s.logDate}>{l.d}</Text>
            <Text style={s.logNote}>{l.note}</Text>
          </View>
          <View style={{ flex: 1, alignItems: 'flex-start' }}>
            <Text style={s.logWeight}>{l.w} كجم</Text>
          </View>
          {i === 0 ? <Pill label="الأحدث" tone="primary" /> : null}
        </View>
      ))}
    </Card>

    <View style={{ marginTop: 16 }}>
      <Btn label="أضف قياس جديد" variant="soft" onPress={() => navigation?.navigate?.('LogMeasurement')} icon={<Plus size={17} color={colors.primary} />} />
    </View>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.ink },
  label: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right' },
  big: { fontFamily: fonts.display, fontSize: 30, color: colors.ink, textAlign: 'right', marginTop: 2 },
  unit: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  delta: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.mint },
  ringValue: { fontFamily: fonts.display, fontSize: 16, color: colors.ink },
  ringLabel: { fontFamily: fonts.body, fontSize: 9, color: colors.muted },
  pct: { fontFamily: fonts.bold, fontSize: 11, color: colors.primary },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 },
  dayDot: { width: 26, height: 26, borderRadius: 9, backgroundColor: colors.lineSoft, borderWidth: 1, borderColor: colors.lineSoft },
  dayLabel: { fontFamily: fonts.body, fontSize: 9.5, color: colors.muted },
  logRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  logDate: { fontFamily: fonts.medium, fontSize: 11, color: colors.ink, textAlign: 'right' },
  logNote: { fontFamily: fonts.body, fontSize: 9.5, color: colors.muted, textAlign: 'right', marginTop: 2 },
  logWeight: { fontFamily: fonts.kufi, fontSize: 13, color: colors.ink },
});
