import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Coffee, Droplets, Moon, Sun, Utensils } from 'lucide-react-native';
import { Card, Pill, Screen, Section } from '../components/ui';
import { meals } from '../data/mock';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';

export const MealPlanScreen: React.FC<any> = ({ navigation }) => (
  <Screen>
    <View style={s.top}>
      <Pressable style={s.back} onPress={() => navigation?.goBack?.()}><ArrowRight size={20} color={colors.ink2} /></Pressable>
      <Text style={s.title}>خطة الأكل</Text>
      <View style={{ width: 42 }} />
    </View>

    <View style={s.stats}>
      {[
        { l: 'السعرات', v: '2,360', c: colors.primary },
        { l: 'بروتين', v: '165 جم', c: colors.mint },
        { l: 'مياه', v: '3 لتر', c: '#3AA0FF' },
      ].map((x) => (
        <View key={x.l} style={s.stat}>
          <Text style={[s.statValue, { color: x.c }]}>{x.v}</Text>
          <Text style={s.statLabel}>{x.l}</Text>
        </View>
      ))}
    </View>

    <Section title="وجبات النهاردة" action="سجّل وجبة" />
    <View style={{ gap: 10 }}>
      {meals.map((m, i) => (
        <Card key={m.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={s.icon}>
              {i === 0 ? <Coffee size={17} color={colors.amber} /> : i === 1 ? <Sun size={17} color={colors.primary} /> : i === 2 ? <Utensils size={17} color={colors.mint} /> : <Moon size={17} color={colors.ink2} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.mealName}>{m.name}</Text>
              <Text style={s.mealItems}>{m.items}</Text>
            </View>
            <Pill label={`${m.kcal} كالوري`} tone="neutral" />
          </View>
        </Card>
      ))}
    </View>

    <Card style={{ marginTop: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={[s.icon, { backgroundColor: '#E6F2FF' }]}><Droplets size={17} color="#3AA0FF" /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.rowTitle}>شرب المياه</Text>
          <Text style={s.rowMeta}>شربت 1.5 لتر من 3 لتر</Text>
        </View>
        <Pill label="50%" tone="primary" />
      </View>
    </Card>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.ink },
  stats: { flexDirection: 'row', gap: 10, marginTop: 16 },
  stat: { flex: 1, backgroundColor: colors.white, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center', ...softShadow },
  statValue: { fontFamily: fonts.display, fontSize: 16 },
  statLabel: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, marginTop: 3 },
  icon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.bgTint, alignItems: 'center', justifyContent: 'center' },
  mealName: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  mealItems: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 3, lineHeight: 16 },
  rowTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  rowMeta: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 2 },
});
