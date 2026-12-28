import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, Check, Clock, Dumbbell, Play, Timer } from 'lucide-react-native';
import { Btn, Card, Pill, Progress, Screen, Section } from '../components/ui';
import { todayWorkout } from '../data/mock';
import { colors, fonts, gradients, radius, size, softShadow, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

export const WorkoutScreen: React.FC<any> = ({ navigation }) => (
  <Screen>
    <View style={s.top}>
      <Pressable style={s.iconBtn} onPress={() => navigation?.goBack?.()}>
        <ArrowRight size={20} color={colors.ink2} />
      </Pressable>
      <Text style={s.title}>تمرين النهاردة</Text>
      <View style={{ width: 42 }} />
    </View>

    <LinearGradient colors={gradients.hero as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
      <Text style={s.heroKicker}>{todayWorkout.week}</Text>
      <Text style={s.heroTitle}>{todayWorkout.day}</Text>
      <View style={s.heroMeta}>
        <View style={s.heroChip}><Clock size={13} color="#fff" /><Text style={s.heroChipText}>{todayWorkout.minutes} دقيقة</Text></View>
        <View style={s.heroChip}><Dumbbell size={13} color="#fff" /><Text style={s.heroChipText}>{todayWorkout.total} تمارين</Text></View>
      </View>
      <View style={{}}>
        <Progress value={todayWorkout.done / todayWorkout.total} tone="#fff" track="rgba(255,255,255,0.28)" height={8} />
        <Text style={s.heroProgress}>{todayWorkout.done} من {todayWorkout.total} خلصتهم</Text>
      </View>
    </LinearGradient>

    <Section title="تمارين اليوم" action="ابدأ التمرين" />
    <View style={{ gap: 10 }}>
      {todayWorkout.exercises.map((ex, i) => (
        <Card key={ex.id} onPress={() => notAvailable('تفاصيل التمرين')}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={[s.num, ex.done && { backgroundColor: colors.mintSoft }]}>
              {ex.done ? <Check size={16} color={colors.mint} /> : <Text style={s.numText}>{i + 1}</Text>}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.exName}>{ex.name}</Text>
              <Text style={s.exMeta}>{ex.sets} · {ex.muscle}</Text>
            </View>
            <Pill label={ex.done ? 'خلص' : 'لسه'} tone={ex.done ? 'mint' : 'neutral'} />
            <View style={s.play}><Play size={13} color={colors.primary} fill={colors.primary} /></View>
          </View>
        </Card>
      ))}
    </View>

    <Card style={{}}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={s.timerIcon}><Timer size={18} color={colors.amber} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.restTitle}>راحة بين المجموعات</Text>
          <Text style={s.restSub}>الكابتن حددها 90 ثانية</Text>
        </View>
        <Pill label="1:30" tone="amber" />
      </View>
    </Card>

    <View style={{}}>
      <Btn label="افتح مؤقت التمرين" variant="soft" onPress={() => notAvailable()} />
    </View>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  iconBtn: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.ink },
  hero: { borderRadius: radius.xl, padding: space.x5, marginTop: 16 },
  heroKicker: { fontFamily: fonts.medium, fontSize: size.tiny, color: 'rgba(255,255,255,0.85)', textAlign: 'right' },
  heroTitle: { fontFamily: fonts.display, fontSize: 22, color: '#fff', textAlign: 'right', marginTop: 6 },
  heroMeta: { flexDirection: 'row', gap: 8, marginTop: 12 },
  heroChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 28, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.18)' },
  heroChipText: { fontFamily: fonts.medium, fontSize: 10, color: '#fff' },
  heroProgress: { fontFamily: fonts.body, fontSize: 10, color: 'rgba(255,255,255,0.85)', textAlign: 'right', marginTop: 6 },
  num: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.bgTint, alignItems: 'center', justifyContent: 'center' },
  numText: { fontFamily: fonts.kufi, fontSize: 13, color: colors.ink2 },
  exName: { fontFamily: fonts.kufi, fontSize: size.h3 - 2, color: colors.ink, textAlign: 'right' },
  exMeta: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 3 },
  play: { width: 32, height: 32, borderRadius: 11, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  timerIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.amberSoft, alignItems: 'center', justifyContent: 'center' },
  restTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  restSub: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 2 },
});
