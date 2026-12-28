import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, CreditCard, HelpCircle, LogOut, Settings, Shield, Target, User } from 'lucide-react-native';
import { Avatar, Card, Pill, Progress, Screen, Section } from '../components/ui';
import { me } from '../data/mock';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';
import { auth } from '../data/store';

export const AccountScreen: React.FC<any> = ({ navigation }) => (
  <Screen>
    <View style={s.head}>
      <Text style={s.title}>حسابي</Text>
      <Pressable style={s.iconBtn} onPress={() => navigation?.navigate?.('Settings')}>
        <Settings size={18} color={colors.ink2} />
      </Pressable>
    </View>

    <Card style={{}}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar name={me.name} size={56} />
        <View style={{ flex: 1 }}>
          <Text style={s.name}>{me.name}</Text>
          <Text style={s.meta}>{me.sport} · {me.city}</Text>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
            <Pill label={`${me.weight} كجم`} tone="primary" />
            <Pill label={`هدفك ${me.target} كجم`} tone="mint" />
          </View>
        </View>
      </View>
      <View style={{}}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
          <Text style={s.goal}>هدفك: {me.goal}</Text>
          <Text style={s.goalNum}>{Math.round(((me.weight - me.target) / (82.4 - me.target)) * 100)}%</Text>
        </View>
        <Progress value={(me.weight - me.target) / (82.4 - me.target)} tone={colors.mint} />
      </View>
    </Card>

    <Section title="حسابك" />
    <Card padded={false} style={{ overflow: 'hidden' }}>
      {[
        { id: 'a1', label: 'بياناتي وهدفي', icon: <Target size={17} color={colors.primary} />, go: 'Progress' },
        { id: 'a2', label: 'اشتراكاتي', icon: <CreditCard size={17} color={colors.mint} />, go: 'Subscriptions' },
        { id: 'a3', label: 'تعديل البيانات', icon: <User size={17} color={colors.ink2} />, go: 'Settings' },
        { id: 'a4', label: 'الخصوصية والأمان', icon: <Shield size={17} color={colors.ink2} />, go: 'Settings' },
        { id: 'a5', label: 'المساعدة', icon: <HelpCircle size={17} color={colors.ink2} />, go: 'Settings' },
        { id: 'a6', label: 'عن التطبيق', icon: <Shield size={17} color={colors.ink2} />, go: 'About' },
      ].map((it, i, arr) => (
        <Pressable key={it.id} onPress={() => navigation?.navigate?.(it.go)} style={[s.row, i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]}>
          <View style={s.rowIcon}>{it.icon}</View>
          <Text style={s.rowLabel}>{it.label}</Text>
          <ChevronLeft size={16} color={colors.faint} />
        </Pressable>
      ))}
    </Card>

    <Pressable
      style={s.logout}
      onPress={async () => {
        try {
          await auth.logout();
        } finally {
          navigation?.reset?.({ index: 0, routes: [{ name: 'Login' }] });
        }
      }}
    >
      <LogOut size={17} color={colors.rose} />
      <Text style={s.logoutText}>تسجيل الخروج</Text>
    </Pressable>
    <Text style={s.version}>سبورتاك · الإصدار 1.0.0</Text>
    <Pressable onPress={() => navigation?.navigate?.('About')}>
      <Text style={[s.version, { color: colors.primary, marginTop: 4 }]}>تم التطوير بواسطة KOURA</Text>
    </Pressable>
  </Screen>
);

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  title: { fontFamily: fonts.display, fontSize: 24, color: colors.ink, textAlign: 'right' },
  iconBtn: { width: 44, height: 44, borderRadius: 16, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  name: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.ink },
  meta: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.muted, textAlign: 'right', marginTop: 3 },
  goal: { fontFamily: fonts.body, fontSize: 10.5, color: colors.ink2 },
  goalNum: { fontFamily: fonts.bold, fontSize: 10.5, color: colors.mint },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 15 },
  rowIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.bgTint, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { flex: 1, fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  logout: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 22, height: 50, borderRadius: radius.md, backgroundColor: colors.roseSoft },
  logoutText: { fontFamily: fonts.bold, fontSize: size.small, color: colors.rose },
  version: { fontFamily: fonts.body, fontSize: 10, color: colors.faint, textAlign: 'center', marginTop: 14 },
});
