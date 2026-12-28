import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Phone, ShieldCheck } from 'lucide-react-native';
import { Btn, Field, Screen } from '../components/ui';
import { colors, fonts, radius, size, space } from '../theme/tokens';

export const LoginScreen: React.FC<any> = ({ navigation }) => {
  const [phone, setPhone] = useState('010 2345 6789');
  return (
    <Screen scroll bottomPad={40}>
      <View style={s.head}>
        <Image source={require('../../assets/logo.jpg')} style={s.logo} />
        <Text style={s.kicker}>سبورتاك كابتن</Text>
        <Text style={s.title}>ادخل على حسابك</Text>
        <Text style={s.sub}>هنبعتلك كود تحقق على واتساب عشان نتأكد إن الرقم بتاعك.</Text>
      </View>

      <View style={{ marginTop: 30 }}>
        <Field
          label="رقم الموبايل"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="01xxxxxxxxx"
          icon={<Phone size={18} color={colors.textFaint} />}
        />
        <View style={s.helper}>
          <View style={s.flag}><Text style={s.flagText}>+20</Text></View>
          <Text style={s.helperText}>رقم مصري · كود التحقق بيوصلك على واتساب</Text>
        </View>
      </View>

      <View style={{ marginTop: 26 }}>
        <Btn label="ابعت كود التحقق" onPress={() => navigation?.navigate?.('Otp')} />
      </View>

      <View style={s.note}>
        <ShieldCheck size={16} color={colors.success} />
        <Text style={s.noteText}>
          بياناتك محفوظة ومش بتظهر لأي حد غير المتدربين المشتركين معاك.
        </Text>
      </View>

      <View style={s.bottom}>
        <Text style={s.bottomText}>لسه مش كابتن في سبورتاك؟</Text>
        <Pressable onPress={() => navigation?.navigate?.('SignupBasic')}>
          <Text style={s.bottomLink}>سجّل ككابتن</Text>
        </Pressable>
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  head: { marginTop: 26 },
  logo: { width: 52, height: 52, borderRadius: 15, borderWidth: 1, borderColor: colors.line },
  kicker: { fontFamily: fonts.medium, fontSize: size.small, color: colors.accent, marginTop: 18, textAlign: 'right' },
  title: { fontFamily: fonts.display, fontSize: 26, color: colors.text, textAlign: 'right', marginTop: 6 },
  sub: { fontFamily: fonts.body, fontSize: size.body, color: colors.textDim, textAlign: 'right', marginTop: 8, lineHeight: 21 },
  helper: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, justifyContent: 'flex-start' },
  flag: { paddingHorizontal: 8, height: 24, borderRadius: 8, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  flagText: { fontFamily: fonts.medium, fontSize: size.tiny, color: colors.textDim },
  helperText: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textFaint },
  note: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 22, backgroundColor: colors.successSoft, borderWidth: 1, borderColor: 'rgba(34,211,154,0.22)', borderRadius: radius.md, padding: 12 },
  noteText: { flex: 1, fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', lineHeight: 18 },
  bottom: { flexDirection: 'row', gap: 6, justifyContent: 'center', marginTop: 34 },
  bottomText: { fontFamily: fonts.body, fontSize: size.small, color: colors.textDim },
  bottomLink: { fontFamily: fonts.bold, fontSize: size.small, color: colors.accent },
});
