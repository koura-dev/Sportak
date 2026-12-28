import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Utensils } from 'lucide-react-native';
import { Card, Screen } from '../components/ui';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';

/**
 * Meal plans are not built yet: there is no meal-plan data in the API, so this
 * screen says so instead of showing an invented plan.
 */
export const MealPlanScreen: React.FC<any> = ({ navigation }) => (
  <Screen scroll>
    <View style={s.top}>
      <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
        <ArrowRight size={20} color={colors.ink2} />
      </Pressable>
      <Text style={s.title}>خطة الأكل</Text>
      <View style={{ width: 42 }} />
    </View>

    <Card>
      <View style={{ alignItems: 'center', gap: 10, paddingVertical: space.x4 }}>
        <View style={s.icon}><Utensils size={22} color={colors.muted} /></View>
        <Text style={s.heading}>خطة الأكل مش متاحة دلوقتي</Text>
        <Text style={s.body}>
          خطط الأكل جوه التطبيق لسه مش متاحة. كابتنك بيبعتلك الخطة على الشات، وتقدر تسأله على أي تفاصيل.
        </Text>
      </View>
    </Card>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  icon: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.bgTint, alignItems: 'center', justifyContent: 'center' },
  heading: { fontFamily: fonts.medium, fontSize: size.body, color: colors.ink, textAlign: 'center' },
  body: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.muted, textAlign: 'center', lineHeight: 21, paddingHorizontal: 12 },
});
