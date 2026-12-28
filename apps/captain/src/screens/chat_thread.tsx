import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, CheckCheck, Paperclip, Phone, Send } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../components/ui';
import { chats, thread } from '../data/mock';
import { colors, fonts, radius, size, space } from '../theme/tokens';

export const ChatThreadScreen: React.FC<any> = ({ navigation, route }) => {
  const chat = chats.find((c) => c.id === route?.params?.chatId) || chats[0];

  return (
    <SafeAreaView style={s.root} edges={['top', 'left', 'right']}>
      <View style={s.header}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Avatar name={chat.name} size={38} online={chat.online} />
        <View style={{ flex: 1 }}>
          <Text style={s.name}>{chat.name}</Text>
          <Text style={s.status}>{chat.online ? 'متصل دلوقتي' : 'آخر ظهور امبارح'}</Text>
        </View>
        <Pressable style={s.back}><Phone size={17} color={colors.textDim} /></Pressable>
      </View>

      <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
        <View style={s.dayChip}><Text style={s.dayText}>النهاردة</Text></View>
        {thread.map((m) => (
          <View key={m.id} style={[s.bubbleWrap, { alignSelf: m.me ? 'flex-end' : 'flex-start' }]}>
            <View style={[s.bubble, m.me ? s.mine : s.theirs]}>
              <Text style={[s.msg, m.me && { color: '#FFE9DA' }]}>{m.text}</Text>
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
        <View style={s.input}>
          <Text style={s.inputText}>اكتب رسالة...</Text>
        </View>
        <Pressable style={s.attach}><Paperclip size={18} color={colors.textDim} /></Pressable>
        <Pressable style={s.send}><Send size={18} color="#fff" /></Pressable>
      </View>
    </SafeAreaView>
  );
};

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: space.screenX, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  back: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: fonts.medium, fontSize: size.body, color: colors.text, textAlign: 'right' },
  status: { fontFamily: fonts.body, fontSize: 10, color: colors.success, textAlign: 'right', marginTop: 1 },
  body: { padding: space.screenX, gap: 8, paddingBottom: 20 },
  dayChip: { alignSelf: 'center', paddingHorizontal: 12, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, marginBottom: 8 },
  dayText: { fontFamily: fonts.body, fontSize: 11.5, color: colors.textFaint },
  bubbleWrap: { maxWidth: '82%' },
  bubble: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 9 },
  mine: { backgroundColor: 'rgba(249,115,22,0.07)', borderWidth: 1, borderColor: 'rgba(249,115,22,0.5)', borderBottomLeftRadius: 4 },
  theirs: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderBottomRightRadius: 4 },
  msg: { fontFamily: fonts.body, fontSize: 13.5, color: colors.text, textAlign: 'right', lineHeight: 21 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, justifyContent: 'flex-start' },
  time: { fontFamily: fonts.body, fontSize: 11.5, color: colors.textDim },
  quickRow: { flexDirection: 'row', gap: 6, paddingHorizontal: space.screenX, paddingBottom: 8 },
  quick: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  quickText: { fontFamily: fonts.body, fontSize: 10, color: colors.textDim },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: space.screenX, paddingBottom: 14, paddingTop: 6 },
  input: { flex: 1, height: 46, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, justifyContent: 'center', paddingHorizontal: 12 },
  inputText: { fontFamily: fonts.body, fontSize: size.small, color: colors.textFaint, textAlign: 'right' },
  attach: { width: 44, height: 44, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  send: { width: 46, height: 46, borderRadius: 14, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
});
