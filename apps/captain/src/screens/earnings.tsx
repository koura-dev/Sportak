import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Info } from 'lucide-react-native';
import { Btn, Card, Pill, Screen, SectionTitle, StatTile, t } from '../components/ui';
import { captain, transactions } from '../data/mock';
import { colors, fonts, gradients, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

export const EarningsScreen: React.FC<any> = ({ navigation }) => (
  <Screen scroll>
    <View style={s.top}>
      <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
        <ArrowRight size={20} color={colors.textDim} />
      </Pressable>
      <Text style={s.title}>الأرباح</Text>
      <View style={{ width: 40 }} />
    </View>

    <LinearGradient colors={gradients.hero as any} style={s.hero}>
      <Text style={s.heroLabel}>الرصيد المتاح للسحب</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
        <Text style={s.heroValue}>{captain.balance.toLocaleString('en-US')}</Text>
        <Text style={s.heroCur}>ج.م</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
        <Btn label="اسحب على فودافون كاش" small style={{ flex: 1 }} onPress={() => notAvailable()} />
        <Btn label="إنستاباي" small variant="ghost" style={{ flex: 1 }} onPress={() => notAvailable()} />
      </View>
      <View style={s.heroFoot}>
        <Info size={13} color={colors.textFaint} />
        <Text style={s.heroFootText}>التحويل بيوصلك خلال 24 ساعة من الطلب</Text>
      </View>
    </LinearGradient>

    <View style={s.stats}>
      <StatTile label="أرباح الشهر" value={`${(captain.monthEarnings / 1000).toFixed(1)}k`} hint="+17% عن الشهر اللي فات" />
      <StatTile label="قيد التحويل" value={`${captain.pendingPayout}`} hint="بيتحول الخميس" hintTone={colors.warn} />
      <StatTile label="إجمالي السنة" value="86k" hint="128 اشتراك" hintTone={colors.textDim} />
    </View>

    <SectionTitle title="آخر الحركات" action="كل الحركات" />
    <Card padded={false} style={{ overflow: 'hidden' }}>
      {transactions.map((x, i) => (
        <View key={x.id} style={[s.row, i < transactions.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]}>
          <View style={[s.txIcon, { backgroundColor: x.type === 'in' ? colors.successSoft : colors.dangerSoft }]}>
            {x.type === 'in' ? <ArrowDownLeft size={16} color={colors.success} /> : <ArrowUpRight size={16} color={colors.danger} />}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.txTitle}>{x.title}</Text>
            <Text style={s.txDate}>{x.date}</Text>
          </View>
          <Text style={[s.txAmount, { color: x.type === 'in' ? colors.success : colors.text }]}>
            {x.type === 'in' ? '+' : '−'}{x.amount.toLocaleString('en-US')}
          </Text>
        </View>
      ))}
    </Card>

    <Card style={{}}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Text style={s.tipTitle}>عمولة سبورتاك 10%</Text>
          <Text style={s.tipText}>بتتخصم من كل اشتراك، والباقي بيضاف لرصيدك على طول.</Text>
        </View>
        <Pill label="شفاف" tone="info" />
      </View>
    </Card>
    <Text style={[t.dim, { fontSize: 10.5, textAlign: 'center', marginTop: 12 }]}>كل التحويلات موثقة برقم عملية</Text>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text },
  hero: { marginTop: 16, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.line, padding: space.x4 },
  heroLabel: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right' },
  heroValue: { fontFamily: fonts.display, fontSize: 32, color: colors.text, marginTop: 4 },
  heroCur: { fontFamily: fonts.medium, fontSize: size.small, color: colors.textDim },
  heroFoot: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  heroFootText: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint },
  stats: { flexDirection: 'row', gap: 10, marginTop: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13 },
  txIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  txTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  txDate: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint, textAlign: 'right', marginTop: 2 },
  txAmount: { fontFamily: fonts.kufi, fontSize: 13.5 },
  tipTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  tipText: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textDim, textAlign: 'right', marginTop: 3, lineHeight: 17 },
});
