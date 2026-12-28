import React, { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, CheckCheck, Paperclip, Phone, Send } from 'lucide-react-native';
import { Avatar } from '../components/ui';
import { thread as demoThread } from '../data/mock';
import { chat as chatApi, isApiConfigured, type Message } from '../data/store';
import { conversationChannel, subscribe } from '../data/realtime';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

const timeLabel = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const h = d.getHours();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`;
};

const demoMessages: Message[] = demoThread.map((m: any, i: number) => ({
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
          <Pressable style={s.icon} onPress={() => navigation?.goBack?.()}><ArrowRight size={20} color={colors.ink2} /></Pressable>
          <Avatar name={peerName} size={38} />
          <View style={{ flex: 1 }}>
            <Text style={s.name} numberOfLines={1}>{peerName}</Text>
            <Text style={s.status}>{peerTyping ? 'بيكتب…' : isApiConfigured ? 'متصل' : 'نسخة تجريبية'}</Text>
          </View>
          <Pressable style={s.icon} onPress={() => notAvailable()}><Phone size={17} color={colors.ink2} /></Pressable>
        </View>

        <ScrollView ref={scrollRef} contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
          <View style={s.dayChip}><Text style={s.dayText}>النهاردة</Text></View>
          {messages.map((m) => {
            const mine = m.senderId !== peerId;
            return (
              <View key={m.id} style={[s.wrap, { alignSelf: mine ? 'flex-end' : 'flex-start' }]}>
                <View style={[s.bubble, mine ? s.mine : s.theirs]}>
                  <Text style={[s.msg, mine && { color: '#fff' }]}>{m.text}</Text>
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
            placeholderTextColor={colors.faint}
            style={s.input}
            multiline
            onSubmitEditing={send}
          />
          <Pressable style={s.attach} onPress={() => notAvailable()}><Paperclip size={18} color={colors.ink2} /></Pressable>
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
  error: { fontFamily: fonts.body, fontSize: size.tiny, color: '#E5484D', textAlign: 'center', marginTop: 8 },
  quickRow: { flexDirection: 'row', gap: 6, paddingHorizontal: space.screenX, paddingBottom: 8, flexGrow: 0 },
  quick: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: colors.white, ...softShadow },
  quickText: { fontFamily: fonts.body, fontSize: 10, color: colors.ink2 },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: space.screenX, paddingBottom: 14 },
  input: { flex: 1, minHeight: 48, maxHeight: 110, borderRadius: 16, backgroundColor: colors.white, paddingHorizontal: 14, paddingTop: 13, paddingBottom: 13, color: colors.ink, textAlign: 'right', fontFamily: fonts.body, fontSize: size.small, ...softShadow },
  attach: { width: 46, height: 46, borderRadius: 16, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  send: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
