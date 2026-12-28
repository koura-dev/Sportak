import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { request } from '../data/api';
import { colors, fonts, radius, size } from '../theme/tokens';
import { t } from '../i18n';

/**
 * Password reset, in two steps: ask for a code, then use it.
 *
 * The request endpoint answers the same way whether or not the account exists,
 * so nothing here reveals which numbers or addresses are registered.
 */
export const ForgotPassword: React.FC<{ identifier?: string }> = ({ identifier }) => {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [who, setWho] = useState(identifier ?? '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ask = async () => {
    if (busy) return;
    setError(null);
    setNote(null);
    setBusy(true);
    try {
      const res = await request<{ message?: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: { identifier: who.trim() },
      });
      setNote(res?.message ?? t('لو البيانات دي مسجلة عندنا، بعتنالك كود إعادة التعيين على الإيميل.'));
      setStep('reset');
    } catch (err: any) {
      setError(err?.message ?? t('حاول تاني'));
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (busy) return;
    setError(null);
    setNote(null);
    setBusy(true);
    try {
      const res = await request<{ message?: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: { token: code.trim(), password },
      });
      setNote(res?.message ?? t('كلمة السر اتغيرت. تقدر تسجل دخول بالكلمة الجديدة.'));
      setCode('');
      setPassword('');
    } catch (err: any) {
      setError(err?.message ?? t('حاول تاني'));
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <Pressable onPress={() => setOpen(true)} style={s.linkWrap}>
        <Text style={s.link}>{t('نسيت كلمة السر؟')}</Text>
      </Pressable>
    );
  }

  return (
    <View style={s.card}>
      <Text style={s.title}>{t('إعادة تعيين كلمة السر')}</Text>

      {step === 'request' ? (
        <>
          <Text style={s.hint}>{t('اكتب رقم موبايلك أو إيميلك، وهنبعتلك كود على الإيميل المسجل.')}</Text>
          <Text style={s.label}>{t('رقم الموبايل أو الإيميل')}</Text>
          <TextInput
            value={who}
            onChangeText={setWho}
            placeholder="01xxxxxxxxx"
            placeholderTextColor={colors.textFaint}
            autoCapitalize="none"
            style={s.input}
          />
          <Pressable style={[s.btn, busy && s.btnBusy]} onPress={ask} disabled={busy}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>{t('ابعت الكود')}</Text>}
          </Pressable>
        </>
      ) : (
        <>
          <Text style={s.hint}>{t('افتح الإيميل، واكتب الكود اللي وصلك وكلمة السر الجديدة.')}</Text>
          <Text style={s.label}>{t('الكود')}</Text>
          <TextInput
            value={code}
            onChangeText={setCode}
            placeholder="xxxxxxxx"
            placeholderTextColor={colors.textFaint}
            autoCapitalize="none"
            style={s.input}
          />
          <Text style={s.label}>{t('كلمة السر الجديدة')}</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            placeholderTextColor={colors.textFaint}
            secureTextEntry
            autoCapitalize="none"
            style={s.input}
          />
          <Pressable style={[s.btn, busy && s.btnBusy]} onPress={save} disabled={busy}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>{t('احفظ كلمة السر')}</Text>}
          </Pressable>
        </>
      )}

      {note ? <Text style={s.note}>{note}</Text> : null}
      {error ? <Text style={s.error}>{error}</Text> : null}

      <Pressable
        onPress={() => {
          setOpen(false);
          setStep('request');
          setError(null);
          setNote(null);
        }}
        style={s.linkWrap}
      >
        <Text style={s.link}>{t('رجوع')}</Text>
      </Pressable>
    </View>
  );
};

const s = StyleSheet.create({
  linkWrap: { alignSelf: 'flex-end', paddingVertical: 8 },
  link: { fontFamily: fonts.medium, fontSize: size.small, color: colors.accent, textAlign: 'right' },
  card: {
    marginTop: 14,
    padding: 16,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 8,
  },
  title: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.text, textAlign: 'right' },
  hint: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', lineHeight: 18 },
  label: { fontFamily: fonts.medium, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 4 },
  input: {
    fontFamily: fonts.body,
    fontSize: size.body,
    color: colors.text,
    textAlign: 'right',
    backgroundColor: colors.bg,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    height: 46,
  },
  btn: {
    marginTop: 8,
    height: 46,
    borderRadius: radius.sm,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnBusy: { opacity: 0.7 },
  btnText: { fontFamily: fonts.bold, fontSize: size.small, color: '#fff' },
  note: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.success, textAlign: 'right', lineHeight: 18 },
  error: { fontFamily: fonts.body, fontSize: size.tiny, color: '#F87171', textAlign: 'right', lineHeight: 18 },
});
