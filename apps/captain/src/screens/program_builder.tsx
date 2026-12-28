import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Check, Copy, GripVertical, Plus, Trash2 } from 'lucide-react-native';
import { Avatar, Btn, Card, Chip, Pill, Screen, SectionTitle } from '../components/ui';
import { exercises, trainees } from '../data/mock';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

const days = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const steps = ['المتدرب', 'الأيام', 'التمارين', 'المراجعة'];

export const ProgramBuilderScreen: React.FC<any> = ({ navigation, route }) => {
  const tr = trainees.find((x) => x.id === route?.params?.traineeId) || trainees[0];
  const [activeDays, setActiveDays] = useState<string[]>(['السبت', 'الاثنين', 'الأربعاء']);
  const [day, setDay] = useState('السبت');
  const toggle = (d: string) => setActiveDays((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]));

  return (
    <Screen scroll bottomPad={130}>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>برنامج جديد</Text>
        <Pressable style={s.back} onPress={() => notAvailable()}>
          <Copy size={17} color={colors.textDim} />
        </Pressable>
      </View>

      <View style={s.steps}>
        {steps.map((st, i) => (
          <View key={st} style={s.stepItem}>
            <View style={[s.stepDot, i <= 1 && { backgroundColor: colors.accent, borderColor: colors.accent }]}>
              {i <= 1 ? <Check size={11} color="#fff" /> : <Text style={s.stepNum}>{i + 1}</Text>}
            </View>
            <Text style={[s.stepLabel, i <= 1 && { color: colors.text }]}>{st}</Text>
            {i < steps.length - 1 && <View style={[s.stepLine, i <= 0 && { backgroundColor: colors.accent }]} />}
          </View>
        ))}
      </View>

      <Card style={{}}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Avatar name={tr.name} size={42} />
          <View style={{ flex: 1 }}>
            <Text style={s.trName}>{tr.name}</Text>
            <Text style={s.trMeta}>{tr.goal} · {tr.plan}</Text>
          </View>
          <Pill label="تغيير" tone="accent" />
        </View>
      </Card>

      <SectionTitle title="أيام التمرين" action={`${activeDays.length} أيام`} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
        {days.map((d) => (
          <Chip
            key={d}
            label={d}
            active={day === d}
            onPress={() => {
              setDay(d);
              if (!activeDays.includes(d)) setActiveDays((p) => [...p, d]);
            }}
          />
        ))}
      </ScrollView>

      <SectionTitle title={`تمارين ${day}`} action="+ تمرين" onPress={() => navigation?.navigate?.('AddExercise')} />

      <Card padded={false} style={{ overflow: 'hidden', marginTop: 10 }}>
        {exercises.map((ex, i) => (
          <View key={ex.id} style={[s.exRow, i < exercises.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]}>
            <GripVertical size={16} color={colors.textFaint} />
            <View style={{ flex: 1 }}>
              <Text style={s.exName}>{ex.name}</Text>
              <Text style={s.exMeta}>{ex.sets} مجموعات × {ex.reps} تكرار · راحة {ex.rest}</Text>
            </View>
            <Pill label={ex.muscle} tone="neutral" />
            <Pressable hitSlop={8} onPress={() => notAvailable()}><Trash2 size={15} color={colors.textFaint} /></Pressable>
          </View>
        ))}
        <Pressable style={s.addRow} onPress={() => navigation?.navigate?.('AddExercise')}>
          <Plus size={16} color={colors.accent} />
          <Text style={s.addText}>أضف تمرين لليوم ده</Text>
        </Pressable>
      </Card>

      <Card style={{}}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text style={s.sumLabel}>إجمالي البرنامج</Text>
            <Text style={s.sumValue}>{activeDays.length} أيام · {activeDays.length * exercises.length} تمرين</Text>
          </View>
          <Pill label="≈ 45 دقيقة للحصة" tone="info" />
        </View>
      </Card>

      <View style={s.footer}>
        <Btn label="احفظ وابعت للمتدرب" onPress={() => navigation?.goBack?.()} />
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text },
  steps: { flexDirection: 'row', marginTop: 18, alignItems: 'center', justifyContent: 'space-between' },
  stepItem: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  stepDot: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surfaceUp, alignItems: 'center', justifyContent: 'center' },
  stepNum: { fontFamily: fonts.medium, fontSize: 10, color: colors.textFaint },
  stepLabel: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textFaint },
  stepLine: { flex: 1, height: 1, backgroundColor: colors.line, marginHorizontal: 4 },
  trName: { fontFamily: fonts.medium, fontSize: size.body, color: colors.text, textAlign: 'right' },
  trMeta: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 2 },
  chips: { gap: 8, paddingRight: 2, paddingVertical: 2 },
  chipsOld: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dayTabs: { flexDirection: 'row', gap: 8, marginTop: 4 },
  dayTab: { paddingHorizontal: 14, height: 32, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  dayTabActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  dayTabText: { fontFamily: fonts.medium, fontSize: size.tiny, color: colors.textDim },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  exName: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  exMeta: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textFaint, textAlign: 'right', marginTop: 2 },
  addRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.lineSoft },
  addText: { fontFamily: fonts.medium, fontSize: size.small, color: colors.accent },
  sumLabel: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right' },
  sumValue: { fontFamily: fonts.kufi, fontSize: size.small, color: colors.text, textAlign: 'right', marginTop: 3 },
  footer: { marginTop: 18 },
});
