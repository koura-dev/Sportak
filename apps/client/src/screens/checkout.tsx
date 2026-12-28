import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react-native';
import { Avatar, Btn, Card, Pill, Screen } from '../components/ui';
import { coaches, plans } from '../data/mock';
import { colors, fonts, radius, size, softShadow, space } from '../theme/tokens';

export const CheckoutScreen: React.FC<any> = ({ navigation, route }) => {
  const plan = plans.find((p) => p.id === route?.params?.planId) || plans[0];
  const coach = coaches[0];
  const [method, setMethod] = useState('فودافون كاش');
  const fee = 0;
  const total = plan.price + fee;

  return (
    <Screen bottomPad={120}>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}><ArrowRight size={20} color={colors.ink2} /></Pressable>
        <Text style={s.title}>تأكيد الاشتراك</Text>
        <View style={{ width: 42 }} />
      </View>

      <Card style={{ marginTop: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Avatar name={coach.name} size={44} />
          <View style={{ flex: 1 }}>
            <Text style={s.coach}>{coach.name}</Text>
            <Text style={s.coachMeta}>{coach.title}</Text>
          </View>
          <Pill label="موثّق" tone="mint" />
        </View>
        <View style={s.divider} />
        <View style={{ gap: 10 }}>
          <View style={s.line}><Text style={s.lineLabel}>الباقة</Text><Text style={s.lineValue}>{plan.title}</Text></View>
          <View style={s.line}><Text style={s.lineLabel}>المدة</Text><Text style={s.lineValue}>{plan.duration}</Text></View>
          <View style={s.line}><Text style={s.lineLabel}>سعر الباقة</Text><Text style={s.lineValue}>{plan.price} ج.م</Text></View>
          <View style={s.line}><Text style={s.lineLabel}>رسوم التحويل</Text><Text style={s.lineValue}>{fee} ج.م</Text></View>
        </View>
        <View style={s.divider} />
        <View style={s.line}><Text style={s.totalLabel}>الإجمالي</Text><View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}><Text style={s.total}>{total}</Text><Text style={s.totalCur}>ج.م</Text></View></View>
      </Card>

      <Text style={s.section}>طريقة الدفع</Text>
      <View style={{ gap: 10 }}>
        {[
          { id: 'vodafone', label: 'فودافون كاش', hint: 'تحويل على 010 0000 0000' },
          { id: 'instapay', label: 'إنستاباي', hint: 'تحويل على sportak@instapay' },
        ].map((m) => (
          <Pressable key={m.id} onPress={() => setMethod(m.label)} style={[s.method, method === m.label && s.methodActive]}>
            <View style={[s.radio, method === m.label && s.radioActive]}>{method === m.label ? <Check size={12} color="#fff" /> : null}</View>
            <View style={{ flex: 1 }}>
              <Text style={s.methodLabel}>{m.label}</Text>
              <Text style={s.methodHint}>{m.hint}</Text>
            </View>
          </Pressable>
        ))}
      </View>

      <View style={s.note}>
        <ShieldCheck size={16} color={colors.primary} />
        <Text style={s.noteText}>بعد التحويل هترفع صورة الإيصال، والكابتن يأكد الاشتراك خلال ساعة.</Text>
      </View>

      <View style={{ marginTop: 18 }}>
        <Btn label={`كمّل الدفع · ${total} ج.م`} onPress={() => navigation?.navigate?.('Payment', { planId: plan.id, method })} />
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.ink },
  coach: { fontFamily: fonts.kufi, fontSize: size.h3 - 1, color: colors.ink, textAlign: 'right' },
  coachMeta: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, textAlign: 'right', marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.lineSoft, marginVertical: 14 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  lineLabel: { fontFamily: fonts.body, fontSize: size.small, color: colors.muted },
  lineValue: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink },
  totalLabel: { fontFamily: fonts.kufi, fontSize: size.body, color: colors.ink },
  total: { fontFamily: fonts.display, fontSize: 20, color: colors.primary },
  totalCur: { fontFamily: fonts.medium, fontSize: 11, color: colors.primary },
  section: { fontFamily: fonts.kufi, fontSize: size.h3, color: colors.ink, textAlign: 'right', marginTop: 22, marginBottom: 12 },
  method: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: radius.md, padding: 15, borderWidth: 1.5, borderColor: 'transparent', ...softShadow },
  methodActive: { borderColor: colors.primary },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  radioActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  methodLabel: { fontFamily: fonts.medium, fontSize: size.small, color: colors.ink, textAlign: 'right' },
  methodHint: { fontFamily: fonts.body, fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: 2 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16, backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: 13 },
  noteText: { flex: 1, fontFamily: fonts.body, fontSize: size.tiny, color: colors.primaryDim, textAlign: 'right', lineHeight: 17 },
});
