import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, CheckCheck, Paperclip, Phone, Send } from 'lucide-react-native';
import { Avatar } from '../components/ui';
import { chats, thread } from '../data/mock';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';

export const ChatThreadScreen: React.FC<any> = ({ navigation, route }) => {
  const chat = chats.find((c) => c.id === route?.params?.chatId) || chats[0];
  return (
    <SafeAreaView style={s.root} edges={['top', 'left', 'right']}>
      <View style={s.header}>
        <Pressable style={s.icon} onPress={() => navigation?.goBack?.()}><ArrowRight size={20} color={colors.ink2} /></Pressable>
        <Avatar name={chat.name} size={38} />
        <View style={{ flex: 1 }}>
          <Text style={s.name}>{chat.name}</Text>
          <Text style={s.status}>كابتنك · متصل دلوقتي</Text>
        </View>
        <Pressable style={s.icon}><Phone size={17} color={colors.ink2} /></Pressable>
      </View>

      <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
        <View style={s.dayChip}><Text style={s.dayText}>النهاردة</Text></View>
        {thread.map((m) => (
          <View key={m.id} style={[s.wrap, { alignSelf: m.me ? 'flex-end' : 'flex-start' }]}>
            <View style={[s.bubble, m.me ? s.mine : s.theirs]}>
              <Text style={[s.msg, m.me && { color: '#fff' }]}>{m.text}</Text>
              <View style={s.meta}>
                <Text style={[s.time, m.me && { color: 'rgba(255,255,255,0.92)' }]}>{m.time}</Text>
                {m.me ? <CheckCheck size={14} color="rgba(255,255,255,0.95)" /> : null}
              </View>
            </View>
          </View>
        ))}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.quickRow}>
        {['تمام يا كابتن', 'ابعتلي القياسات', 'التمرين النهاردة إيه؟'].map((q) => (
          <View key={q} style={s.quick}><Text style={s.quickText}>{q}</Text></View>
        ))}
      </ScrollView>

      <View style={s.inputBar}>
        <View style={s.input}><Text style={s.inputText}>اكتب رسالة...</Text></View>
        <Pressable style={s.attach}><Paperclip size={18} color={colors.ink2} /></Pressable>
        <Pressable style={s.send}><Send size={18} color="#fff" /></Pressable>
      </View>
    </SafeAreaView>
  );
};

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: space.screenX, paddingVertical: 10 },
  icon: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  name: { fontFamily: fonts.kufi, fontSize: size.h3 - 2, color: colors.ink, textAlign: 'right' },
  status: { fontFamily: fonts.body, fontSize: 10, color: colors.mint, textAlign: 'right', marginTop: 1 },
  body: { padding: space.screenX, gap: 8, paddingBottom: 16 },
  dayChip: { alignSelf: 'center', paddingHorizontal: 12, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: colors.white, marginBottom: 8, ...softShadow },
  dayText: { fontFamily: fonts.body, fontSize: 11.5, color: colors.muted },
  wrap: { maxWidth: '82%' },
  bubble: { borderRadius: 18, paddingHorizontal: 13, paddingVertical: 10 },
  mine: { backgroundColor: colors.primary, borderBottomLeftRadius: 5 },
  theirs: { backgroundColor: colors.white, borderBottomRightRadius: 5, ...softShadow },
  msg: { fontFamily: fonts.body, fontSize: 13.5, color: colors.ink, textAlign: 'right', lineHeight: 21 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, justifyContent: 'flex-start' },
  time: { fontFamily: fonts.body, fontSize: 11.5, color: colors.muted },
  quickRow: { flexDirection: 'row', gap: 6, paddingHorizontal: space.screenX, paddingBottom: 8 },
  quick: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: colors.white, ...softShadow },
  quickText: { fontFamily: fonts.body, fontSize: 10, color: colors.ink2 },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: space.screenX, paddingBottom: 14 },
  input: { flex: 1, height: 48, borderRadius: 16, backgroundColor: colors.white, justifyContent: 'center', paddingHorizontal: 14, ...softShadow },
  inputText: { fontFamily: fonts.body, fontSize: size.small, color: colors.faint, textAlign: 'right' },
  attach: { width: 46, height: 46, borderRadius: 16, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  send: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
