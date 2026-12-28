import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Lock, Phone, ShieldCheck } from 'lucide-react-native';
import { Btn, Field, Screen } from '../components/ui';
import { GoogleButton } from '../components/GoogleButton';
import { auth, isApiConfigured } from '../data/store';
import { signInWithGoogle } from '../data/google';
import { colors, fonts, radius, size, softShadow } from '../theme/tokens';
import { t } from '../i18n';
import { ForgotPassword } from '../components/ForgotPassword';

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
      setError(t('النسخة دي مش متظبط عليها سيرفر، مش هتقدر تسجل دخول'));
      return;
    }
    if (!phone.trim() || !password) {
      setError(t('اكتب رقم الموبايل والباسورد'));
      return;
    }
    setBusy(true);
    try {
      await auth.login(phone.trim(), password);
      finish();
    } catch (err: any) {
      setError(err?.message ?? t('الرقم أو الباسورد غلط'));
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
      await auth.google(result.idToken, 'trainee');
      finish();
    } catch (err: any) {
      setError(err?.message ?? t('فشل تسجيل الدخول بجوجل'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen bottomPad={40}>
      <View style={s.head}>
        <Image source={require('../../assets/logo.jpg')} style={s.logo} />
        <Text style={s.kicker}>{t('سبورتاك')}</Text>
        <Text style={s.title}>{t('ادخل على حسابك')}</Text>
        <Text style={s.sub}>{t('سجّل دخولك برقم الموبايل والباسورد، أو كمل بجوجل.')}</Text>
      </View>

      <View style={{ marginTop: 26, gap: 16 }}>
        <View>
          <Text style={s.label}>{t('رقم الموبايل')}</Text>
          <Field
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="01xxxxxxxxx"
            autoCapitalize="none"
            icon={<Phone size={18} color={colors.faint} />}
          />
        </View>
        <View>
          <Text style={s.label}>{t('الباسورد')}</Text>
          <Field
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="••••••••"
            autoCapitalize="none"
            icon={<Lock size={18} color={colors.faint} />}
          />
        </View>
      </View>

      {error ? <Text style={s.error}>{error}</Text> : null}

      <ForgotPassword identifier={phone} />

      <View style={{ marginTop: 22, gap: 12 }}>
        <Btn label={busy ? t('لحظة…') : t('دخول')} onPress={submit} />
        <View style={s.orRow}>
          <View style={s.orLine} />
          <Text style={s.orText}>{t('أو')}</Text>
          <View style={s.orLine} />
        </View>
        <GoogleButton onPress={google} busy={busy} label={t('المتابعة بجوجل')} />
      </View>

      <View style={s.note}>
        <ShieldCheck size={16} color={colors.mint} />
        <Text style={s.noteText}>{t('بياناتك محفوظة ومش بتظهر لحد غير كابتنك.')}</Text>
      </View>

      <Pressable onPress={() => navigation?.navigate?.('Signup')} style={{ marginTop: 26, alignItems: 'center' }}>
        <Text style={s.have}>{t('لسه جديد؟')}<Text style={{ color: colors.primary, fontFamily: fonts.bold }}>{t('اعمل حساب')}</Text></Text>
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
  error: { fontFamily: fonts.body, fontSize: size.small, color: '#E5484D', textAlign: 'right', marginTop: 12 },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 2 },
  orLine: { flex: 1, height: 1, backgroundColor: colors.line },
  orText: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.faint },
  note: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 22, backgroundColor: colors.mintSoft, borderRadius: radius.md, padding: 13 },
  noteText: { flex: 1, fontFamily: fonts.body, fontSize: size.tiny, color: '#0B7A5C', textAlign: 'right' },
  have: { fontFamily: fonts.body, fontSize: size.small, color: colors.muted },
});
