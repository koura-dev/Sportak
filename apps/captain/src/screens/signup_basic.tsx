import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, ChevronDown, Lock, Phone, User } from 'lucide-react-native';
import { Btn, Chip, Field, Screen } from '../components/ui';
import { GoogleButton } from '../components/GoogleButton';
import { auth, isApiConfigured } from '../data/store';
import { signInWithGoogle } from '../data/google';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

const sports = [t('كمال أجسام'), t('لياقة وتخسيس'), t('كروسفيت'), t('ملاكمة'), t('سباحة'), t('تغذية')];

export const SignupBasicScreen: React.FC<any> = ({ navigation }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [sport, setSport] = useState(t('كمال أجسام'));
  const [email, setEmail] = useState('');
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resend = async () => {
    try {
      await auth.resendVerification();
      setResent(true);
    } catch (err: any) {
      setError(err?.message ?? t('مش قادر أبعت تاني'));
    }
  };

  const next = async () => {
    if (busy) return;
    setError(null);
    if (!isApiConfigured) {
      navigation?.navigate?.('SignupProfile');
      return;
    }
    if (!name.trim() || !phone.trim() || password.length < 8) {
      setError(t('اكتب الاسم والموبايل وباسورد 8 حروف على الأقل'));
      return;
    }
    setBusy(true);
    try {
      const created = await auth.register({
        role: 'captain',
        name: name.trim(),
        phone: phone.trim(),
        password,
        sport,
        email: email.trim() || undefined,
      });
      if ((created as any)?.verification?.sent) {
        setPendingEmail(email.trim());
        return;
      }
      navigation?.navigate?.('SignupProfile');
    } catch (err: any) {
      setError(err?.message ?? t('مش قادر أعمل الحساب'));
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
      navigation?.reset?.({ index: 0, routes: [{ name: 'Tabs' }] });
    } catch (err: any) {
      setError(err?.message ?? t('فشل تسجيل الدخول بجوجل'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll bottomPad={40}>
      <View style={s.top}>
        <Pressable onPress={() => navigation?.goBack?.()} style={s.back}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.step}>1 / 3</Text>
      </View>

      <Text style={s.title}>{t('بياناتك الأساسية')}</Text>
      <Text style={s.sub}>{t('اكتب بياناتك زي ما هيظهر للمتدربين في بروفايلك.')}</Text>

      <View style={{ marginTop: 26, gap: 18 }}>
        <Field
          label={t('الاسم الكامل')}
          value={name}
          onChangeText={setName}
          placeholder={t('اسمك')}
          icon={<User size={18} color={colors.textFaint} />}
        />
        <Field
          label={t('رقم الموبايل')}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="01xxxxxxxxx"
          icon={<Phone size={18} color={colors.textFaint} />}
        />
        <Field
          label={t((t('الإيميل (اختياري)')))}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder="name@example.com"
        />
        <Field
          label={t('الباسورد')}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder={t('8 حروف على الأقل')}
          icon={<Lock size={18} color={colors.textFaint} />}
        />

        <View style={{ gap: 8 }}>
          <Text style={s.label}>{t('المحافظة')}</Text>
          <View style={s.select}>
            <ChevronDown size={18} color={colors.textFaint} />
            <Text style={s.selectText}>{t('الدقهلية — المنصورة')}</Text>
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Text style={s.label}>{t('الرياضة الأساسية')}</Text>
          <View style={s.chips}>
            {sports.map((sp) => (
              <Chip key={sp} label={sp} active={sport === sp} onPress={() => setSport(sp)} />
            ))}
          </View>
        </View>
      </View>

      {error ? <Text style={s.error}>{error}</Text> : null}

      {pendingEmail ? (
        <View style={{ marginTop: 16, padding: 14, borderRadius: 14, backgroundColor: 'rgba(34,211,154,0.10)', gap: 8 }}>
          <Text style={{ fontSize: 14, fontWeight: '600', textAlign: 'right' }}>
            {t('بعتنالك رابط تأكيد على')}{pendingEmail}
          </Text>
          <Text style={{ fontSize: 12, textAlign: 'right', opacity: 0.75 }}>{t('افتح الإيميل واضغط على الرابط عشان تأكد حسابك. تقدر تكمل في التطبيق عادي.')}</Text>
          <Pressable onPress={resend}>
            <Text style={{ fontSize: 13, fontWeight: '700', textAlign: 'right', color: '#F97316' }}>
              {resent ? t('اتبعت تاني ✓') : t('إعادة إرسال الرابط')}
            </Text>
          </Pressable>
        </View>
      ) : null}

      <View style={s.foot}>
        <Btn label={busy ? t('لحظة…') : t('التالي')} onPress={next} />
      </View>

      <View style={{ marginTop: 14, gap: 10 }}>
        <View style={s.orRow}>
          <View style={s.orLine} />
          <Text style={s.orText}>{t('أو')}</Text>
          <View style={s.orLine} />
        </View>
        <GoogleButton onPress={google} busy={busy} label={t('إنشاء حساب بجوجل')} />
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  step: { fontFamily: fonts.kufi, fontSize: size.small, color: colors.textFaint, letterSpacing: 1 },
  title: { fontFamily: fonts.display, fontSize: 25, color: colors.text, textAlign: 'right', marginTop: 22 },
  sub: { fontFamily: fonts.body, fontSize: size.small, color: colors.textDim, textAlign: 'right', marginTop: 8, lineHeight: 20 },
  label: { fontFamily: fonts.medium, fontSize: size.small, color: colors.textDim, textAlign: 'right' },
  select: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 52, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surfaceDown, paddingHorizontal: space.x3 },
  selectText: { fontFamily: fonts.body, fontSize: size.body, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  foot: { marginTop: 30 },
  error: { fontFamily: fonts.body, fontSize: size.small, color: '#F87171', textAlign: 'right', marginTop: 14 },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  orLine: { flex: 1, height: 1, backgroundColor: colors.line },
  orText: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textFaint },
});
