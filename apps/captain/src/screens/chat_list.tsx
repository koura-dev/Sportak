import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PenSquare, Search } from 'lucide-react-native';
import { Avatar, Chip, Field, Screen } from '../components/ui';
import { chats } from '../data/mock';
import { colors, fonts, size, space } from '../theme/tokens';

export const ChatListScreen: React.FC<any> = ({ navigation }) => {
  const [tab, setTab] = useState('الكل');
  const list = tab === 'غير مقروء' ? chats.filter((c) => c.unread > 0) : chats;
  const unread = chats.reduce((a, c) => a + c.unread, 0);

  return (
    <Screen scroll>
      <View style={s.head}>
        <View>
          <Text style={s.title}>المحادثات</Text>
          <Text style={s.sub}>{unread} رسايل مش مقروءة</Text>
        </View>
        <Pressable style={s.iconBtn}>
          <PenSquare size={18} color={colors.accent} />
        </Pressable>
      </View>

      <View style={{ marginTop: 16 }}>
        <Field placeholder="ابحث في المحادثات" icon={<Search size={18} color={colors.textFaint} />} />
      </View>

      <View style={s.chips}>
        {['الكل', 'غير مقروء'].map((x) => (
          <Chip key={x} label={x} active={tab === x} onPress={() => setTab(x)} />
        ))}
      </View>

      <View style={s.list}>
        {list.map((c, i) => (
          <Pressable
            key={c.id}
            onPress={() => navigation?.navigate?.('ChatThread', { chatId: c.id })}
            style={[s.row, i < list.length - 1 && s.rowBorder, c.unread > 0 && { backgroundColor: 'rgba(255,106,0,0.04)' }]}
          >
            <Avatar name={c.name} size={48} online={c.online} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={s.name}>{c.name}</Text>
                <Text style={[s.time, c.unread > 0 && { color: colors.accent }]}>{c.time}</Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 3 }}>
                <Text numberOfLines={1} style={[s.last, c.unread > 0 && { color: colors.text }]}>{c.last}</Text>
                {c.unread > 0 ? (
                  <View style={s.badge}><Text style={s.badgeText}>{c.unread}</Text></View>
                ) : null}
              </View>
            </View>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  title: { fontFamily: fonts.display, fontSize: 24, color: colors.text, textAlign: 'right' },
  sub: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 3 },
  iconBtn: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, borderColor: colors.accentLine, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', gap: 8, marginTop: 12 },
  list: { marginTop: 16, backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  name: { fontFamily: fonts.medium, fontSize: size.body, color: colors.text },
  time: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint },
  last: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, flex: 1, textAlign: 'right' },
  badge: { minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  badgeText: { fontFamily: fonts.bold, fontSize: 10, color: '#fff' },
});
