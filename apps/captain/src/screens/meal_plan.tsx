import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Utensils } from 'lucide-react-native';
import { Card, Screen } from '../components/ui';
import { colors, fonts, radius, size, space } from '../theme/tokens';

/**
 * Meal plans are not built yet: there is no meal-plan data in the API, so this
 * screen says so instead of showing an invented plan.
 */
export const MealPlanScreen: React.FC<any> = ({ navigation }) => (
  <Screen scroll>
    <View style={s.top}>
      <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
        <ArrowRight size={20} color={colors.textDim} />
      </Pressable>
      <Text style={s.title}>خطط الأكل</Text>
      <View style={{ width: 40 }} />
    </View>

    <Card>
      <View style={{ alignItems: 'center', gap: 10, paddingVertical: space.x4 }}>
        <View style={s.icon}><Utensils size={22} color={colors.textDim} /></View>
        <Text style={s.heading}>خطط الأكل مش متاحة دلوقتي</Text>
        <Text style={s.body}>
          بناء خطط الأكل جوه التطبيق لسه مش متاح. تقدر تتفق مع كابتنك على خطة الأكل وتتابعها معاه على الشات.
        </Text>
      </View>
    </Card>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text },
  icon: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.surfaceUp, alignItems: 'center', justifyContent: 'center' },
  heading: { fontFamily: fonts.medium, fontSize: size.body, color: colors.text, textAlign: 'center' },
  body: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'center', lineHeight: 21, paddingHorizontal: 12 },
});
