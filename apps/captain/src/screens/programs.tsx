import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, Copy, Dumbbell, Plus, Utensils } from 'lucide-react-native';
import { Btn, Card, Pill, Progress, Screen, SectionTitle } from '../components/ui';
import { templates, trainees } from '../data/mock';
import { colors, fonts, radius, size, space } from '../theme/tokens';

export const ProgramsScreen: React.FC<any> = ({ navigation }) => (
  <Screen scroll>
    <View style={s.head}>
      <View>
        <Text style={s.title}>البرامج</Text>
        <Text style={s.sub}>برامج التمرين والتغذية بتوع متدربينك</Text>
      </View>
      <Pressable style={s.iconBtn} onPress={() => navigation?.navigate?.('ProgramBuilder')}>
        <Plus size={19} color={colors.accent} />
      </Pressable>
    </View>

    <Card tone="accent" style={s.cta}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={s.ctaIcon}><Dumbbell size={20} color={colors.accent} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.ctaTitle}>ابني برنامج جديد</Text>
          <Text style={s.ctaSub}>من قالب جاهز أو من الصفر في دقايق</Text>
        </View>
        <ChevronLeft size={18} color={colors.accent} />
      </View>
    </Card>

    <SectionTitle title="برامج شغالة" action="الكل" />
    <View style={{ gap: 10 }}>
      {trainees.slice(0, 3).map((tr) => (
        <Card key={tr.id} onPress={() => navigation?.navigate?.('TraineeProfile', { traineeId: tr.id })}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={s.progIcon}><Dumbbell size={17} color={colors.info} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.progName}>{tr.plan}</Text>
              <Text style={s.progMeta}>{tr.name} · {tr.sessionsDone}/{tr.sessionsTotal} حصة</Text>
            </View>
            <Pill label={`${Math.round(tr.progress * 100)}%`} tone="neutral" />
          </View>
          <View style={{ marginTop: 11 }}><Progress value={tr.progress} tone={colors.info} /></View>
        </Card>
      ))}
    </View>

    <SectionTitle title="قوالب جاهزة" action="مكتبة القوالب" onPress={() => navigation?.navigate?.('Templates')} />
    <View style={{ gap: 10 }}>
      {templates.slice(0, 3).map((tp) => (
        <Card key={tp.id} onPress={() => navigation?.navigate?.('Templates')}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={s.tplIcon}><Copy size={16} color={colors.textDim} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.tplTitle}>{tp.title}</Text>
              <Text style={s.tplMeta}>{tp.days} أيام · {tp.exercises} تمرين · مستخدم {tp.uses} مرة</Text>
            </View>
            <ChevronLeft size={16} color={colors.textFaint} />
          </View>
        </Card>
      ))}
    </View>

    <SectionTitle title="خطط التغذية" />
    <Card onPress={() => navigation?.navigate?.('MealPlan')}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={[s.tplIcon, { backgroundColor: colors.successSoft }]}><Utensils size={16} color={colors.success} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.tplTitle}>خطط أكل المتدربين</Text>
          <Text style={s.tplMeta}>6 خطط شغالة · تعديل السعرات والوجبات</Text>
        </View>
        <ChevronLeft size={16} color={colors.textFaint} />
      </View>
    </Card>

    <View style={{ marginTop: 18 }}>
      <Btn label="أضف تمرين للمكتبة" variant="soft" onPress={() => navigation?.navigate?.('AddExercise')} />
    </View>
  </Screen>
);

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  title: { fontFamily: fonts.display, fontSize: 24, color: colors.text, textAlign: 'right' },
  sub: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 3 },
  iconBtn: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, borderColor: colors.accentLine, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  cta: { marginTop: 16 },
  ctaIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  ctaTitle: { fontFamily: fonts.kufi, fontSize: size.h3 - 1, color: colors.text, textAlign: 'right' },
  ctaSub: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 2 },
  progIcon: { width: 38, height: 38, borderRadius: 11, backgroundColor: colors.infoSoft, alignItems: 'center', justifyContent: 'center' },
  progName: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  progMeta: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textFaint, textAlign: 'right', marginTop: 2 },
  tplIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.surfaceUp, alignItems: 'center', justifyContent: 'center' },
  tplTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  tplMeta: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textFaint, textAlign: 'right', marginTop: 2 },
});
