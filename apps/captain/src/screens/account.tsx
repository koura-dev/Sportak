import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  BadgeCheck,
  ChevronLeft,
  CreditCard,
  Dumbbell,
  HelpCircle,
  LogOut,
  Settings as SettingsIcon,
  ShieldCheck,
  Star,
  User,
  Wallet,
} from 'lucide-react-native';
import { Avatar, Card, Pill, Screen, SectionTitle } from '../components/ui';
import { captains } from '../data/store';
import { useApiResource } from '../data/useApi';
import { SectionLoading } from '../components/states';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { auth } from '../data/store';
import { t } from '../i18n';

export const AccountScreen: React.FC<any> = ({ navigation }) => {
  const groups = [
    {
      title: t('الشغل'),
      items: [
        { id: 'i1', label: t('الباقات والأسعار'), icon: <Dumbbell size={18} color={colors.accent} />, go: 'Plans', badge: t('4 باقات') },
        { id: 'i2', label: t('الأرباح والمحفظة'), icon: <Wallet size={18} color={colors.success} />, go: 'Earnings', badge: t('4,820 ج.م') },
        { id: 'i3', label: t('تقييماتي'), icon: <Star size={18} color={colors.warn} />, go: 'Reviews', badge: '4.8' },
        { id: 'i4', label: t('الشهادات والنتايج'), icon: <ShieldCheck size={18} color={colors.info} />, go: 'Certificates' },
      ],
    },
    {
      title: t('الحساب'),
      items: [
        { id: 'i5', label: t('تعديل البروفايل'), icon: <User size={18} color={colors.textDim} />, go: 'EditProfile' },
        { id: 'i6', label: t('الإعدادات والإشعارات'), icon: <SettingsIcon size={18} color={colors.textDim} />, go: 'Settings' },
        { id: 'i7', label: t('طرق استلام الأرباح'), icon: <CreditCard size={18} color={colors.textDim} />, go: 'PaymentMethods' },
        { id: 'i8', label: t('المساعدة'), icon: <HelpCircle size={18} color={colors.textDim} />, go: 'Settings' },
        { id: 'i9', label: t('عن التطبيق'), icon: <ShieldCheck size={18} color={colors.textDim} />, go: 'About' },
      ],
    },
  ];

  return (
    <Screen scroll>
      <View style={s.head}>
        <Text style={s.title}>{t('حسابي')}</Text>
        <Pressable style={s.iconBtn} onPress={() => navigation?.navigate?.('Settings')}>
          <SettingsIcon size={18} color={colors.textDim} />
        </Pressable>
      </View>

      {me.loading && !user ? <SectionLoading label={t('بنجيب بياناتك')} /> : null}
      <Card style={{}}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar name={captain.name} size={56} online />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Text style={s.name}>{captain.name}</Text>
              {captain.verified ? <BadgeCheck size={16} color={colors.success} /> : null}
            </View>
            <Text style={s.role}>{captain.title}</Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 7 }}>
              {captain.rating ? <Pill label={`${captain.rating} ★`} tone="warn" /> : <Pill label={t('مفيش تقييم')} tone="neutral" />}
              {captain.reviews ? <Pill label={`${captain.reviews} ${t("تقييم")}`} tone="neutral" /> : null}
            </View>
          </View>
        </View>

        <View style={s.statsRow}>
          {[
            { l: t('متدربين'), v: `${captain.trainees}` },
            { l: t('سنين خبرة'), v: `${captain.experience}` },
            { l: t('أرباح الشهر'), v: captain.monthEarnings ? `${(captain.monthEarnings / 1000).toFixed(1)}k` : '0' },
          ].map((x) => (
            <View key={x.l} style={s.stat}>
              <Text style={s.statValue}>{x.v}</Text>
              <Text style={s.statLabel}>{x.l}</Text>
            </View>
          ))}
        </View>
      </Card>

      {groups.map((g) => (
        <View key={g.title}>
          <SectionTitle title={g.title} />
          <Card padded={false} style={{ overflow: 'hidden' }}>
            {g.items.map((it, i) => (
              <Pressable
                key={it.id}
                onPress={() => navigation?.navigate?.(it.go)}
                style={[s.row, i < g.items.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.lineSoft }]}
              >
                <View style={s.rowIcon}>{it.icon}</View>
                <Text style={s.rowLabel}>{it.label}</Text>
                {it.badge ? <Pill label={it.badge} tone="neutral" /> : null}
                <ChevronLeft size={16} color={colors.textFaint} />
              </Pressable>
            ))}
          </Card>
        </View>
      ))}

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
        <LogOut size={17} color={colors.danger} />
        <Text style={s.logoutText}>{t('تسجيل الخروج')}</Text>
      </Pressable>
      <Text style={s.version}>{t('سبورتاك كابتن · الإصدار 1.0.0')}</Text>
      <Pressable onPress={() => navigation?.navigate?.('About')}>
        <Text style={[s.version, { color: colors.accent, marginTop: 4 }]}>{t('تم التطوير بواسطة KOURA')}</Text>
      </Pressable>
    </Screen>
  );
};

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  title: { fontFamily: fonts.display, fontSize: 24, color: colors.text, textAlign: 'right' },
  iconBtn: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text },
  role: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 3 },
  statsRow: { flexDirection: 'row', gap: 8, marginTop: 16 },
  stat: { flex: 1, alignItems: 'center', backgroundColor: colors.surfaceDown, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.lineSoft, paddingVertical: 10 },
  statValue: { fontFamily: fonts.display, fontSize: 17, color: colors.text },
  statLabel: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 14 },
  rowIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.surfaceUp, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { flex: 1, fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  logout: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 24, paddingVertical: 14, borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(255,92,92,0.24)', backgroundColor: colors.dangerSoft },
  logoutText: { fontFamily: fonts.bold, fontSize: size.small, color: colors.danger },
  version: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint, textAlign: 'center', marginTop: 14 },
});
