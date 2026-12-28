import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, Search, SlidersHorizontal } from 'lucide-react-native';
import { Avatar, Card, Chip, Field, Pill, Progress, Screen } from '../components/ui';
import { trainees } from '../data/mock';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

const filters = ['الكل', 'نشط', 'بينتهي قريب', 'متوقف'];

const statusMap: Record<string, { label: string; tone: 'success' | 'warn' | 'neutral' }> = {
  active: { label: 'نشط', tone: 'success' },
  expiring: { label: 'بينتهي بعد 3 أيام', tone: 'warn' },
  paused: { label: 'متوقف', tone: 'neutral' },
};

export const TraineesScreen: React.FC<any> = ({ navigation }) => {
  const [filter, setFilter] = useState('الكل');
  const list = trainees.filter((tr) =>
    filter === 'الكل' ? true : filter === 'نشط' ? tr.status === 'active' : filter === 'بينتهي قريب' ? tr.status === 'expiring' : tr.status === 'paused'
  );

  return (
    <Screen scroll>
      <View style={s.head}>
        <View>
          <Text style={s.title}>متدربيني</Text>
          <Text style={s.sub}>{trainees.length} متدرب · 4 نشطين النهاردة</Text>
        </View>
        <Pressable style={s.iconBtn} onPress={() => notAvailable()}>
          <SlidersHorizontal size={18} color={colors.textDim} />
        </Pressable>
      </View>

      <View style={{}}>
        <Field placeholder="ابحث باسم المتدرب أو الباقة" icon={<Search size={18} color={colors.textFaint} />} />
      </View>

      <View style={s.chips}>
        {filters.map((f) => (
          <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
        ))}
      </View>

      <View style={{ gap: 10, marginTop: 16 }}>
        {list.map((tr) => (
          <Card key={tr.id} onPress={() => navigation?.navigate?.('TraineeProfile', { traineeId: tr.id })}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
              <Avatar name={tr.name} size={44} online={tr.status === 'active'} />
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{tr.name}</Text>
                <Text style={s.meta}>{tr.goal} · {tr.plan}</Text>
              </View>
              <Pill label={statusMap[tr.status].label} tone={statusMap[tr.status].tone} />
            </View>

            <View style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={s.progressLabel}>تقدم البرنامج</Text>
                <Text style={s.progressValue}>{Math.round(tr.progress * 100)}%</Text>
              </View>
              <Progress value={tr.progress} />
            </View>

            <View style={s.footRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={s.dot} />
                <Text style={s.footText}>{tr.nextSession}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                <Text style={s.footText}>{tr.lastSeen}</Text>
                <ChevronLeft size={15} color={colors.textFaint} />
              </View>
            </View>
          </Card>
        ))}
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  title: { fontFamily: fonts.display, fontSize: 24, color: colors.text, textAlign: 'right' },
  sub: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 3 },
  iconBtn: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' },
  name: { fontFamily: fonts.medium, fontSize: size.body, color: colors.text, textAlign: 'right' },
  meta: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 2 },
  progressLabel: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim },
  progressValue: { fontFamily: fonts.kufi, fontSize: size.tiny, color: colors.text },
  footRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 11, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.lineSoft },
  footText: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textFaint },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.accent },
});
