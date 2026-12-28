import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Download, TrendingDown } from 'lucide-react-native';
import { Bars, Btn, Card, Pill, Ring, Screen, SectionTitle, t } from '../components/ui';
import { measurements, trainees, weightSeries } from '../data/mock';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

export const TraineeProgressScreen: React.FC<any> = ({ navigation, route }) => {
  const tr = trainees.find((x) => x.id === route?.params?.traineeId) || trainees[0];
  const history = [
    { d: '28 ديسمبر', w: '78.2', fat: '16.4%', note: 'زيادة عضل ملحوظة' },
    { d: '21 ديسمبر', w: '77.4', fat: '16.9%', note: 'التزام كامل' },
    { d: '14 ديسمبر', w: '76.8', fat: '17.2%', note: 'تأخر تمرينين' },
    { d: '7 ديسمبر', w: '76.1', fat: '17.6%', note: 'بداية الشهر' },
  ];

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>متابعة {tr.name.split(' ')[0]}</Text>
        <Pressable style={s.back} onPress={() => notAvailable()}>
          <Download size={17} color={colors.textDim} />
        </Pressable>
      </View>

      <Card style={{}}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text style={s.label}>الوزن الحالي</Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
              <Text style={s.big}>{weightSeries[weightSeries.length - 1]}</Text>
              <Text style={s.unit}>كجم</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
              <TrendingDown size={13} color={colors.success} />
              <Text style={s.delta}>-1.4 كجم من بداية الشهر</Text>
            </View>
          </View>
          <Ring size={72} stroke={7} value={tr.adherence} color={colors.success}>
            <Text style={s.ringValue}>{Math.round(tr.adherence * 100)}%</Text>
            <Text style={s.ringLabel}>التزام</Text>
          </Ring>
        </View>
        <View style={{}}>
          <Bars data={weightSeries} tone={colors.success} height={60} />
        </View>
      </Card>

      <SectionTitle title="آخر القياسات" action="سجّل قياس" />
      <View style={s.grid}>
        {measurements.map((m) => (
          <View key={m.label} style={s.cell}>
            <Text style={s.cellLabel}>{m.label}</Text>
            <Text style={s.cellValue}>{m.value}</Text>
          </View>
        ))}
      </View>

      <SectionTitle title="سجل القياسات" />
      <Card padded={false} style={{ overflow: 'hidden' }}>
        {history.map((h, i) => (
          <View key={h.d} style={[s.row, i < history.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]}>
            <View style={{ width: 78 }}>
              <Text style={s.rowDate}>{h.d}</Text>
              <Text style={s.rowNote}>{h.note}</Text>
            </View>
            <View style={{ flex: 1, alignItems: 'flex-start' }}>
              <Text style={s.rowVal}>{h.w} كجم</Text>
              <Text style={s.rowFat}>دهون {h.fat}</Text>
            </View>
            <Pill label={i === 0 ? 'الأحدث' : 'مؤكد'} tone={i === 0 ? 'accent' : 'neutral'} />
          </View>
        ))}
      </Card>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Btn label="ابعت تقرير للمتدرب" variant="soft" style={{ flex: 1 }} onPress={() => notAvailable()} />
        <Btn label="عدّل البرنامج" style={{ flex: 1 }} onPress={() => navigation?.navigate?.('ProgramBuilder', { traineeId: tr.id })} />
      </View>
      <Text style={[t.dim, { fontSize: 10.5, marginTop: 12, textAlign: 'center' }]}>التقرير بيتبعت كصورة على شات المتدرب</Text>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text },
  label: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right' },
  big: { fontFamily: fonts.display, fontSize: 30, color: colors.text, marginTop: 2 },
  unit: { fontFamily: fonts.body, fontSize: size.small, color: colors.textDim },
  delta: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.success },
  ringValue: { fontFamily: fonts.display, fontSize: 16, color: colors.text },
  ringLabel: { fontFamily: fonts.body, fontSize: 9, color: colors.textFaint },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: '47.5%', flexGrow: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 12 },
  cellLabel: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textFaint, textAlign: 'right' },
  cellValue: { fontFamily: fonts.kufi, fontSize: 15, color: colors.text, textAlign: 'right', marginTop: 5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  rowDate: { fontFamily: fonts.medium, fontSize: 11, color: colors.text, textAlign: 'right' },
  rowNote: { fontFamily: fonts.body, fontSize: 9.5, color: colors.textFaint, textAlign: 'right', marginTop: 2 },
  rowVal: { fontFamily: fonts.kufi, fontSize: 13, color: colors.text },
  rowFat: { fontFamily: fonts.body, fontSize: 10, color: colors.textDim, marginTop: 2 },
});
