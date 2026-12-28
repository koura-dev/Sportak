import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Clock, MessageCircle } from 'lucide-react-native';
import { Btn, Card, Pill, Ring, Screen } from '../components/ui';
import { coaches } from '../data/mock';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';

export const PaymentPendingScreen: React.FC<any> = ({ navigation }) => (
  <Screen bottomPad={60}>
    <View style={s.center}>
      <Ring size={96} stroke={7} value={0.66} color={colors.amber}>
        <Clock size={34} color={colors.amber} />
      </Ring>
      <Text style={s.title}>في انتظار تأكيد الكابتن</Text>
      <Text style={s.sub}>الكابتن بيراجع الإيصال، والتأكيد بياخد من دقايق لساعة.</Text>
      <Pill label="الطلب #SP-4821" tone="neutral" style={{ marginTop: 12 }} />
    </View>

    <Card style={{ marginTop: 26 }}>
      <Text style={s.cardTitle}>الخطوات</Text>
      {[
        { t: 'رفعت الإيصال', done: true },
        { t: 'الكابتن يراجع التحويل', done: false, current: true },
        { t: 'الاشتراك يتفعل والبرنامج يوصلك', done: false },
      ].map((x, i) => (
        <View key={x.t} style={s.step}>
          <View style={[s.dot, x.done && { backgroundColor: colors.mint }, x.current && { backgroundColor: colors.amber }]}>
            <Text style={s.dotText}>{x.done ? '✓' : i + 1}</Text>
          </View>
          <Text style={[s.stepText, x.done && { color: colors.ink }]}>{x.t}</Text>
        </View>
      ))}
    </Card>

    <Card style={{ marginTop: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={s.icon}><MessageCircle size={17} color={colors.primary} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.rowTitle}>{coaches[0].name}</Text>
          <Text style={s.rowMeta}>متوسط الرد 12 دقيقة</Text>
        </View>
        <Btn label="شات" small variant="soft" onPress={() => navigation?.navigate?.('ChatThread', { chatId: 'c1' })} />
      </View>
    </Card>

    <View style={{ marginTop: 18 }}>
      <Btn label="تمام، هرجع للرئيسية" variant="soft" onPress={() => navigation?.replace?.('Tabs')} />
    </View>
  </Screen>
);

const s = StyleSheet.create({
  center: { alignItems: 'center', marginTop: 26, gap: 10 },
  title: { fontFamily: fonts.display, fontSize: 21, color: colors.ink, textAlign: 'center', marginTop: 6 },
  sub: { fontFamily: fonts.body, fontSize: size.small, color: colors.muted, textAlign: 'center', lineHeight: 20, paddingHorizontal: 20 },
  cardTitle: { fontFamily: fonts.kufi, fontSize: size.h3 - 1, color: colors.ink, textAlign: 'right', marginBottom: 12 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  dot: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.lineSoft, alignItems: 'center', justifyContent: 'center' },
  dotText: { fontFamily: fonts.bold, fontSize: 11, color: '#fff' },
  stepText: { fontFamily: fonts.body, fontSize: size.small, color: colors.muted, textAlign: 'right', flex: 1 },
  icon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  rowMeta: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 2 },
});
