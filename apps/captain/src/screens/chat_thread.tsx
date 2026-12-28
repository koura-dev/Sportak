import React, { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ArrowRight, CheckCheck, Paperclip, Phone, Send } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../components/ui';
import { thread as demoThread } from '../data/mock';
import { chat as chatApi, isApiConfigured, type Message } from '../data/store';
import { conversationChannel, subscribe } from '../data/realtime';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

const timeLabel = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const h = d.getHours();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`;
};

const demoMessages: Message[] = demoThread.map((m, i) => ({
  id: m.id,
  conversationId: 'demo',
  senderId: m.me ? 'me' : 'peer',
  text: m.text,
  readAt: null,
  createdAt: new Date(Date.now() - (demoThread.length - i) * 60000).toISOString(),
}));

export const ChatThreadScreen: React.FC<any> = ({ navigation, route }) => {
  const conversationId: string = route?.params?.chatId ?? '';
  const peerId: string = route?.params?.peerId ?? '';
  const peerName: string = route?.params?.name ?? 'المحادثة';

  const [messages, setMessages] = useState<Message[]>(isApiConfigured ? [] : demoMessages);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [peerTyping, setPeerTyping] = useState(false);
  const scrollRef = useRef<ScrollView | null>(null);

  const scrollToEnd = useCallback(() => {
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  }, []);

  const append = useCallback(
    (incoming: Message) => {
      setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
      scrollToEnd();
    },
    [scrollToEnd]
  );

  useEffect(() => {
    if (!isApiConfigured || !conversationId) return;
    let cancelled = false;

    (async () => {
      try {
        const result = await chatApi.messages(conversationId);
        if (!cancelled) {
          setMessages(result.messages ?? []);
          scrollToEnd();
        }
        chatApi.markRead(conversationId).catch(() => {});
      } catch (err: any) {
        if (!cancelled) setError(err?.message ?? 'مش قادر أجيب الرسايل');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [conversationId, scrollToEnd]);

  useEffect(() => {
    if (!isApiConfigured || !conversationId) return;
    let alive = true;
    const cleanups: Array<() => void> = [];

    (async () => {
      const channelName = conversationChannel(conversationId);
      cleanups.push(
        await subscribe(channelName, 'message:new', (payload: Message) => {
          if (!alive || !payload) return;
          if (payload.conversationId && payload.conversationId !== conversationId) return;
          append(payload);
        })
      );
      cleanups.push(
        await subscribe(channelName, 'typing', (payload: any) => {
          if (!alive || !payload) return;
          if (payload.conversationId && payload.conversationId !== conversationId) return;
          if (payload.userId && payload.userId === peerId) {
            setPeerTyping(Boolean(payload.typing));
            setTimeout(() => setPeerTyping(false), 4000);
          }
        })
      );
    })();

    return () => {
      alive = false;
      cleanups.forEach((fn) => fn());
    };
  }, [conversationId, peerId, append]);

  const send = async () => {
    const text = draft.trim();
    if (!text || busy) return;
    setError(null);
    if (!isApiConfigured) {
      append({
        id: `local-${Date.now()}`,
        conversationId,
        senderId: 'me',
        text,
        readAt: null,
        createdAt: new Date().toISOString(),
      });
      setDraft('');
      return;
    }
    setBusy(true);
    try {
      const result = await chatApi.send(conversationId, text);
      setDraft('');
      if (result?.message) append(result.message);
    } catch (err: any) {
      setError(err?.message ?? 'الرسالة مبعتتش');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={s.root} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.header}>
          <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
            <ArrowRight size={20} color={colors.textDim} />
          </Pressable>
          <Avatar name={peerName} size={38} online={peerTyping} />
          <View style={{ flex: 1 }}>
            <Text style={s.name} numberOfLines={1}>{peerName}</Text>
            <Text style={s.status}>{peerTyping ? 'بيكتب…' : isApiConfigured ? 'متصل' : 'نسخة تجريبية'}</Text>
          </View>
          <Pressable style={s.back} onPress={() => notAvailable()}><Phone size={17} color={colors.textDim} /></Pressable>
        </View>

        <ScrollView ref={scrollRef} contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
          <View style={s.dayChip}><Text style={s.dayText}>النهاردة</Text></View>
          {messages.map((m) => {
            const mine = m.senderId !== peerId;
            return (
              <View key={m.id} style={[s.bubbleWrap, { alignSelf: mine ? 'flex-end' : 'flex-start' }]}>
                <View style={[s.bubble, mine ? s.mine : s.theirs]}>
                  <Text style={[s.msg, mine && { color: '#FFE9DA' }]}>{m.text}</Text>
                  <View style={s.meta}>
                    <Text style={[s.time, mine && { color: 'rgba(255,255,255,0.92)' }]}>{timeLabel(m.createdAt)}</Text>
                    {mine ? <CheckCheck size={14} color="rgba(255,255,255,0.95)" /> : null}
                  </View>
                </View>
              </View>
            );
          })}
          {error ? <Text style={s.error}>{error}</Text> : null}
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.quickRow}>
          {['تمام يا كابتن', 'ابعتلي القياسات', 'التمرين النهاردة إيه؟'].map((q) => (
            <Pressable key={q} style={s.quick} onPress={() => setDraft(q)}>
              <Text style={s.quickText}>{q}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={s.inputBar}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="اكتب رسالة..."
            placeholderTextColor={colors.textFaint}
            style={s.input}
            multiline
            onSubmitEditing={send}
          />
          <Pressable style={s.attach} onPress={() => notAvailable()}><Paperclip size={18} color={colors.textDim} /></Pressable>
          <Pressable style={[s.send, busy && { opacity: 0.6 }]} onPress={send}>
            <Send size={18} color="#fff" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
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
  error: { fontFamily: fonts.body, fontSize: size.tiny, color: '#F87171', textAlign: 'center', marginTop: 8 },
  quickRow: { flexDirection: 'row', gap: 6, paddingHorizontal: space.screenX, paddingBottom: 8, flexGrow: 0 },
  quick: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  quickText: { fontFamily: fonts.body, fontSize: 10, color: colors.textDim },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: space.screenX, paddingBottom: 14, paddingTop: 6 },
  input: { flex: 1, minHeight: 46, maxHeight: 110, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12, paddingTop: 12, paddingBottom: 12, color: colors.text, textAlign: 'right', fontFamily: fonts.body, fontSize: size.small },
  attach: { width: 44, height: 44, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  send: { width: 46, height: 46, borderRadius: 14, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
});
