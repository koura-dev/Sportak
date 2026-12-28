import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, CreditCard, HelpCircle, LogOut, Settings, Shield, Target } from 'lucide-react-native';
import { Avatar, Card, Pill, Screen, Section } from '../components/ui';
import { SectionLoading, EmptyState, ErrorState } from '../components/states';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { auth, captains, subscriptions } from '../data/store';
import { useApiResource } from '../data/useApi';
import { t } from '../i18n';

type User = { id: string; name: string; phone: string | null; email: string | null; sport: string | null; city: string | null; goal: string | null; level: string | null; age: number | null; verified: boolean };
type Sub = { id: string; captainName?: string; planName?: string; status: string; endDate: string | null };

export const AccountScreen: React.FC<any> = ({ navigation }) => {
  const meRes = useApiResource<{ user: User } | null>(() => captains.me() as any, null);
  const subs = useApiResource<{ subscriptions: Sub[] }>(() => subscriptions.list('active') as any, { subscriptions: [] });

  const user = meRes.data?.user || null;
  const activeSub = (subs.data.subscriptions || [])[0] || null;
  const daysLeft = activeSub?.endDate ? Math.max(Math.ceil((new Date(activeSub.endDate).getTime() - Date.now()) / 86400000), 0) : null;

  const rows = [
    { id: 'a1', label: t('برنامجي'), icon: <Target size={17} color={colors.primary} />, go: 'Program' },
    { id: 'a2', label: t('متابعة القياسات'), icon: <Target size={17} color={colors.mint} />, go: 'Progress' },
    { id: 'a3', label: t('اشتراكاتي'), icon: <CreditCard size={17} color={colors.mint} />, go: 'Subscriptions' },
    { id: 'a7', label: t('حجوزاتي'), icon: <Target size={17} color={colors.primary} />, go: 'Bookings' },
    { id: 'a4', label: t('الخصوصية والأمان'), icon: <Shield size={17} color={colors.ink2} />, go: 'Settings' },
    { id: 'a5', label: t('المساعدة'), icon: <HelpCircle size={17} color={colors.ink2} />, go: 'Settings' },
    { id: 'a6', label: t('عن التطبيق'), icon: <Shield size={17} color={colors.ink2} />, go: 'About' },
  ];

  return (
  <Screen>
    <View style={s.head}>
      <Text style={s.title}>{t('حسابي')}</Text>
      <Pressable style={s.iconBtn} onPress={() => navigation?.navigate?.('Settings')}>
        <Settings size={18} color={colors.ink2} />
      </Pressable>
    </View>

    {meRes.loading && !user ? (
      <SectionLoading label={t('بنجيب بياناتك')} />
    ) : meRes.error && !user ? (
      <ErrorState message={meRes.error} onRetry={meRes.refresh} />
    ) : !user ? (
      <EmptyState title={t('مفيش بيانات')} hint={t('حاول تحدّث الصفحة')} action={{ label: t('تحديث'), onPress: meRes.refresh }} />
    ) : (
      <Card style={{}}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar name={user.name} size={56} />
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{user.name}</Text>
            <Text style={s.meta}>{[user.sport, user.city].filter(Boolean).join(' · ') || user.phone || user.email || ''}</Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
              {user.goal ? <Pill label={user.goal} tone="primary" /> : null}
              {user.level ? <Pill label={user.level} tone="mint" /> : null}
              {user.verified ? <Pill label={t('موثّق')} tone="mint" /> : null}
            </View>
          </View>
        </View>
        {activeSub ? (
          <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.lineSoft }}>
            <Text style={s.goal}>{t('اشتراكك مع')}{activeSub.captainName || t('الكابتن')} · {activeSub.planName || t('باقة')}</Text>
            <Text style={[s.goal, { color: colors.mint, marginTop: 4 }]}>
              {daysLeft !== null ? `${t("فاضل")} ${daysLeft} ${t("يوم")}` : t('الاشتراك شغال')}
            </Text>
          </View>
        ) : (
          <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.lineSoft }}>
            <Text style={s.goal}>{t('مفيش اشتراك شغال — استكشف الكباتن واختار باقة')}</Text>
          </View>
        )}
      </Card>
    )}

    <Section title={t('حسابك')} />
    <Card padded={false} style={{ overflow: 'hidden' }}>
      {rows.map((it, i, arr) => (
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
      <Text style={s.logoutText}>{t('تسجيل الخروج')}</Text>
    </Pressable>
    <Text style={s.version}>{t('سبورتاك · الإصدار 1.0.0')}</Text>
    <Pressable onPress={() => navigation?.navigate?.('About')}>
      <Text style={[s.version, { color: colors.primary, marginTop: 4 }]}>{t('تم التطوير بواسطة KOURA')}</Text>
    </Pressable>
  </Screen>
  );
};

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