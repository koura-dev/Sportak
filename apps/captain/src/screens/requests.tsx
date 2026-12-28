import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, CheckCircle2, Receipt, XCircle } from 'lucide-react-native';
import { Avatar, Btn, Card, Chip, Pill, Screen } from '../components/ui';
import { requests } from '../data/mock';
import { colors, fonts, radius, size, space } from '../theme/tokens';

export const RequestsScreen: React.FC<any> = ({ navigation }) => {
  const [tab, setTab] = useState('جديدة');
  return (
    <Screen scroll>
      <View style={s.top}>
        <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
          <ArrowRight size={20} color={colors.textDim} />
        </Pressable>
        <Text style={s.title}>طلبات الاشتراك</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={s.chips}>
        {['جديدة', 'مقبولة', 'مرفوضة'].map((x) => (
          <Chip key={x} label={x} active={tab === x} onPress={() => setTab(x)} />
        ))}
      </View>

      <View style={{ gap: 12, marginTop: 16 }}>
        {tab !== 'جديدة' ? (
          <Card style={{ alignItems: 'center', paddingVertical: 30 }}>
            <Text style={s.empty}>مفيش طلبات في القسم ده</Text>
          </Card>
        ) : (
          requests.map((r) => (
            <Card key={r.id}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
                <Avatar name={r.name} size={42} />
                <View style={{ flex: 1 }}>
                  <Text style={s.name}>{r.name}</Text>
                  <Text style={s.plan}>{r.plan}</Text>
                </View>
                <Text style={s.when}>{r.when}</Text>
              </View>

              <Text style={s.note}>{r.note}</Text>

              <View style={s.metaRow}>
                <View style={s.receipt}>
                  <Receipt size={15} color={colors.info} />
                  <Text style={s.receiptText}>إيصال {r.method}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}><Text style={s.price}>{r.price.toLocaleString('en-US')}</Text><Text style={s.priceCur}>ج.م</Text></View>
              </View>

              <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                <Btn label="قبول الاشتراك" small style={{ flex: 1 }} icon={<CheckCircle2 size={15} color="#fff" />} />
                <Btn label="رفض" small variant="danger" style={{ width: 92 }} icon={<XCircle size={15} color={colors.danger} />} />
              </View>
            </Card>
          ))
        )}
      </View>
    </Screen>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text },
  chips: { flexDirection: 'row', gap: 8, marginTop: 16 },
  name: { fontFamily: fonts.medium, fontSize: size.body, color: colors.text, textAlign: 'right' },
  plan: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', marginTop: 2 },
  when: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint },
  note: { fontFamily: fonts.body, fontSize: size.small, color: colors.textDim, textAlign: 'right', marginTop: 12, lineHeight: 20, backgroundColor: colors.surfaceDown, borderRadius: radius.sm, padding: 10 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  receipt: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 9, height: 28, borderRadius: 9, backgroundColor: colors.infoSoft },
  receiptText: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.info },
  priceCur: { fontFamily: fonts.medium, fontSize: 10, color: colors.dim },
  price: { fontFamily: fonts.display, fontSize: 16, color: colors.text },
  empty: { fontFamily: fonts.body, fontSize: size.small, color: colors.textFaint },
});
