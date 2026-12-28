import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Bell, Star, UserPlus, Wallet } from 'lucide-react-native';
import { Card, Screen } from '../components/ui';
import { notifications } from '../data/mock';
import { colors, fonts, radius, size, space } from '../theme/tokens';

const icons: Record<string, React.ReactNode> = {
  accent: <UserPlus size={16} color={colors.accent} />,
  success: <Wallet size={16} color={colors.success} />,
  warn: <Bell size={16} color={colors.warn} />,
  info: <Star size={16} color={colors.info} />,
};

export const NotificationsScreen: React.FC<any> = ({ navigation }) => (
  <Screen scroll>
    <View style={s.top}>
      <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
        <ArrowRight size={20} color={colors.textDim} />
      </Pressable>
      <Text style={s.title}>الإشعارات</Text>
      <Text style={s.mark}>تحديد كمقروء</Text>
    </View>

    <View style={{ gap: 10, marginTop: 16 }}>
      {notifications.map((n) => (
        <Card key={n.id} style={n.unread ? { borderColor: colors.accentLine } : undefined}>
          <View style={{ flexDirection: 'row', gap: 11 }}>
            <View style={[s.icon, { backgroundColor: `${n.tone === 'accent' ? colors.accentSoft : n.tone === 'success' ? colors.successSoft : n.tone === 'warn' ? colors.warnSoft : colors.infoSoft}` }]}>
              {icons[n.tone]}
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={s.nTitle}>{n.title}</Text>
                {n.unread ? <View style={s.dot} /> : null}
              </View>
              <Text style={s.nBody}>{n.body}</Text>
              <Text style={s.nTime}>{n.time}</Text>
            </View>
          </View>
        </Card>
      ))}
    </View>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text },
  mark: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.accent },
  icon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  nTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  nBody: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textDim, textAlign: 'right', marginTop: 4, lineHeight: 17 },
  nTime: { fontFamily: fonts.body, fontSize: 9.5, color: colors.textFaint, textAlign: 'right', marginTop: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accent },
});
