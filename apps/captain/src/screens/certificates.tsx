import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, BadgeCheck, FileText, ImagePlus, Upload } from 'lucide-react-native';
import { Btn, Card, Pill, Screen, SectionTitle } from '../components/ui';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

export const CertificatesScreen: React.FC<any> = ({ navigation }) => (
  <Screen scroll>
    <View style={s.top}>
      <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
        <ArrowRight size={20} color={colors.textDim} />
      </Pressable>
      <Text style={s.title}>الشهادات والنتايج</Text>
      <View style={{ width: 40 }} />
    </View>

    <Card tone="accent" style={{}}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <BadgeCheck size={20} color={colors.success} />
        <View style={{ flex: 1 }}>
          <Text style={s.okTitle}>حسابك موثّق</Text>
          <Text style={s.okSub}>اتوثق في 14 نوفمبر 2026 — العلامة ظاهرة للمتدربين</Text>
        </View>
      </View>
    </Card>

    <SectionTitle title="الشهادات" action="ارفع شهادة" />
    <View style={{ gap: 10 }}>
      {[
        { t: 'ISSA — Personal Trainer', d: 'معتمدة · تنتهي 2028', ok: true },
        { t: 'دورة تغذية رياضية', d: 'قيد المراجعة', ok: false },
      ].map((c) => (
        <Card key={c.t}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
            <View style={s.docIcon}><FileText size={17} color={c.ok ? colors.success : colors.warn} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.docTitle}>{c.t}</Text>
              <Text style={s.docSub}>{c.d}</Text>
            </View>
            <Pill label={c.ok ? 'موثقة' : 'مراجعة'} tone={c.ok ? 'success' : 'warn'} />
          </View>
        </Card>
      ))}
      <Pressable style={s.uploadBox} onPress={() => notAvailable()}>
        <Upload size={20} color={colors.accent} />
        <Text style={s.uploadText}>ارفع شهادة جديدة (PDF أو صورة)</Text>
      </Pressable>
    </View>

    <SectionTitle title="صور النتايج" action="أضف صورة" />
    <View style={s.gallery}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={s.thumb}>
          <ImagePlus size={18} color={colors.textFaint} />
          <Text style={s.thumbText}>قبل / بعد</Text>
        </View>
      ))}
      <Pressable style={[s.thumb, { borderStyle: 'dashed', borderColor: colors.accentLine }]} onPress={() => notAvailable()}>
        <Upload size={18} color={colors.accent} />
        <Text style={[s.thumbText, { color: colors.accent }]}>أضف</Text>
      </Pressable>
    </View>

    <View style={{}}>
      <Btn label="احفظ التغييرات" variant="soft" onPress={() => navigation?.goBack?.()} />
    </View>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text },
  okTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  okSub: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textDim, textAlign: 'right', marginTop: 2 },
  docIcon: { width: 38, height: 38, borderRadius: 11, backgroundColor: colors.surfaceUp, alignItems: 'center', justifyContent: 'center' },
  docTitle: { fontFamily: fonts.medium, fontSize: size.small, color: colors.text, textAlign: 'right' },
  docSub: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint, textAlign: 'right', marginTop: 2 },
  uploadBox: { height: 64, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.accentLine, alignItems: 'center', justifyContent: 'center', gap: 6 },
  uploadText: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.accent },
  gallery: { flexDirection: 'row', gap: 10 },
  thumb: { flex: 1, height: 84, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', gap: 6 },
  thumbText: { fontFamily: fonts.body, fontSize: 9.5, color: colors.textFaint },
});
