import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Coffee, Moon, Plus, Sun, Utensils } from 'lucide-react-native';
import { Card, Pill, Screen, SectionTitle, StatTile } from '../components/ui';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

const meals = [
  { id: 'm1', name: 'الفطار', time: '8:00 ص', kcal: 620, items: 'شوفان 80 جم · 3 بيضات · موز · عسل', icon: <Coffee size={16} color={colors.warn} /> },
  { id: 'm2', name: 'الغدا', time: '2:00 م', kcal: 880, items: 'صدور فراخ 200 جم · رز 150 جم · سلطة', icon: <Sun size={16} color={colors.accent} /> },
  { id: 'm3', name: 'سناك التمرين', time: '5:30 م', kcal: 320, items: 'واي بروتين · تمر · مكسرات', icon: <Utensils size={16} color={colors.info} /> },
  { id: 'm4', name: 'العشا', time: '9:00 م', kcal: 540, items: 'تونة · بطاطس مسلوقة · خضار سوتيه', icon: <Moon size={16} color={colors.textDim} /> },
];

export const MealPlanScreen: React.FC<any> = ({ navigation }) => (
  <Screen scroll>
    <View style={s.top}>
      <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
        <ArrowRight size={20} color={colors.textDim} />
      </Pressable>
      <Text style={s.title}>خطة الأكل</Text>
      <Pressable style={s.back} onPress={() => notAvailable()}><Plus size={18} color={colors.accent} /></Pressable>
    </View>

    <View style={s.stats}>
      <StatTile label="السعرات" value="2,360" hint="هدف التضخيم" hintTone={colors.accent} />
      <StatTile label="بروتين" value="165 جم" hint="1.9 جم/كجم" hintTone={colors.success} />
      <StatTile label="مياه" value="3 لتر" hint="8 أكواب" hintTone={colors.info} />
    </View>

    <SectionTitle title="وجبات النهاردة" action="تعديل" />
    <View style={{ gap: 10 }}>
      {meals.map((m) => (
        <Card key={m.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
            <View style={s.icon}>{m.icon}</View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={s.mealName}>{m.name}</Text>
                <Text style={s.mealTime}>{m.time}</Text>
              </View>
              <Text style={s.mealItems}>{m.items}</Text>
            </View>
            <Pill label={`${m.kcal} كالوري`} tone="neutral" />
          </View>
        </Card>
      ))}
    </View>

    <Card style={{}}>
      <Text style={s.noteTitle}>ملاحظات للكابتن</Text>
      <Text style={s.noteText}>
        المتدرب بيفطر برة البيت 3 أيام في الأسبوع — الخطة فيها بدائل جاهزة للساندوتشات.
      </Text>
    </Card>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text },
  stats: { flexDirection: 'row', gap: 10, marginTop: 16 },
  icon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.surfaceUp, alignItems: 'center', justifyContent: 'center' },
  mealName: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text },
  mealTime: { fontFamily: fonts.body, fontSize: 9.5, color: colors.textFaint },
  mealItems: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textDim, textAlign: 'right', marginTop: 3, lineHeight: 17 },
  noteTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  noteText: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 4, lineHeight: 18 },
});
