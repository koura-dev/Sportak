import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PenSquare, Search } from 'lucide-react-native';
import { Avatar, Field, Screen } from '../components/ui';
import { chats } from '../data/mock';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';

export const ChatListScreen: React.FC<any> = ({ navigation }) => (
  <Screen>
    <View style={s.head}>
      <View>
        <Text style={s.title}>المحادثات</Text>
        <Text style={s.sub}>كلم كابتنك في أي وقت</Text>
      </View>
      <Pressable style={s.iconBtn}><PenSquare size={18} color={colors.primary} /></Pressable>
    </View>

    <Field placeholder="ابحث في المحادثات" icon={<Search size={18} color={colors.faint} />} style={{ marginTop: 16 }} />

    <View style={{ gap: 10, marginTop: 16 }}>
      {chats.map((c) => (
        <Pressable key={c.id} onPress={() => navigation?.navigate?.('ChatThread', { chatId: c.id })} style={s.row}>
          <Avatar name={c.name} size={50} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={s.name}>{c.name}</Text>
              <Text style={[s.time, c.unread > 0 && { color: colors.primary }]}>{c.time}</Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 3 }}>
              <Text numberOfLines={1} style={[s.last, c.unread > 0 && { color: colors.ink2 }]}>{c.last}</Text>
              {c.unread > 0 ? <View style={s.badge}><Text style={s.badgeText}>{c.unread}</Text></View> : null}
            </View>
          </View>
        </Pressable>
      ))}
    </View>
  </Screen>
);

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  title: { fontFamily: fonts.display, fontSize: 24, color: colors.ink, textAlign: 'right' },
  sub: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.muted, textAlign: 'right', marginTop: 3 },
  iconBtn: { width: 44, height: 44, borderRadius: 16, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, ...softShadow },
  name: { fontFamily: fonts.kufi, fontSize: size.h3 - 2, color: colors.ink },
  time: { fontFamily: fonts.body, fontSize: 10, color: colors.faint },
  last: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.muted, flex: 1, textAlign: 'right' },
  badge: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeText: { fontFamily: fonts.bold, fontSize: 10, color: '#fff' },
});
