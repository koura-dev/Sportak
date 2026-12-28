import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Dumbbell, MessageSquare, Phone, Target, TrendingUp } from 'lucide-react-native';
import { Avatar, Bars, Btn, Card, Pill, Progress, Screen, SectionTitle, t } from '../components/ui';
import { measurements, trainees, weightSeries } from '../data/mock';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

export const TraineeProfileScreen: React.FC<any> = ({ navigation, route }) => {
  const tr = trainees.find((x) => x.id === route?.params?.traineeId) || trainees[0];

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.topTitle}>ملف المتدرب</Text>
        <Pressable style={s.back} onPress={() => notAvailable()}>
          <Phone size={18} color={colors.textDim} />
        </Pressable>
      </View>

      <Card style={s.hero}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar name={tr.name} size={58} online />
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{tr.name}</Text>
            <Text style={s.meta}>{tr.age} سنة · {tr.height} سم · بدأ {tr.joined}</Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 7 }}>
              <Pill label={tr.goal} tone="accent" />
              <Pill label={tr.plan} tone="neutral" />
            </View>
          </View>
        </View>

        <View style={s.statsRow}>
          {[
            { label: 'الوزن الحالي', value: `${tr.weight} كجم` },
            { label: 'الهدف', value: `${tr.target} كجم` },
            { label: 'الالتزام', value: `${Math.round(tr.adherence * 100)}%` },
          ].map((x) => (
            <View key={x.label} style={s.stat}>
              <Text style={s.statLabel}>{x.label}</Text>
              <Text style={s.statValue}>{x.value}</Text>
            </View>
          ))}
        </View>
      </Card>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        <Btn label="محادثة" variant="soft" style={{ flex: 1 }} icon={<MessageSquare size={17} color={colors.text} />} onPress={() => navigation?.navigate?.('ChatThread', { chatId: 'c1' })} />
        <Btn label="البرنامج" style={{ flex: 1 }} icon={<Dumbbell size={17} color="#fff" />} onPress={() => navigation?.navigate?.('ProgramBuilder', { traineeId: tr.id })} />
      </View>

      <SectionTitle title="تقدم الوزن" action="كل القياسات" onPress={() => navigation?.navigate?.('TraineeProgress', { traineeId: tr.id })} />
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <View>
            <Text style={s.cardLabel}>آخر 7 قياسات</Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
              <Text style={s.bigValue}>{weightSeries[weightSeries.length - 1]}</Text>
              <Text style={s.unit}>كجم</Text>
              <Pill label="+4.0" tone="success" />
            </View>
          </View>
          <TrendingUp size={18} color={colors.success} />
        </View>
        <View style={{}}>
          <Bars data={weightSeries} tone={colors.success} height={54} />
        </View>
      </Card>

      <SectionTitle title="القياسات" />
      <View style={s.grid}>
        {measurements.map((m) => (
          <View key={m.label} style={s.cell}>
            <Text style={s.cellLabel}>{m.label}</Text>
            <Text style={s.cellValue}>{m.value}</Text>
            <Text style={[s.cellDelta, { color: m.delta.startsWith('-') ? colors.success : colors.accent }]}>{m.delta}</Text>
          </View>
        ))}
      </View>

      <SectionTitle title="البرنامج الحالي" action="تعديل" onPress={() => navigation?.navigate?.('ProgramBuilder', { traineeId: tr.id })} />
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={s.progIcon}><Target size={18} color={colors.accent} /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.progTitle}>{tr.plan}</Text>
            <Text style={s.progMeta}>{tr.sessionsDone} من {tr.sessionsTotal} حصة · 4 أيام في الأسبوع</Text>
          </View>
        </View>
        <View style={{ gap: 6 }}>
          <Progress value={tr.sessionsDone / tr.sessionsTotal} />
          <Text style={[t.dim, { fontSize: 10.5 }]}>آخر تحديث للبرنامج: الأحد الماضي</Text>
        </View>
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
  stat: { flex: 1, backgroundColor: colors.surfaceDown, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.lineSoft, padding: 10, alignItems: 'center' },
  statLabel: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint },
  statValue: { fontFamily: fonts.kufi, fontSize: 13.5, color: colors.text, marginTop: 4 },
  cardLabel: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right' },
  bigValue: { fontFamily: fonts.display, fontSize: 24, color: colors.text, marginTop: 4 },
  unit: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: '47.5%', flexGrow: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 12 },
  cellLabel: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textFaint, textAlign: 'right' },
  cellValue: { fontFamily: fonts.kufi, fontSize: 15, color: colors.text, textAlign: 'right', marginTop: 5 },
  cellDelta: { fontFamily: fonts.medium, fontSize: 10.5, textAlign: 'right', marginTop: 2 },
  progIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  progTitle: { fontFamily: fonts.medium, fontSize: size.body, color: colors.text, textAlign: 'right' },
  progMeta: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 2 },
});
