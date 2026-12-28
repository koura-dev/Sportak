import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Star } from 'lucide-react-native';
import { Avatar, Card, Pill, Progress, Screen, SectionTitle } from '../components/ui';
import { captain, reviews } from '../data/mock';
import { colors, fonts, radius, size, space } from '../theme/tokens';

const dist = [
  { stars: 5, value: 0.82 },
  { stars: 4, value: 0.12 },
  { stars: 3, value: 0.04 },
  { stars: 2, value: 0.01 },
  { stars: 1, value: 0.01 },
];

export const ReviewsScreen: React.FC<any> = ({ navigation }) => (
  <Screen scroll>
    <View style={s.top}>
      <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
        <ArrowRight size={20} color={colors.textDim} />
      </Pressable>
      <Text style={s.title}>تقييماتي</Text>
      <View style={{ width: 40 }} />
    </View>

    <Card style={{ marginTop: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View style={{ alignItems: 'center' }}>
          <Text style={s.big}>{captain.rating}</Text>
          <View style={{ flexDirection: 'row', gap: 2, marginTop: 4 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} size={12} color={colors.gold} fill={colors.gold} />
            ))}
          </View>
          <Text style={s.count}>{captain.reviews} تقييم</Text>
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          {dist.map((d) => (
            <View key={d.stars} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={s.starLabel}>{d.stars}</Text>
              <View style={{ flex: 1 }}><Progress value={d.value} tone={colors.gold} height={5} /></View>
              <Text style={s.pct}>{Math.round(d.value * 100)}%</Text>
            </View>
          ))}
        </View>
      </View>
    </Card>

    <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
      <Pill label="96% راضيين" tone="success" />
      <Pill label="متوسط الرد 12 دقيقة" tone="info" />
    </View>

    <SectionTitle title="آخر التقييمات" action="الكل" />
    <View style={{ gap: 10 }}>
      {reviews.map((r) => (
        <Card key={r.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Avatar name={r.name} size={38} />
            <View style={{ flex: 1 }}>
              <Text style={s.name}>{r.name}</Text>
              <View style={{ flexDirection: 'row', gap: 2, marginTop: 3 }}>
                {Array.from({ length: r.rating }).map((_, i) => (
                  <Star key={i} size={11} color={colors.gold} fill={colors.gold} />
                ))}
              </View>
            </View>
            <Text style={s.date}>{r.date}</Text>
          </View>
          <Text style={s.text}>{r.text}</Text>
        </Card>
      ))}
    </View>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text },
  big: { fontFamily: fonts.display, fontSize: 34, color: colors.text },
  count: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint, marginTop: 4 },
  starLabel: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint, width: 8 },
  pct: { fontFamily: fonts.body, fontSize: 9.5, color: colors.textFaint, width: 28 },
  name: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  date: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint },
  text: { fontFamily: fonts.body, fontSize: size.small, color: colors.textDim, textAlign: 'right', lineHeight: 20, marginTop: 10 },
});
