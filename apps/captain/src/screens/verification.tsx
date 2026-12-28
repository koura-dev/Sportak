import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, CheckCircle2, FileText, IdCard, ImagePlus, Upload } from 'lucide-react-native';
import { Btn, Pill, Screen } from '../components/ui';
import { colors, fonts, radius, size, space } from '../theme/tokens';

const docs = [
  { id: 'd1', title: 'بطاقة الرقم القومي', hint: 'وش وضهر — واضحة', done: true, icon: <IdCard size={18} color={colors.success} /> },
  { id: 'd2', title: 'شهادة التدريب', hint: 'ISSA / أي شهادة معتمدة', done: true, icon: <FileText size={18} color={colors.success} /> },
  { id: 'd3', title: 'صور نتايج قبل وبعد', hint: 'اختياري — بترفع ثقة المتدرب', done: false, icon: <ImagePlus size={18} color={colors.textFaint} /> },
];

export const VerificationScreen: React.FC<any> = ({ navigation }) => (
  <Screen scroll bottomPad={40}>
    <View style={s.top}>
      <Pressable onPress={() => navigation?.goBack?.()} style={s.back}>
        <ArrowRight size={20} color={colors.textDim} />
      </Pressable>
      <Text style={s.step}>3 / 3</Text>
    </View>

    <Text style={s.title}>توثيق حسابك</Text>
    <Text style={s.sub}>
      التوثيق بيخلي علامة «موثّق» تظهر جنب اسمك، وبيزوّد قبول المتدربين ليك.
    </Text>

    <View style={{ marginTop: 22, gap: 12 }}>
      {docs.map((d) => (
        <View key={d.id} style={[s.doc, d.done && { borderColor: 'rgba(34,211,154,0.28)' }]}>
          <View style={s.docIcon}>{d.icon}</View>
          <View style={{ flex: 1 }}>
            <Text style={s.docTitle}>{d.title}</Text>
            <Text style={s.docHint}>{d.hint}</Text>
          </View>
          {d.done ? <Pill label="تم الرفع" tone="success" icon={<CheckCircle2 size={12} color={colors.success} />} /> : (
            <View style={s.upload}>
              <Upload size={14} color={colors.accent} />
              <Text style={s.uploadText}>ارفع</Text>
            </View>
          )}
        </View>
      ))}
    </View>

    <View style={s.note}>
      <Text style={s.noteText}>
        المراجعة بتاخد من 24 لـ 48 ساعة. تقدر تشتغل على حسابك عادي، والمتدربين بيشوفوا إن حسابك «قيد التوثيق».
      </Text>
    </View>

    <View style={{ marginTop: 24 }}>
      <Btn label="ابعت للتوثيق" onPress={() => navigation?.replace?.('Welcome')} />
    </View>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  step: { fontFamily: fonts.kufi, fontSize: size.small, color: colors.textFaint, letterSpacing: 1 },
  title: { fontFamily: fonts.display, fontSize: 25, color: colors.text, textAlign: 'right', marginTop: 22 },
  sub: { fontFamily: fonts.body, fontSize: size.small, color: colors.textDim, textAlign: 'right', marginTop: 8, lineHeight: 20 },
  doc: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: space.x3 },
  docIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceUp, alignItems: 'center', justifyContent: 'center' },
  docTitle: { fontFamily: fonts.medium, fontSize: size.body, color: colors.text, textAlign: 'right' },
  docHint: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textFaint, textAlign: 'right', marginTop: 2 },
  upload: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, height: 30, borderRadius: 9, backgroundColor: colors.accentSoft, borderWidth: 1, borderColor: colors.accentLine },
  uploadText: { fontFamily: fonts.medium, fontSize: size.tiny, color: colors.accent },
  note: { marginTop: 18, padding: 12, borderRadius: radius.md, backgroundColor: colors.surfaceDown, borderWidth: 1, borderColor: colors.lineSoft },
  noteText: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textDim, textAlign: 'right', lineHeight: 18 },
});
