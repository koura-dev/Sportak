import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Bell,
  CalendarClock,
  ChevronLeft,
  Dumbbell,
  Plus,
  Star,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react-native';
import { Avatar, Bars, Btn, Card, Pill, Ring, Screen, SectionTitle, StatTile, t } from '../components/ui';
import { captain, requests, todaySessions, weekVolume } from '../data/mock';
import { colors, fonts, gradients, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

const quick = [
  { id: 'q1', label: 'برنامج جديد', icon: <Dumbbell size={19} color={colors.accent} />, go: 'ProgramBuilder' },
  { id: 'q2', label: 'باقة جديدة', icon: <Plus size={19} color={colors.info} />, go: 'AddPlan' },
  { id: 'q3', label: 'متدرب جديد', icon: <UserPlus size={19} color={colors.success} />, go: 'Requests' },
  { id: 'q4', label: 'الأرباح', icon: <Wallet size={19} color={colors.warn} />, go: 'Earnings' },
];

export const DashboardScreen: React.FC<any> = ({ navigation }) => {
  const growth = Math.round(((captain.monthEarnings - captain.lastMonthEarnings) / captain.lastMonthEarnings) * 100);
  const goal = captain.monthEarnings / 17000;

  return (
    <Screen scroll>
      {/* top bar */}
      <View style={s.topBar}>
        <View style={s.userRow}>
          <Avatar name={captain.name} size={46} online />
          <View>
            <Text style={s.hello}>مساء الخير، كابتن</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={s.name}>{captain.name}</Text>
              <View style={s.verified} />
            </View>
          </View>
        </View>
        <Pressable style={s.bell} onPress={() => navigation?.navigate?.('Notifications')}>
          <Bell size={19} color={colors.textDim} />
          <View style={s.bellDot} />
        </Pressable>
      </View>

      {/* hero */}
      <LinearGradient colors={gradients.hero as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
        <View style={s.heroTop}>
          <View style={{ flex: 1 }}>
            <Text style={s.heroLabel}>أرباح الشهر</Text>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
              <Text style={s.heroValue}>{captain.monthEarnings.toLocaleString('en-US')}</Text>
              <Text style={s.heroCur}>ج.م</Text>
            </View>
            <View style={s.deltaRow}>
              <Pill label={`+${growth}%`} tone="success" />
              <Text style={s.deltaText}>عن الشهر اللي فات</Text>
            </View>
          </View>
          <Ring size={78} stroke={7} value={goal} color={colors.accent}>
            <Text style={s.ringValue}>{Math.round(goal * 100)}%</Text>
            <Text style={s.ringLabel}>الهدف</Text>
          </Ring>
        </View>
        <View style={s.heroDivider} />
        <View style={s.heroBottom}>
          <View style={{ flex: 1 }}>
            <Text style={s.heroLabelSmall}>حصة الأسبوع</Text>
            <Text style={s.heroSmall}>24 من 30 حصة</Text>
          </View>
          <View style={s.weekChart}>
            {weekVolume.map((v, i) => {
              const maxV = Math.max(...weekVolume, 1);
              return (
                <View key={i} style={s.barCol}>
                  <View
                    style={[
                      s.bar,
                      { height: Math.max(6, (v / maxV) * 24) },
                      i === weekVolume.length - 1 && { backgroundColor: colors.accent },
                    ]}
                  />
                  <Text style={[s.barLabel, i === weekVolume.length - 1 && { color: colors.text }]}>{['س','ح','ن','ث','ر','خ','ج'][i]}</Text>
                </View>
              );
            })}
          </View>
        </View>
      </LinearGradient>

      {/* stats */}
      <View style={s.statsRow}>
        <StatTile label="متدربين نشطين" value={`${captain.activeTrainees}`} hint="+2 هذا الأسبوع" icon={<Users size={15} color={colors.textFaint} />} />
        <StatTile label="طلبات جديدة" value={`${captain.newRequests}`} hint="محتاجة ردك" hintTone={colors.warn} icon={<UserPlus size={15} color={colors.textFaint} />} />
        <StatTile label="التقييم" value={`${captain.rating}`} hint={`${captain.reviews} تقييم`} hintTone={colors.textDim} icon={<Star size={15} color={colors.textFaint} />} />
      </View>

      {/* quick actions */}
      <View style={s.quickRow}>
        {quick.map((q) => (
          <Pressable key={q.id} style={s.quick} onPress={() => navigation?.navigate?.(q.go)}>
            <View style={s.quickIcon}>{q.icon}</View>
            <Text style={s.quickLabel}>{q.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* today */}
      <SectionTitle title="حصة النهاردة" action={`${todaySessions.length} مواعيد`} onPress={() => navigation?.navigate?.('Trainees')} />
      <Card padded={false} style={{ overflow: 'hidden' }}>
        {todaySessions.map((sess, i) => (
          <Pressable
            key={sess.id}
            onPress={() => navigation?.navigate?.('TraineeProfile', { traineeId: 't1' })}
            style={[s.session, i < todaySessions.length - 1 && s.sessionBorder]}
          >
            <View style={s.timeChip}>
              <Text style={s.timeText}>{sess.time}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.sessName}>{sess.name}</Text>
              <Text style={s.sessKind}>{sess.kind} · {sess.place}</Text>
            </View>
            <ChevronLeft size={18} color={colors.textFaint} />
          </Pressable>
        ))}
      </Card>

      {/* requests */}
      <SectionTitle title="طلبات محتاجة ردك" action="الكل" onPress={() => navigation?.navigate?.('Requests')} />
      <View style={{ gap: 10 }}>
        {requests.slice(0, 2).map((r) => (
          <Card key={r.id} onPress={() => navigation?.navigate?.('Requests')}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar name={r.name} size={40} />
              <View style={{ flex: 1 }}>
                <Text style={s.reqName}>{r.name}</Text>
                <Text style={s.reqPlan}>{r.plan}</Text>
              </View>
              <View style={{ alignItems: 'flex-start' }}>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}><Text style={s.reqPrice}>{r.price.toLocaleString('en-US')}</Text><Text style={s.reqCur}>ج.م</Text></View>
                <Text style={s.reqWhen}>{r.when}</Text>
              </View>
            </View>
            <View style={s.reqActions}>
              <Btn label="قبول" small style={{ flex: 1 }} onPress={() => notAvailable()} />
              <Btn label="رفض" small variant="ghost" style={{ flex: 1 }} onPress={() => notAvailable()} />
            </View>
          </Card>
        ))}
      </View>

      {/* next payout */}
      <Card style={s.payout}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={s.payoutIcon}><CalendarClock size={18} color={colors.success} /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.payoutTitle}>التحويل الجاي: الخميس</Text>
            <Text style={s.payoutSub}>متاح للسحب {captain.balance.toLocaleString('en-US')} ج.م</Text>
          </View>
          <Text style={[t.link, { color: colors.success }]}>سحب</Text>
        </View>
      </Card>
    </Screen>
  );
};

const s = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  hello: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textFaint, textAlign: 'right' },
  name: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text },
  verified: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.success },
  bell: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  bellDot: { position: 'absolute', top: 10, left: 11, width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accent },

  hero: { marginTop: 18, borderRadius: radius.xl, padding: space.x4, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroLabel: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', letterSpacing: 0.3 },
  heroValue: { fontFamily: fonts.display, fontSize: 32, color: colors.text, lineHeight: 44 },
  heroCur: { fontFamily: fonts.medium, fontSize: size.small, color: colors.textDim, marginBottom: 8 },
  deltaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  deltaText: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim },
  ringValue: { fontFamily: fonts.display, fontSize: 17, color: colors.text },
  ringLabel: { fontFamily: fonts.body, fontSize: 9, color: colors.textFaint },
  heroDivider: { height: 1, backgroundColor: colors.line, marginVertical: space.x3 },
  heroBottom: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  weekChart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', width: 128 },
  barCol: { width: 15, alignItems: 'center', gap: 5 },
  bar: { width: 8, borderRadius: 2, backgroundColor: 'rgba(151,162,182,0.28)' },
  barLabel: { fontFamily: fonts.medium, fontSize: 9.5, color: colors.textDim, marginTop: 1 },
  heroLabelSmall: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textFaint, textAlign: 'right' },
  heroSmall: { fontFamily: fonts.kufi, fontSize: size.small, color: colors.text, textAlign: 'right', marginTop: 2 },

  statsRow: { flexDirection: 'row', gap: 10, marginTop: 14 },

  quickRow: { flexDirection: 'row', gap: 8, marginTop: 14, justifyContent: 'space-between' },
  quick: { flex: 1, alignItems: 'center', gap: 7, paddingVertical: 12, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  quickIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.surfaceUp, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.textDim },

  session: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: space.x3 },
  sessionBorder: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  timeChip: { width: 62, height: 38, borderRadius: 11, backgroundColor: colors.accentSoft, borderWidth: 1, borderColor: colors.accentLine, alignItems: 'center', justifyContent: 'center' },
  timeText: { fontFamily: fonts.kufi, fontSize: 11.5, color: colors.accent },
  sessName: { fontFamily: fonts.medium, fontSize: size.body, color: colors.text, textAlign: 'right' },
  sessKind: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textFaint, textAlign: 'right', marginTop: 2 },

  reqName: { fontFamily: fonts.medium, fontSize: size.body, color: colors.text, textAlign: 'right' },
  reqPlan: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 2 },
  reqCur: { fontFamily: fonts.medium, fontSize: 10, color: colors.dim },
  reqPrice: { fontFamily: fonts.kufi, fontSize: size.body, color: colors.text },
  reqWhen: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint, marginTop: 2, textAlign: 'left' },
  reqActions: { flexDirection: 'row', gap: 8, marginTop: 12 },

  payout: { marginTop: 16 },
  payoutIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' },
  payoutTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  payoutSub: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 2 },
});
