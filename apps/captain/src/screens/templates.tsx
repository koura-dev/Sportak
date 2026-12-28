import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Layers, Search } from 'lucide-react-native';
import { Btn, Card, Field, Pill, Screen } from '../components/ui';
import { templates } from '../data/mock';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

export const TemplatesScreen: React.FC<any> = ({ navigation }) => (
  <Screen scroll>
    <View style={s.top}>
      <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
        <ArrowRight size={20} color={colors.textDim} />
      </Pressable>
      <Text style={s.title}>مكتبة القوالب</Text>
      <View style={{ width: 40 }} />
    </View>

    <View style={{}}>
      <Field placeholder="ابحث في القوالب" icon={<Search size={18} color={colors.textFaint} />} />
    </View>

    <View style={{ gap: 12, marginTop: 16 }}>
      {templates.map((tp) => (
        <Card key={tp.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
            <View style={s.icon}><Layers size={18} color={colors.info} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.tplTitle}>{tp.title}</Text>
              <Text style={s.tplMeta}>{tp.days} أيام · {tp.exercises} تمرين · مستخدم {tp.uses} مرة</Text>
            </View>
            <Pill label="قالب" tone="info" />
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <Btn label="استخدم القالب" small style={{ flex: 1 }} onPress={() => navigation?.navigate?.('ProgramBuilder')} />
            <Btn label="معاينة" small variant="ghost" style={{ width: 96 }} onPress={() => notAvailable()} />
          </View>
        </Card>
      ))}
    </View>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text },
  icon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.infoSoft, alignItems: 'center', justifyContent: 'center' },
  tplTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  tplMeta: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textFaint, textAlign: 'right', marginTop: 3 },
});
