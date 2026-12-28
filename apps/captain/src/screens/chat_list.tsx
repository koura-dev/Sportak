import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PenSquare, Search } from 'lucide-react-native';
import { Avatar, Chip, Field, Screen } from '../components/ui';
import { chats as demoChats } from '../data/mock';
import { chat, type Conversation } from '../data/store';
import { useApiResource } from '../data/useApi';
import { colors, fonts, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

const timeLabel = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const h = d.getHours();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`;
};

const demoConversations: Conversation[] = demoChats.map((c) => ({
  id: c.id,
  peer: { id: c.id, name: c.name, avatarUrl: null, role: 'trainee' },
  lastMessage: c.last,
  lastMessageAt: new Date().toISOString(),
  unreadCount: c.unread,
}));

export const ChatListScreen: React.FC<any> = ({ navigation }) => {
  const [tab, setTab] = useState('الكل');
  const [query, setQuery] = useState('');
  const { data, live } = useApiResource(() => chat.conversations(), { conversations: demoConversations }, []);

  const conversations = data.conversations ?? [];
  const unread = conversations.reduce((a, c) => a + (c.unreadCount ?? 0), 0);

  const list = useMemo(() => {
    const base = tab === 'غير مقروء' ? conversations.filter((c) => (c.unreadCount ?? 0) > 0) : conversations;
    const q = query.trim();
    if (!q) return base;
    return base.filter((c) => (c.peer?.name ?? '').includes(q) || (c.lastMessage ?? '').includes(q));
  }, [conversations, tab, query]);

  return (
    <Screen scroll>
      <View style={s.head}>
        <View>
          <Text style={s.title}>المحادثات</Text>
          <Text style={s.sub}>
            {unread} رسايل مش مقروءة{live ? '' : ' · نسخة تجريبية'}
          </Text>
        </View>
        <Pressable style={s.iconBtn} onPress={() => notAvailable()}>
          <PenSquare size={18} color={colors.accent} />
        </Pressable>
      </View>

      <View style={{}}>
        <Field
          value={query}
          onChangeText={setQuery}
          placeholder="ابحث في المحادثات"
          icon={<Search size={18} color={colors.textFaint} />}
        />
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
            onPress={() => navigation?.navigate?.('ChatThread', { chatId: c.id, name: c.peer?.name, peerId: c.peer?.id })}
            style={[
              s.row,
              i < list.length - 1 && s.rowBorder,
              (c.unreadCount ?? 0) > 0 && { backgroundColor: 'rgba(255,106,0,0.04)' },
            ]}
          >
            <Avatar name={c.peer?.name ?? '?'} size={48} online={false} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={s.name}>{c.peer?.name ?? ''}</Text>
                <Text style={[s.time, (c.unreadCount ?? 0) > 0 && { color: colors.accent }]}>
                  {timeLabel(c.lastMessageAt)}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 3 }}>
                <Text numberOfLines={1} style={[s.last, (c.unreadCount ?? 0) > 0 && { color: colors.text }]}>
                  {c.lastMessage || 'ابدأ المحادثة'}
                </Text>
                {(c.unreadCount ?? 0) > 0 ? (
                  <View style={s.badge}>
                    <Text style={s.badgeText}>{c.unreadCount}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          </Pressable>
        ))}
        {list.length === 0 ? <Text style={s.empty}>مفيش محادثات لسه</Text> : null}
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
  empty: { fontFamily: fonts.body, fontSize: size.small, color: colors.textFaint, textAlign: 'center', padding: 18 },
});
