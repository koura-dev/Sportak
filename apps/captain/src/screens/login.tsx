import React, { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Lock, Phone, ShieldCheck } from 'lucide-react-native';
import { Btn, Field, Screen } from '../components/ui';
import { GoogleButton } from '../components/GoogleButton';
import { auth, isApiConfigured } from '../data/store';
import { signInWithGoogle } from '../data/google';
import { colors, fonts, radius, size, space } from '../theme/tokens';

export const LoginScreen: React.FC<any> = ({ navigation }) => {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finish = () => {
    navigation?.reset?.({ index: 0, routes: [{ name: 'Tabs' }] });
  };

  const submit = async () => {
    if (busy) return;
    setError(null);
    if (!isApiConfigured) {
      // A build with no server configured still opens the demo.
      navigation?.navigate?.('Otp');
      return;
    }
    if (!phone.trim() || !password) {
      setError('اكتب رقم الموبايل والباسورد');
      return;
    }
    setBusy(true);
    try {
      await auth.login(phone.trim(), password);
      finish();
    } catch (err: any) {
      setError(err?.message ?? 'الرقم أو الباسورد غلط');
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const result = await signInWithGoogle();
      if ('cancelled' in result) return;
      if ('error' in result) {
        setError(result.error);
        return;
      }
      await auth.google(result.idToken, 'captain');
      finish();
    } catch (err: any) {
      setError(err?.message ?? 'فشل تسجيل الدخول بجوجل');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll bottomPad={40}>
      <View style={s.head}>
        <Image source={require('../../assets/logo.jpg')} style={s.logo} />
        <Text style={s.kicker}>سبورتاك كابتن</Text>
        <Text style={s.title}>ادخل على حسابك</Text>
        <Text style={s.sub}>سجّل دخولك برقم الموبايل والباسورد، أو كمل بجوجل.</Text>
      </View>

      <View style={{ marginTop: 26, gap: 16 }}>
        <Field
          label="رقم الموبايل"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="01xxxxxxxxx"
          autoCapitalize="none"
          icon={<Phone size={18} color={colors.textFaint} />}
        />
        <Field
          label="الباسورد"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="••••••••"
          autoCapitalize="none"
          icon={<Lock size={18} color={colors.textFaint} />}
        />
      </View>

      {error ? <Text style={s.error}>{error}</Text> : null}

      <View style={{ marginTop: 22, gap: 12 }}>
        <Btn label={busy ? 'لحظة…' : 'دخول'} onPress={submit} />
        <View style={s.orRow}>
          <View style={s.orLine} />
          <Text style={s.orText}>أو</Text>
          <View style={s.orLine} />
        </View>
        <GoogleButton onPress={google} busy={busy} label="المتابعة بجوجل" />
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
  error: { fontFamily: fonts.body, fontSize: size.small, color: '#F87171', textAlign: 'right', marginTop: 12 },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 2 },
  orLine: { flex: 1, height: 1, backgroundColor: colors.line },
  orText: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textFaint },
  note: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 22, backgroundColor: colors.successSoft, borderWidth: 1, borderColor: 'rgba(34,211,154,0.22)', borderRadius: radius.md, padding: 12 },
  noteText: { flex: 1, fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', lineHeight: 18 },
  bottom: { flexDirection: 'row', gap: 6, justifyContent: 'center', marginTop: 26 },
  bottomText: { fontFamily: fonts.body, fontSize: size.small, color: colors.textDim },
  bottomLink: { fontFamily: fonts.bold, fontSize: size.small, color: colors.accent },
});
