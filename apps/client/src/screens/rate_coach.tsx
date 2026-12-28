import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Star } from 'lucide-react-native';
import { Avatar, Btn, Card, Chip, Screen } from '../components/ui';
import { coaches } from '../data/mock';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

export const RateCoachScreen: React.FC<any> = ({ navigation }) => {
  const [rating, setRating] = useState(5);
  const [tags, setTags] = useState<string[]>(['متابعة سريعة', 'برنامج واضح']);
  const toggle = (t: string) => setTags((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]));
  const coach = coaches[0];

  return (
    <Screen bottomPad={60}>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}><ArrowRight size={20} color={colors.ink2} /></Pressable>
        <Text style={s.title}>قيّم كابتنك</Text>
        <View style={{ width: 42 }} />
      </View>

      <View style={{ alignItems: 'center', marginTop: 22 }}>
        <Avatar name={coach.name} size={72} />
        <Text style={s.name}>{coach.name}</Text>
        <Text style={s.sub}>اشتراكك خلص — رأيك بيساعد متدربين غيرك</Text>
      </View>

      <View style={s.stars}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Pressable key={i} onPress={() => setRating(i)} hitSlop={6}>
            <Star size={34} color={i <= rating ? colors.gold : colors.line} fill={i <= rating ? colors.gold : 'transparent'} />
          </Pressable>
        ))}
      </View>
      <Text style={s.ratingLabel}>{rating === 5 ? 'ممتاز' : rating === 4 ? 'جيد جداً' : rating === 3 ? 'جيد' : rating === 2 ? 'ضعيف' : 'سيء'}</Text>

      <Text style={s.section}>إيه اللي عجبك؟</Text>
      <View style={s.chips}>
        {['متابعة سريعة', 'برنامج واضح', 'خطة أكل مفيدة', 'نتايج حقيقية', 'بيدعمك نفسياً'].map((t) => (
          <Chip key={t} label={t} active={tags.includes(t)} onPress={() => toggle(t)} />
        ))}
      </View>

      <Card style={{}}>
        <Text style={s.cardLabel}>اكتب رأيك</Text>
        <Text style={s.placeholder}>مثال: البرنامج كان متظبط على وقتي، والمتابعة كانت يومية...</Text>
      </Card>

      <View style={{}}>
        <Btn label="ابعت التقييم" onPress={() => navigation?.goBack?.()} />
      </View>
      <Pressable style={{ alignItems: 'center' }} onPress={() => notAvailable()}><Text style={s.skip}>مش دلوقتي</Text></Pressable>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.ink },
  name: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.ink, marginTop: 10 },
  sub: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, marginTop: 3, textAlign: 'center' },
  stars: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 20 },
  ratingLabel: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink2, textAlign: 'center', marginTop: 10 },
  section: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.ink, textAlign: 'right', marginTop: 24, marginBottom: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cardLabel: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink2, textAlign: 'right' },
  placeholder: { fontFamily: fonts.body, fontSize: size.small, color: colors.faint, textAlign: 'right', marginTop: 8, lineHeight: 20 },
  skip: { fontFamily: fonts.body, fontSize: size.small, color: colors.muted },
});
