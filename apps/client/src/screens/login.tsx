import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Phone, ShieldCheck } from 'lucide-react-native';
import { Btn, Field, Screen } from '../components/ui';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';

export const LoginScreen: React.FC<any> = ({ navigation }) => {
  const [phone, setPhone] = useState('010 9876 5432');
  return (
    <Screen bottomPad={40}>
      <View style={s.head}>
        <Image source={require('../../assets/logo.jpg')} style={s.logo} />
        <Text style={s.kicker}>سبورتاك</Text>
        <Text style={s.title}>ادخل على حسابك</Text>
        <Text style={s.sub}>هنبعتلك كود تحقق على واتساب عشان نأكد رقمك.</Text>
      </View>

      <View style={{ marginTop: 28 }}>
        <Text style={s.label}>رقم الموبايل</Text>
        <Field value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="01xxxxxxxxx" icon={<Phone size={18} color={colors.faint} />} />
        <View style={s.hintRow}>
          <View style={s.flag}><Text style={s.flagText}>+20</Text></View>
          <Text style={s.hint}>رقم مصري · الكود بيوصلك على واتساب</Text>
        </View>
      </View>

      <View style={{ marginTop: 24 }}>
        <Btn label="ابعت كود التحقق" onPress={() => navigation?.navigate?.('Otp')} />
      </View>

      <View style={s.note}>
        <ShieldCheck size={16} color={colors.mint} />
        <Text style={s.noteText}>بياناتك محفوظة ومش بتظهر لحد غير كابتنك.</Text>
      </View>

      <Pressable onPress={() => navigation?.navigate?.('Signup')} style={{ marginTop: 26, alignItems: 'center' }}>
        <Text style={s.have}>لسه جديد؟ <Text style={{ color: colors.primary, fontFamily: fonts.bold }}>اعمل حساب</Text></Text>
      </Pressable>
    </Screen>
  );
};

const s = StyleSheet.create({
  head: { marginTop: 24 },
  logo: { width: 54, height: 54, borderRadius: 18 },
  kicker: { fontFamily: fonts.medium, fontSize: size.small, color: colors.primary, marginTop: 16, textAlign: 'right' },
  title: { fontFamily: fonts.display, fontSize: 26, color: colors.ink, textAlign: 'right', marginTop: 6 },
  sub: { fontFamily: fonts.body, fontSize: size.body, color: colors.muted, textAlign: 'right', marginTop: 8, lineHeight: 21 },
  label: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink2, textAlign: 'right', marginBottom: 8 },
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  flag: { paddingHorizontal: 8, height: 24, borderRadius: 8, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  flagText: { fontFamily: fonts.medium, fontSize: size.tiny, color: colors.ink2 },
  hint: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.faint },
  note: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 22, backgroundColor: colors.mintSoft, borderRadius: radius.md, padding: 13 },
  noteText: { flex: 1, fontFamily: fonts.body, fontSize: size.tiny, color: '#0B7A5C', textAlign: 'right' },
  have: { fontFamily: fonts.body, fontSize: size.small, color: colors.muted },
});
