import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ArrowRight, Check } from 'lucide-react-native';
import { Btn, Card, Screen } from '../components/ui';
import { request, isApiConfigured } from '../data/api';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

/**
 * The captain's own transfer details. The trainee pays into these numbers
 * directly, so each captain decides which of the four methods they accept.
 */

type Method = 'vodafone_cash' | 'orange_cash' | 'etisalat_cash' | 'instapay';

const METHODS: { key: Method; label: string; hint: string; placeholder: string }[] = [
  { key: 'vodafone_cash', label: t('فودافون كاش'), hint: t('رقم المحفظة'), placeholder: '01012345678' },
  { key: 'orange_cash', label: t('أورنج كاش'), hint: t('رقم المحفظة'), placeholder: '01112345678' },
  { key: 'etisalat_cash', label: t('اتصالات كاش'), hint: t('رقم المحفظة'), placeholder: '01112345678' },
  { key: 'instapay', label: t('إنستاباي'), hint: t('رقم الموبايل أو حساب إنستاباي'), placeholder: 'name@instapay' },
];

export const PaymentMethodsScreen: React.FC<any> = ({ navigation }) => {
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(isApiConfigured);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!isApiConfigured) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const result = await request<{ methods: { method: string; accountNumber: string }[] }>(
          '/api/captains/me/payment-methods'
        );
        const next: Record<string, string> = {};
        (result.methods || []).forEach((m) => {
          next[m.method] = m.accountNumber;
        });
        setValues(next);
      } catch (err: any) {
        setError(err?.message ?? t('مش قادر أجيب طرق الدفع'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const toggle = (key: Method) => {
    setSaved(false);
    setValues((prev) => {
      const next = { ...prev };
      if (next[key] !== undefined) delete next[key];
      else next[key] = '';
      return next;
    });
  };

  const change = (key: Method, value: string) => {
    setSaved(false);
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const save = async () => {
    if (busy) return;
    setError(null);
    setSaved(false);
    const methods = METHODS.filter((m) => values[m.key] !== undefined).map((m) => ({
      method: m.key,
      accountNumber: (values[m.key] || '').trim(),
    }));
    if (methods.some((m) => !m.accountNumber)) {
      setError(t('اكتب الرقم لكل طريقة مختارة'));
      return;
    }
    if (!isApiConfigured) {
      setSaved(true);
      return;
    }
    setBusy(true);
    try {
      await request('/api/captains/me/payment-methods', { method: 'PUT', body: { methods } });
      setSaved(true);
    } catch (err: any) {
      setError(err?.message ?? t('مش قادر أحفظ'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll bottomPad={40}>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>{t('طرق استلام الأرباح')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <Text style={s.sub}>{t('المتدرب بيحوّل على الرقم اللي بتكتبه هنا. اختار الطرق اللي بتقبلها واكتب رقم كل واحدة.')}</Text>

      {loading ? <ActivityIndicator style={{ marginTop: 30 }} color={colors.accent} /> : null}

      <View style={{ gap: 12, marginTop: 18 }}>
        {METHODS.map((m) => {
          const on = values[m.key] !== undefined;
          return (
            <Card key={m.key} style={{ gap: 10 }}>
              <Pressable onPress={() => toggle(m.key)} style={s.rowHead}>
                <View style={[s.check, on && s.checkOn]}>{on ? <Check size={14} color="#fff" /> : null}</View>
                <Text style={s.method}>{m.label}</Text>
              </Pressable>
              {on ? (
                <View style={{ gap: 6 }}>
                  <Text style={s.label}>{m.hint}</Text>
                  <TextInput
                    value={values[m.key]}
                    onChangeText={(v) => change(m.key, v)}
                    placeholder={m.placeholder}
                    placeholderTextColor={colors.textFaint}
                    keyboardType={m.key === 'instapay' ? 'default' : 'phone-pad'}
                    autoCapitalize="none"
                    style={s.input}
                  />
                </View>
              ) : null}
            </Card>
          );
        })}
      </View>

      {error ? <Text style={s.error}>{error}</Text> : null}
      {saved ? <Text style={s.ok}>{t('تم الحفظ')}</Text> : null}

      <View style={{ marginTop: 22 }}>
        <Btn label={busy ? t('بيحفظ…') : t('حفظ')} onPress={save} />
      </View>

      <Text style={s.note}>{t('الأرقام دي بتظهر للمتدربين اللي بيدفعوا أو مشتركين معاك بس. إحنا مش بنطلب أي PIN أو كلمة سر المحفظة.')}</Text>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.display, fontSize: 22, color: colors.text, textAlign: 'right' },
  sub: { fontFamily: fonts.body, fontSize: size.small, color: colors.textDim, textAlign: 'right', marginTop: 14, lineHeight: 20 },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  check: { width: 22, height: 22, borderRadius: 7, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceDown },
  checkOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  method: { fontFamily: fonts.medium, fontSize: size.body, color: colors.text, textAlign: 'right', flex: 1 },
  label: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right' },
  input: { height: 46, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surfaceDown, paddingHorizontal: space.x3, color: colors.text, fontFamily: fonts.body, fontSize: size.body, textAlign: 'right' },
  error: { fontFamily: fonts.body, fontSize: size.small, color: '#F87171', textAlign: 'right', marginTop: 14 },
  ok: { fontFamily: fonts.body, fontSize: size.small, color: colors.success, textAlign: 'right', marginTop: 14 },
  note: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textFaint, textAlign: 'right', marginTop: 18, lineHeight: 18 },
});
