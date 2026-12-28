import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Copy, ImagePlus, Upload } from 'lucide-react-native';
import { Btn, Card, Pill, Screen } from '../components/ui';
import { plans } from '../data/mock';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';

export const PaymentScreen: React.FC<any> = ({ navigation, route }) => {
  const plan = plans.find((p) => p.id === route?.params?.planId) || plans[0];
  const method = route?.params?.method || 'فودافون كاش';
  const [uploaded, setUploaded] = useState(false);
  const number = method === 'إنستاباي' ? 'sportak@instapay' : '010 0000 0000';

  return (
    <Screen bottomPad={120}>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}><ArrowRight size={20} color={colors.ink2} /></Pressable>
        <Text style={s.title}>الدفع</Text>
        <View style={{ width: 42 }} />
      </View>

      <Card style={{ marginTop: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={s.label}>حوّل المبلغ ده</Text>
          <Pill label={method} tone="primary" />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, justifyContent: 'flex-start' }}>
          <Text style={s.amount}>{plan.price}</Text>
          <Text style={s.currency}>ج.م</Text>
        </View>
        <View style={s.divider} />
        <Text style={s.label}>على الرقم</Text>
        <View style={s.copyRow}>
          <Text style={s.number}>{number}</Text>
          <Pressable style={s.copyBtn}><Copy size={15} color={colors.primary} /></Pressable>
        </View>
        <Text style={s.hint}>اكتب رقم العملية أو اسمك في خانة الملاحظات لو تقدر.</Text>
      </Card>

      <Text style={s.section}>ارفع صورة الإيصال</Text>
      <Pressable style={[s.upload, uploaded && s.uploadDone]} onPress={() => setUploaded(true)}>
        {uploaded ? (
          <>
            <View style={s.doneIcon}><Text style={s.doneTick}>✓</Text></View>
            <Text style={s.uploadTitle}>تم رفع الإيصال</Text>
            <Text style={s.uploadSub}>receipt-1200.jpg · 1.2 ميجا</Text>
          </>
        ) : (
          <>
            <ImagePlus size={22} color={colors.primary} />
            <Text style={s.uploadTitle}>اختار صورة الإيصال</Text>
            <Text style={s.uploadSub}>JPG أو PNG · أقل من 5 ميجا</Text>
          </>
        )}
      </Pressable>

      <Card style={{ marginTop: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={s.icon}><Upload size={17} color={colors.amber} /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.tipTitle}>مش لاقي إيصال؟</Text>
            <Text style={s.tipText}>ابعت سكرين شوت من رسالة التحويل، أو كلم الكابتن على الشات.</Text>
          </View>
        </View>
      </Card>

      <View style={{ marginTop: 18 }}>
        <Btn label="ابعت للكابتن للتأكيد" onPress={() => navigation?.navigate?.('PaymentPending')} />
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
  copyBtn: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  hint: { fontFamily: fonts.body, fontSize: 10, color: colors.faint, textAlign: 'right', marginTop: 8 },
  section: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.ink, textAlign: 'right', marginTop: 22, marginBottom: 12 },
  upload: { height: 148, borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', gap: 6 },
  uploadDone: { borderStyle: 'solid', borderColor: colors.mint, backgroundColor: colors.mintSoft },
  doneIcon: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  doneTick: { fontFamily: fonts.bold, fontSize: 15, color: '#fff' },
  uploadTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink },
  uploadSub: { fontFamily: fonts.body, fontSize: 10, color: colors.muted },
  icon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.amberSoft, alignItems: 'center', justifyContent: 'center' },
  tipTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  tipText: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 3, lineHeight: 16 },
});
