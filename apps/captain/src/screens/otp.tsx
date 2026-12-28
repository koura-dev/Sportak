import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { Btn, Screen } from '../components/ui';
import { colors, fonts, radius, size, space } from '../theme/tokens';

export const OtpScreen: React.FC<any> = ({ navigation }) => {
  const [code, setCode] = useState(['4', '8', '1', '2']);
  const [seconds, setSeconds] = useState(45);

  useEffect(() => {
    const id = setInterval(() => setSeconds((v) => (v > 0 ? v - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);

  const boxes = [0, 1, 2, 3];
  return (
    <Screen scroll bottomPad={40}>
      <Pressable onPress={() => navigation?.goBack?.()} style={s.back}>
        <ArrowRight size={20} color={colors.textDim} />
      </Pressable>

      <Text style={s.kicker}>خطوة 2 من 2</Text>
      <Text style={s.title}>اكتب كود التحقق</Text>
      <Text style={s.sub}>بعتناه على واتساب على الرقم 010 2345 6789</Text>

      <View style={s.boxes}>
        {boxes.map((i) => (
          <View key={i} style={[s.box, code[i] ? s.boxFilled : null]}>
            <Text style={s.boxText}>{code[i] || ''}</Text>
          </View>
        ))}
      </View>

      <View style={s.resendRow}>
        <Text style={s.resendMuted}>مستلمتش الكود؟</Text>
        <Pressable disabled={seconds > 0} onPress={() => setSeconds(45)}>
          <Text style={[s.resend, seconds > 0 && { color: colors.textFaint }]}>
            {seconds > 0 ? `إعادة الإرسال بعد ${seconds} ث` : 'أعد الإرسال'}
          </Text>
        </Pressable>
      </View>

      <View style={{ marginTop: 26 }}>
        <Btn label="تأكيد ودخول" onPress={() => navigation?.replace?.('Tabs')} />
      </View>

      <View style={s.alt}>
        <Text style={s.altText}>تحب نبعته على SMS بدل واتساب؟</Text>
        <Text style={s.altLink}>تبديل</Text>
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  kicker: { fontFamily: fonts.medium, fontSize: size.small, color: colors.accent, textAlign: 'right', marginTop: 24 },
  title: { fontFamily: fonts.display, fontSize: 26, color: colors.text, textAlign: 'right', marginTop: 6 },
  sub: { fontFamily: fonts.body, fontSize: size.body, color: colors.textDim, textAlign: 'right', marginTop: 8 },
  boxes: { flexDirection: 'row', gap: 10, marginTop: 30, justifyContent: 'center' },
  box: { width: 64, height: 70, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surfaceDown, alignItems: 'center', justifyContent: 'center' },
  boxFilled: { borderColor: colors.accentLine, backgroundColor: colors.accentSoft },
  boxText: { fontFamily: fonts.display, fontSize: 26, color: colors.text },
  resendRow: { flexDirection: 'row', gap: 6, justifyContent: 'center', marginTop: 20, alignItems: 'center' },
  resendMuted: { fontFamily: fonts.body, fontSize: size.small, color: colors.textDim },
  resend: { fontFamily: fonts.bold, fontSize: size.small, color: colors.accent },
  alt: { flexDirection: 'row', gap: 6, justifyContent: 'center', marginTop: 24 },
  altText: { fontFamily: fonts.body, fontSize: size.small, color: colors.textFaint },
  altLink: { fontFamily: fonts.bold, fontSize: size.small, color: colors.textDim },
});
