import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Lock, Phone, Target, User } from 'lucide-react-native';
import { Btn, Chip, Field, Screen } from '../components/ui';
import { GoogleButton } from '../components/GoogleButton';
import { auth, isApiConfigured } from '../data/store';
import { signInWithGoogle } from '../data/google';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { t } from '../i18n';

const goals = [t('أخس وزن'), t('أضخم عضل'), t('أشد الجسم'), t('أتحسن في رياضة'), t('لياقة عامة')];
const levels = [t('مبتدئ'), t('متوسط'), t('متقدم')];

export const SignupScreen: React.FC<any> = ({ navigation }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [goal, setGoal] = useState(t('أشد الجسم'));
  const [level, setLevel] = useState(t('متوسط'));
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
      navigation?.replace?.('Tabs');
      return;
    }
    if (!name.trim() || !phone.trim() || password.length < 8) {
      setError(t('اكتب الاسم والموبايل وباسورد 8 حروف على الأقل'));
      return;
    }
    setBusy(true);
    try {
      const created = await auth.register({
        role: 'trainee',
        name: name.trim(),
        phone: phone.trim(),
        password,
        goal,
        level,
        email: email.trim() || undefined,
      });
      if ((created as any)?.verification?.sent) {
        setPendingEmail(email.trim());
        return;
      }
      navigation?.reset?.({ index: 0, routes: [{ name: 'Tabs' }] });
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
      await auth.google(result.idToken, 'trainee');
      navigation?.reset?.({ index: 0, routes: [{ name: 'Tabs' }] });
    } catch (err: any) {
      setError(err?.message ?? t('فشل تسجيل الدخول بجوجل'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen bottomPad={40}>
      <View style={s.top}>
        <Pressable onPress={() => navigation?.goBack?.()} style={s.back}><ArrowRight size={20} color={colors.ink2} /></Pressable>
        <Text style={s.step}>1 / 2</Text>
      </View>
      <Text style={s.title}>{t('بياناتك وهدفك')}</Text>
      <Text style={s.sub}>{t('الكابتن بيستخدم البيانات دي عشان يبني برنامجك من أول أسبوع.')}</Text>

      <View style={{ marginTop: 24, gap: 16 }}>
        <View>
          <Text style={s.label}>{t('الاسم')}</Text>
          <Field value={name} onChangeText={setName} placeholder={t('اسمك')} icon={<User size={18} color={colors.faint} />} />
        </View>
        <View>
          <Text style={s.label}>{t('رقم الموبايل')}</Text>
          <Field
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="01xxxxxxxxx"
            icon={<Phone size={18} color={colors.faint} />}
          />
        </View>
        <View>
          <Text style={s.label}>{t((t('الإيميل (اختياري)')))}</Text>
          <Field
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="name@example.com"
          />
        </View>
        <View>
          <Text style={s.label}>{t('الباسورد')}</Text>
          <Field
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder={t('8 حروف على الأقل')}
            icon={<Lock size={18} color={colors.faint} />}
          />
        </View>
        <View>
          <Text style={s.label}>{t('هدفك')}</Text>
          <View style={s.chips}>
            {goals.map((g) => <Chip key={g} label={g} active={goal === g} onPress={() => setGoal(g)} />)}
          </View>
        </View>
        <View>
          <Text style={s.label}>{t('مستواك')}</Text>
          <View style={s.chips}>
            {levels.map((l) => <Chip key={l} label={l} active={level === l} onPress={() => setLevel(l)} />)}
          </View>
        </View>
        <View style={s.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={s.icon}><Target size={17} color={colors.mint} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.cardTitle}>{t('هدفك في 3 شهور')}</Text>
              <Text style={s.cardSub}>{goal} · {level}</Text>
            </View>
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

      <View style={{ marginTop: 24 }}>
        <Btn label={busy ? t('لحظة…') : t('إنشاء الحساب')} onPress={next} />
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
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  step: { fontFamily: fonts.kufi, fontSize: size.small, color: colors.faint, letterSpacing: 1 },
  title: { fontFamily: fonts.display, fontSize: 25, color: colors.ink, textAlign: 'right', marginTop: 20 },
  sub: { fontFamily: fonts.body, fontSize: size.small, color: colors.muted, textAlign: 'right', marginTop: 8, lineHeight: 20 },
  label: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink2, textAlign: 'right', marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: { backgroundColor: colors.white, borderRadius: radius.md, padding: 14, ...softShadow },
  icon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.mintSoft, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  cardSub: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 2 },
  error: { fontFamily: fonts.body, fontSize: size.small, color: '#E5484D', textAlign: 'right', marginTop: 14 },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  orLine: { flex: 1, height: 1, backgroundColor: 'rgba(0,0,0,0.08)' },
  orText: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.faint },
});
