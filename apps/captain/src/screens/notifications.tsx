import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Bell, Star, UserPlus, Wallet } from 'lucide-react-native';
import { Card, Screen } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { misc } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

type Notification = { id: string; title: string; body: string; type: string; read: boolean; createdAt: string };

const icons: Record<string, React.ReactNode> = {
  accent: <UserPlus size={16} color={colors.accent} />,
  success: <Wallet size={16} color={colors.success} />,
  warn: <Bell size={16} color={colors.warn} />,
  info: <Star size={16} color={colors.info} />,
};

const toneOf = (type: string) => (type === 'success' ? 'success' : type === 'warning' || type === 'warn' ? 'warn' : type === 'info' ? 'info' : 'accent');
const bgOf = (tone: string) =>
  tone === 'success' ? colors.successSoft : tone === 'warn' ? colors.warnSoft : tone === 'info' ? colors.infoSoft : colors.accentSoft;

export const NotificationsScreen: React.FC<any> = ({ navigation }) => {
  const list = useApiResource<{ notifications: Notification[] }>(() => misc.notifications() as Promise<{ notifications: Notification[] }>, {
    notifications: [],
  });
  const readAll = useApiAction(misc.readAllNotifications);
  const readOne = useApiAction(misc.readNotification);

  const rows = list.data.notifications || [];
  const unread = rows.filter((n) => !n.read).length;

  const markAll = async () => {
    const ok = await readAll.run();
    if (ok) list.refresh();
  };

  const openOne = async (n: Notification) => {
    if (n.read) return;
    const ok = await readOne.run(n.id);
    if (ok) list.refresh();
  };

  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>{t('الإشعارات')}</Text>
        {unread > 0 ? (
          <Pressable onPress={markAll} hitSlop={8}>
            <Text style={s.mark}>{t('تحديد كمقروء')}</Text>
          </Pressable>
        ) : (
          <View style={{ width: 72 }} />
        )}
      </View>

      {list.loading && !rows.length ? (
        <SectionLoading label={t('بنجيب الإشعارات')} />
      ) : list.error && !rows.length ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : rows.length === 0 ? (
        <View style={{ marginTop: 16 }}>
          <EmptyState title={t('مفيش إشعارات')} hint={t('أي طلب جديد أو اشتراك هتلاقي إشعار بيه هنا')} />
        </View>
      ) : (
        <View style={{ gap: 10, marginTop: 16 }}>
          {rows.map((n) => {
            const tone = toneOf(n.type);
            return (
              <Card key={n.id} onPress={() => openOne(n)} style={!n.read ? { borderColor: colors.accentLine } : undefined}>
                <View style={{ flexDirection: 'row', gap: 11 }}>
                  <View style={[s.icon, { backgroundColor: bgOf(tone) }]}>{icons[tone]}</View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={s.nTitle}>{n.title}</Text>
                      {!n.read ? <View style={s.dot} /> : null}
                    </View>
                    <Text style={s.nBody}>{n.body}</Text>
                    <Text style={s.nWhen}>{new Date(n.createdAt).toLocaleString('ar-EG')}</Text>
                  </View>
                </View>
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text },
  mark: { fontFamily: fonts.medium, fontSize: size.tiny, color: colors.accent },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  nTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right', flexShrink: 1 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent },
  nBody: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 4, lineHeight: 20 },
  nWhen: { fontFamily: fonts.body, fontSize: 9.5, color: colors.textFaint, textAlign: 'right', marginTop: 6 },
});
