import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CalendarCheck, CheckCircle2, MessageCircle } from 'lucide-react-native';
import { Btn, Card, Screen } from '../components/ui';
import { coaches } from '../data/mock';
import { colors, fonts, gradients, radius, size, space } from '../theme/tokens';

export const SubscriptionDoneScreen: React.FC<any> = ({ navigation }) => (
  <Screen bottomPad={60}>
    <LinearGradient colors={gradients.hero as any} style={s.hero}>
      <CheckCircle2 size={44} color="#fff" />
      <Text style={s.heroTitle}>تم تفعيل اشتراكك</Text>
      <Text style={s.heroSub}>أهلاً بيك مع {coaches[0].name} · باقة التضخيم لمدة 3 شهور</Text>
    </LinearGradient>

    <Card style={{ marginTop: 16 }}>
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

    <View style={{ marginTop: 18, gap: 10 }}>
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
  rowMeta: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 2 },
});
