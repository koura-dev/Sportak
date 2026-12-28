import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Check, Edit3, Plus, Users } from 'lucide-react-native';
import { Btn, Card, Pill, Screen, Toggle } from '../components/ui';
import { plans } from '../data/mock';
import { colors, fonts, radius, size, space } from '../theme/tokens';

export const PlansScreen: React.FC<any> = ({ navigation }) => (
  <Screen scroll>
    <View style={s.top}>
      <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
        <ArrowRight size={20} color={colors.textDim} />
      </Pressable>
      <Text style={s.title}>الباقات والأسعار</Text>
      <Pressable style={s.back} onPress={() => navigation?.navigate?.('AddPlan')}>
        <Plus size={18} color={colors.accent} />
      </Pressable>
    </View>

    <View style={{ gap: 12, marginTop: 16 }}>
      {plans.map((p) => (
        <Card key={p.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={s.planTitle}>{p.title}</Text>
                {p.active ? <Pill label="متاحة" tone="success" /> : <Pill label="موقوفة" tone="neutral" />}
              </View>
              <Text style={s.planMeta}>{p.duration} · {p.subs} متدرب مشترك</Text>
            </View>
            <View style={{ alignItems: 'flex-start' }}>
              <Text style={s.price}>{p.price.toLocaleString('en-US')}</Text>
              <Text style={s.cur}>ج.م</Text>
            </View>
          </View>

          <View style={s.features}>
            {p.features.map((f) => (
              <View key={f} style={s.feature}>
                <Check size={12} color={colors.success} />
                <Text style={s.featureText}>{f}</Text>
              </View>
            ))}
          </View>

          <View style={s.foot}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Users size={14} color={colors.textFaint} />
              <Text style={s.footText}>{p.subs} مشترك</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Toggle on={p.active} />
              <Pressable style={s.edit} onPress={() => navigation?.navigate?.('AddPlan')}>
                <Edit3 size={14} color={colors.textDim} />
                <Text style={s.editText}>تعديل</Text>
              </Pressable>
            </View>
          </View>
        </Card>
      ))}
    </View>

    <View style={{ marginTop: 16 }}>
      <Btn label="أضف باقة جديدة" variant="soft" onPress={() => navigation?.navigate?.('AddPlan')} icon={<Plus size={17} color={colors.text} />} />
    </View>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text },
  planTitle: { fontFamily: fonts.kufi, fontSize: size.h3 - 1, color: colors.text },
  planMeta: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textFaint, textAlign: 'right', marginTop: 3 },
  price: { fontFamily: fonts.display, fontSize: 20, color: colors.text },
  cur: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint, marginTop: -2 },
  features: { marginTop: 12, gap: 7, borderTopWidth: 1, borderTopColor: colors.lineSoft, paddingTop: 11 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  featureText: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right' },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 13, paddingTop: 11, borderTopWidth: 1, borderTopColor: colors.lineSoft },
  footText: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textFaint },
  edit: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, height: 30, borderRadius: 9, backgroundColor: colors.surfaceUp },
  editText: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.textDim },
});
