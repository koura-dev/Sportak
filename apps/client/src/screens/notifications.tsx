import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Bell, CalendarCheck, MessageCircle, Star, Wallet } from 'lucide-react-native';
import { Card, Screen } from '../components/ui';
import { EmptyState, ErrorState, SectionLoading } from '../components/states';
import { misc } from '../data/store';
import { useApiAction, useApiResource } from '../data/useApi';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { t } from '../i18n';

type Notification = { id: string; title: string; body: string; type: string; read: boolean; createdAt: string };

const iconFor = (type: string) => {
  const t = type.toLowerCase();
  if (t.includes('message') || t.includes('chat')) return <MessageCircle size={16} color={colors.primary} />;
  if (t.includes('session') || t.includes('workout') || t.includes('program')) return <CalendarCheck size={16} color={colors.mint} />;
  if (t.includes('payment') || t.includes('subscription')) return <Wallet size={16} color={colors.amber} />;
  if (t.includes('review')) return <Star size={16} color={colors.gold} />;
  return <Bell size={16} color={colors.muted} />;
};

const bgFor = (type: string) => {
  const t = type.toLowerCase();
  if (t.includes('message') || t.includes('chat')) return colors.primarySoft;
  if (t.includes('session') || t.includes('workout') || t.includes('program')) return colors.mintSoft;
  if (t.includes('payment') || t.includes('subscription')) return colors.amberSoft;
  return colors.bgTint;
};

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
          <ArrowRight size={20} color={colors.ink2} />
        </Pressable>
        <Text style={s.title}>{t('الإشعارات')}</Text>
        {unread > 0 ? (
          <Pressable onPress={markAll} hitSlop={8}>
            <Text style={s.mark}>{t('تحديد كمقروء')}</Text>
          </Pressable>
        ) : (
          <View style={{ width: 76 }} />
        )}
      </View>

      {list.loading && !rows.length ? (
        <SectionLoading label={t('بنجيب الإشعارات')} />
      ) : list.error && !rows.length ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : rows.length === 0 ? (
        <View style={{ marginTop: 16 }}>
          <EmptyState title={t('مفيش إشعارات')} hint={t('هنبلغك هنا لما الكابتن يبعتلك حاجة أو اشتراكك يتفعل')} />
        </View>
      ) : (
        <View style={{ gap: 10, marginTop: 16 }}>
          {rows.map((n) => (
            <Card key={n.id} onPress={() => openOne(n)} style={!n.read ? { borderColor: colors.primarySoft } : undefined}>
              <View style={{ flexDirection: 'row', gap: 11 }}>
                <View style={[s.icon, { backgroundColor: bgFor(n.type) }]}>{iconFor(n.type)}</View>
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
          ))}
        </View>
      )}
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  mark: { fontFamily: fonts.medium, fontSize: size.tiny, color: colors.primary },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  nTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right', flexShrink: 1 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary },
  nBody: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.muted, textAlign: 'right', marginTop: 4, lineHeight: 20 },
  nWhen: { fontFamily: fonts.body, fontSize: 9.5, color: colors.faint, textAlign: 'right', marginTop: 6 },
});
