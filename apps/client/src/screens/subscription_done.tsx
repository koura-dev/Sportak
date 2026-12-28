import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CalendarCheck, CheckCircle2, MessageCircle, Star } from 'lucide-react-native';
import { Avatar, Btn, Card, Screen } from '../components/ui';
import { coaches } from '../data/mock';
import { colors, fonts, gradients, radius, size, space } from '../theme/tokens';

export const SubscriptionDoneScreen: React.FC<any> = ({ navigation }) => (
  <Screen>
    <LinearGradient colors={gradients.hero as any} style={s.hero}>
      <CheckCircle2 size={44} color="#fff" />
      <Text style={s.heroTitle}>تم تفعيل اشتراكك</Text>
      <Text style={s.heroSub}>أهلاً بيك مع {coaches[0].name} · باقة التضخيم لمدة 3 شهور</Text>
    </LinearGradient>

    <Card style={{}}>
      <View style={{ gap: 12 }}>
        {[
          { t: 'برنامجك جاهز في تبويب «برنامجي»', d: 'أول أسبوع بيبدأ من بكرة' },
          { t: 'خطة الأكل وصلت', d: '2,360 كالوري في اليوم' },
          { t: 'كابتنك متاح على الشات', d: 'اسأل في أي وقت' },
        ].map((x) => (
          <View key={x.t} style={s.row}>
            <View style={s.dot} />
            <View style={{ flex: 1 }}>
              <Text style={s.rowTitle}>{x.t}</Text>
              <Text style={s.rowMeta}>{x.d}</Text>
            </View>
          </View>
        ))}
      </View>
    </Card>

    <Card style={{}}>
      <View style={s.coachRow}>
        <Avatar name={coaches[0].name} size={46} />
        <View style={{ flex: 1 }}>
          <Text style={s.coachName}>{coaches[0].name}</Text>
          <Text style={s.coachMeta}>كابتنك · {coaches[0].title}</Text>
          <View style={s.coachRating}>
            <Star size={12} color={colors.amber || '#F5A623'} />
            <Text style={s.coachRatingText}>{coaches[0].rating} · {coaches[0].reviews} تقييم</Text>
          </View>
        </View>
        <View style={s.nextPill}><Text style={s.nextPillText}>الخطوة الجاية</Text></View>
      </View>
      <View style={s.nextBox}>
        <Text style={s.nextTitle}>أول تمرين ليك</Text>
        <Text style={s.nextMeta}>بكرة الساعة 6 مساءً · هيفتحلك في تبويب «برنامجي» قبلها بساعة</Text>
      </View>
    </Card>

    <View style={{ gap: 10 }}>
      <Btn label="افتح برنامجي" onPress={() => navigation?.replace?.('Tabs')} icon={<CalendarCheck size={18} color="#fff" />} />
      <Btn label="كلم الكابتن" variant="soft" onPress={() => navigation?.navigate?.('ChatThread', { chatId: 'c1' })} icon={<MessageCircle size={18} color={colors.primary} />} />
    </View>
  </Screen>
);

const s = StyleSheet.create({
  hero: { borderRadius: radius.xl, padding: space.x5, marginTop: 26, alignItems: 'center', gap: 8 },
  heroTitle: { fontFamily: fonts.display, fontSize: 22, color: '#fff', textAlign: 'center', marginTop: 4 },
  heroSub: { fontFamily: fonts.body, fontSize: size.small, color: 'rgba(255,255,255,0.85)', textAlign: 'center', lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.mint, marginTop: 7 },
  rowTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  coachRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  coachName: { fontFamily: fonts.medium, fontSize: size.body, color: colors.ink, textAlign: 'right' },
  coachMeta: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 1 },
  coachRating: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  coachRatingText: { fontFamily: fonts.body, fontSize: 10, color: colors.muted },
  nextPill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.mintSoft || 'rgba(0,196,140,0.12)' },
  nextPillText: { fontFamily: fonts.medium, fontSize: 9.5, color: colors.mint },
  nextBox: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.lineSoft || '#EDEFF5', gap: 3 },
  nextTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  nextMeta: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', lineHeight: 17 },
  rowMeta: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 2 },
});
