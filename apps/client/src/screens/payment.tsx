import React, { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ArrowRight, ImagePlus, Receipt } from 'lucide-react-native';
import { Btn, Card, Pill, Screen } from '../components/ui';
import { isApiConfigured } from '../data/api';
import { subscriptions } from '../data/store';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';
import { t } from '../i18n';

const METHOD_LABEL: Record<string, string> = {
  vodafone_cash: t('فودافون كاش'),
  orange_cash: t('أورنج كاش'),
  etisalat_cash: t('اتصالات كاش'),
  instapay: t('إنستاباي'),
};

function loadPicker(): any | null {
  try {
    return require('expo-image-picker');
  } catch {
    return null;
  }
}

export const PaymentScreen: React.FC<any> = ({ navigation, route }) => {
  const planId: string = route?.params?.planId ?? '';
  const amount: number = route?.params?.planPrice ?? 0;
  const method: string = route?.params?.method ?? 'vodafone_cash';
  const accountNumber: string = route?.params?.accountNumber ?? '';

  const [reference, setReference] = useState('');
  const [receipt, setReceipt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pickReceipt = async () => {
    if (picking) return;
    setError(null);
    const picker = loadPicker();
    if (!picker) {
      setError(t('رفع الصور مش متاح في النسخة دي، اكتب رقم عملية التحويل'));
      return;
    }
    setPicking(true);
    try {
      const permission = await picker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError(t('محتاجين إذن الصور عشان ترفع الإيصال'));
        return;
      }
      const result = await picker.launchImageLibraryAsync({
        mediaTypes: picker.MediaTypeOptions?.Images ?? 'images',
        quality: 0.5,
        base64: true,
      });
      if (result.canceled || !result.assets?.length) return;
      const asset = result.assets[0];
      if (!asset.base64) {
        setError(t('مش قادر أقرا الصورة، جرب صورة تانية'));
        return;
      }
      const mime = asset.mimeType || 'image/jpeg';
      const dataUrl = `data:${mime};base64,${asset.base64}`;
      if (dataUrl.length > 1_500_000) {
        setError(t('الصورة كبيرة، جرب صورة أصغر'));
        return;
      }
      setReceipt(dataUrl);
    } catch (err: any) {
      setError(err?.message ?? t('مش قادر أفتح الصور'));
    } finally {
      setPicking(false);
    }
  };

  const submit = async () => {
    if (busy) return;
    setError(null);
    if (!reference.trim() && !receipt) {
      setError(t('اكتب رقم عملية التحويل أو ارفع صورة الإيصال'));
      return;
    }
    if (!isApiConfigured || !planId) {
      navigation?.navigate?.('PaymentPending');
      return;
    }
    setBusy(true);
    try {
      const result = await subscriptions.create({
        planId,
        paymentMethod: method as any,
        reference: reference.trim() || undefined,
        receiptUrl: receipt ?? undefined,
      } as any);
      navigation?.navigate?.('PaymentPending', { subscriptionId: result.subscription?.id });
    } catch (err: any) {
      setError(err?.message ?? t('الطلب مبعتش، جرب تاني'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen bottomPad={120}>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}><ArrowRight size={20} color={colors.ink2} /></Pressable>
        <Text style={s.title}>{t('الدفع')}</Text>
        <View style={{ width: 42 }} />
      </View>

      <Card style={{}}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={s.label}>{t('حوّل المبلغ ده')}</Text>
          <Pill label={METHOD_LABEL[method] ?? method} tone="primary" />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, justifyContent: 'flex-start' }}>
          <Text style={s.amount}>{amount}</Text>
          <Text style={s.currency}>{t('ج.م')}</Text>
        </View>
        <View style={s.divider} />
        <Text style={s.label}>{t('على رقم الكابتن')}</Text>
        <View style={s.copyRow}>
          <Text style={s.number}>{accountNumber || '—'}</Text>
        </View>
        <Text style={s.hint}>{t('التحويل بيروح للكابتن على رقمه هو. إحنا مش بنطلب أي PIN أو كلمة سر المحفظة.')}</Text>
      </Card>

      <Text style={s.section}>{t('رقم عملية التحويل')}</Text>
      <TextInput
        value={reference}
        onChangeText={setReference}
        placeholder={t('مثال: 778812')}
        placeholderTextColor={colors.faint}
        autoCapitalize="none"
        style={s.input}
      />

      <Text style={s.section}>{t((t('صورة الإيصال (اختياري)')))}</Text>
      <Pressable style={[s.upload, receipt && s.uploadDone]} onPress={pickReceipt}>
        {receipt ? (
          <Image source={{ uri: receipt }} style={s.preview} resizeMode="cover" />
        ) : picking ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <>
            <ImagePlus size={22} color={colors.primary} />
            <Text style={s.uploadTitle}>{t('اختار صورة الإيصال')}</Text>
            <Text style={s.uploadSub}>{t('JPG أو PNG')}</Text>
          </>
        )}
      </Pressable>

      <Card style={{ marginTop: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={s.icon}><Receipt size={17} color={colors.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.tipTitle}>{t('بعد ما تبعت')}</Text>
            <Text style={s.tipText}>{t('الكابتن بيراجع التحويل ويأكد الاشتراك من تطبيقه.')}</Text>
          </View>
        </View>
      </Card>

      {error ? <Text style={s.error}>{error}</Text> : null}

      <View style={{ marginTop: 20 }}>
        <Btn label={busy ? t('بيبعت…') : t('ابعت للكابتن للتأكيد')} onPress={submit} />
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.ink },
  label: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.muted, textAlign: 'right' },
  amount: { fontFamily: fonts.display, fontSize: 32, color: colors.ink },
  currency: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted },
  divider: { height: 1, backgroundColor: colors.lineSoft, marginVertical: 14 },
  copyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  number: { fontFamily: fonts.display, fontSize: 20, color: colors.ink, flex: 1, textAlign: 'right' },
  hint: { fontFamily: fonts.body, fontSize: 10, color: colors.faint, textAlign: 'right', marginTop: 8, lineHeight: 16 },
  section: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.ink, textAlign: 'right', marginTop: 22, marginBottom: 12 },
  input: { height: 50, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, paddingHorizontal: space.x3, color: colors.ink, fontFamily: fonts.body, fontSize: size.body, textAlign: 'right', ...softShadow },
  upload: { height: 148, borderRadius: 18, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', gap: 6, overflow: 'hidden' },
  uploadDone: { borderStyle: 'solid', borderColor: colors.mint },
  preview: { width: '100%', height: '100%' },
  uploadTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink },
  uploadSub: { fontFamily: fonts.body, fontSize: 10, color: colors.muted },
  icon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  tipTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  tipText: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 3, lineHeight: 16 },
  error: { fontFamily: fonts.body, fontSize: size.small, color: '#E5484D', textAlign: 'right', marginTop: 14 },
});
