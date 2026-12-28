import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, ChevronLeft, Dumbbell, Utensils } from 'lucide-react-native';
import { Avatar, Card, Pill, Progress, Screen, Section, Spark } from '../components/ui';
import { todayWorkout, weightSeries } from '../data/mock';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';

const weeks = [
  { n: 1, title: 'الأساسيات', done: true },
  { n: 2, title: 'زيادة الحمل', done: true },
  { n: 3, title: 'تكثيف التمارين', done: false, current: true },
  { n: 4, title: 'أسبوع راحة', done: false },
];

export const ProgramScreen: React.FC<any> = ({ navigation }) => (
  <Screen>
    <View style={s.top}>
      <Pressable style={s.iconBtn} onPress={() => navigation?.goBack?.()}>
        <ArrowRight size={20} color={colors.ink2} />
      </Pressable>
      <Text style={s.title}>برنامجي</Text>
      <View style={{ width: 42 }} />
    </View>

    <Card style={{ marginTop: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Avatar name="أحمد سامي" size={42} />
        <View style={{ flex: 1 }}>
          <Text style={s.coachName}>أحمد سامي</Text>
          <Text style={s.coachMeta}>باقة التضخيم · 3 شهور</Text>
        </View>
        <Pill label="الأسبوع 3" tone="primary" />
      </View>
      <View style={{ marginTop: 14 }}>
        <Progress value={3 / 12} />
        <Text style={s.hint}>3 من 12 أسبوع · بيخلص بعد 46 يوم</Text>
      </View>
    </Card>

    <Section title="الأسابيع" />
    <View style={{ gap: 10 }}>
      {weeks.map((w) => (
        <Card key={w.n} style={w.current ? { borderWidth: 1.5, borderColor: colors.primary } : undefined}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={[s.weekNum, w.done && { backgroundColor: colors.mintSoft }, w.current && { backgroundColor: colors.primarySoft }]}>
              <Text style={[s.weekNumText, w.done && { color: colors.mint }, w.current && { color: colors.primary }]}>{w.n}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.weekTitle}>أسبوع {w.n} — {w.title}</Text>
              <Text style={s.weekMeta}>{w.done ? 'خلصت 4 تمارين' : w.current ? 'جاري دلوقتي · 2 من 5 خلصوا' : 'لسه ما بدأش'}</Text>
            </View>
            <ChevronLeft size={16} color={colors.faint} />
          </View>
        </Card>
      ))}
    </View>

    <Section title="متابعة الوزن" action="كل القياسات" onPress={() => navigation?.navigate?.('Progress')} />
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <View>
          <Text style={s.cardLabel}>آخر 7 قياسات</Text>
          <Text style={s.big}>78.2 <Text style={s.unit}>كجم</Text></Text>
        </View>
        <Pill label="-4.2 كجم" tone="mint" />
      </View>
      <View style={{ marginTop: 10 }}><Spark data={weightSeries} color={colors.primary} height={70} /></View>
    </Card>

    <Section title="المكملات والخطة" />
    <Card onPress={() => navigation?.navigate?.('MealPlan')}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={s.icon2}><Utensils size={17} color={colors.mint} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.rowTitle}>خطة الأكل</Text>
          <Text style={s.rowMeta}>2,360 كالوري · 165 جرام بروتين</Text>
        </View>
        <ChevronLeft size={16} color={colors.faint} />
      </View>
    </Card>
    <Card style={{ marginTop: 10 }} onPress={() => navigation?.navigate?.('Workout')}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={[s.icon2, { backgroundColor: colors.primarySoft }]}><Dumbbell size={17} color={colors.primary} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.rowTitle}>{todayWorkout.day}</Text>
          <Text style={s.rowMeta}>{todayWorkout.done} من {todayWorkout.total} تمارين</Text>
        </View>
        <ChevronLeft size={16} color={colors.faint} />
      </View>
    </Card>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  iconBtn: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.ink },
  coachName: { fontFamily: fonts.kufi, fontSize: size.h3 - 1, color: colors.ink, textAlign: 'right' },
  coachMeta: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 2 },
  hint: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 6 },
  weekNum: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.bgTint, alignItems: 'center', justifyContent: 'center' },
  weekNumText: { fontFamily: fonts.kufi, fontSize: 13, color: colors.ink2 },
  weekTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  weekMeta: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 2 },
  cardLabel: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right' },
  big: { fontFamily: fonts.display, fontSize: 24, color: colors.ink, textAlign: 'right', marginTop: 2 },
  unit: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  icon2: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.mintSoft, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  rowMeta: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 2 },
});
