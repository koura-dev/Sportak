import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Camera } from 'lucide-react-native';
import { Avatar, Btn, Chip, Field, Screen } from '../components/ui';
import { captain } from '../data/mock';
import { colors, fonts, radius, size, space } from '../theme/tokens';
import { notAvailable } from '../components/notice';

const specialties = ['تضخيم', 'تنشيف', 'مبتدئين', 'إصابات وتأهيل', 'ناشئين', 'سيدات'];

export const EditProfileScreen: React.FC<any> = ({ navigation }) => (
  <Screen scroll bottomPad={120}>
    <View style={s.top}>
      <Pressable style={s.back} onPress={() => navigation?.goBack?.()}>
        <ArrowRight size={20} color={colors.textDim} />
      </Pressable>
      <Text style={s.title}>تعديل البروفايل</Text>
      <View style={{ width: 40 }} />
    </View>

    <View style={s.avatarBlock}>
      <Avatar name={captain.name} size={84} />
      <Pressable style={s.camera} onPress={() => notAvailable()}>
        <Camera size={15} color="#fff" />
      </Pressable>
      <Text style={s.avatarHint}>صورة واضحة بتبني ثقة أسرع</Text>
    </View>

    <View style={{ gap: 16, marginTop: 8 }}>
      <Field label="الاسم" defaultValue={captain.name} />
      <Field label="المسمى" defaultValue={captain.title} />
      <Field label="نبذة" multilineRows={3} defaultValue={captain.bio} />
      <View style={{ gap: 10 }}>
        <Text style={s.label}>التخصصات</Text>
        <View style={s.chips}>
          {specialties.map((sp, i) => (
            <Chip key={sp} label={sp} active={i < 2} />
          ))}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="المدينة" defaultValue={captain.city} /></View>
        <View style={{ flex: 1 }}><Field label="سنين الخبرة" defaultValue="6" keyboardType="numeric" /></View>
      </View>
    </View>

    <View style={{ marginTop: 20 }}>
      <Btn label="احفظ التعديلات" onPress={() => navigation?.goBack?.()} />
    </View>
  </Screen>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.kufi, fontSize: size.h2, color: colors.text },
  avatarBlock: { alignItems: 'center', marginTop: 20, gap: 8 },
  camera: { position: 'absolute', top: 58, right: '36%', width: 28, height: 28, borderRadius: 14, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.bg },
  avatarHint: { fontFamily: fonts.body, fontSize: 10, color: colors.textFaint, marginTop: 4 },
  label: { fontFamily: fonts.medium, fontSize: size.small, color: colors.textDim, textAlign: 'right' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
