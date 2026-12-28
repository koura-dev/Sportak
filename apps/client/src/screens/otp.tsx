import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { Btn, Screen } from '../components/ui';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';

export const OtpScreen: React.FC<any> = ({ navigation }) => {
  const [code] = useState(['4', '8', '1', '2']);
  const [seconds, setSeconds] = useState(45);
  useEffect(() => {
    const id = setInterval(() => setSeconds((v) => (v > 0 ? v - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <Screen bottomPad={40}>
      <Pressable onPress={() => navigation?.goBack?.()} style={s.back}><ArrowRight size={20} color={colors.ink2} /></Pressable>
      <Text style={s.kicker}>خطوة 2 من 2</Text>
      <Text style={s.title}>اكتب كود التحقق</Text>
      <Text style={s.sub}>بعتناه على واتساب على الرقم 010 9876 5432</Text>

      <View style={s.boxes}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[s.box, code[i] && s.boxFilled]}>
            <Text style={s.boxText}>{code[i] || ''}</Text>
          </View>
        ))}
      </View>

      <View style={s.resendRow}>
        <Text style={s.muted}>مستلمتش الكود؟</Text>
        <Text style={[s.resend, seconds > 0 && { color: colors.faint }]}>{seconds > 0 ? `إعادة الإرسال بعد ${seconds} ث` : 'أعد الإرسال'}</Text>
      </View>

      <View style={{ marginTop: 26 }}>
        <Btn label="تأكيد ودخول" onPress={() => navigation?.replace?.('Tabs')} />
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', marginTop: 8, ...softShadow },
  kicker: { fontFamily: fonts.medium, fontSize: size.small, color: colors.primary, textAlign: 'right', marginTop: 24 },
  title: { fontFamily: fonts.display, fontSize: 26, color: colors.ink, textAlign: 'right', marginTop: 6 },
  sub: { fontFamily: fonts.body, fontSize: size.body, color: colors.muted, textAlign: 'right', marginTop: 8 },
  boxes: { flexDirection: 'row', gap: 10, marginTop: 28, justifyContent: 'center' },
  box: { width: 66, height: 72, borderRadius: radius.md, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  boxFilled: { backgroundColor: colors.primarySoft, borderWidth: 1.5, borderColor: colors.primary },
  boxText: { fontFamily: fonts.display, fontSize: 26, color: colors.ink },
  resendRow: { flexDirection: 'row', gap: 6, justifyContent: 'center', marginTop: 18 },
  muted: { fontFamily: fonts.body, fontSize: size.small, color: colors.muted },
  resend: { fontFamily: fonts.bold, fontSize: size.small, color: colors.primary },
});
