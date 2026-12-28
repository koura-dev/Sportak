import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, BarChart3, MessagesSquare, ShieldCheck, Users } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Btn, Pill } from '../components/ui';
import { colors, fonts, gradients, radius, size, space } from '../theme/tokens';
import { t } from '../i18n';

const slides = [
  {
    step: '01',
    kicker: t('إدارة كاملة'),
    title: t('متدربينك وبرامجهم\nفي مكان واحد'),
    body: t('تابع كل متدرب، برنامجه وقياساته من شاشة واحدة بدل ما تدور بين واتساب وملفات الإكسل.'),
    icon: <Users size={20} color={colors.accent} />,
    points: [t('ملف كامل لكل متدرب'), t('متابعة قياسات وأوزان'), t('حالة الاشتراك وتاريخ انتهائه')],
  },
  {
    step: '02',
    kicker: t('برامج وتغذية'),
    title: t('ابني البرنامج\nفي دقايق'),
    body: t('قوالب برامج ومكتبة تمارين، تبني البرنامج وتنزله لأي متدرب وتعدله في أي وقت.'),
    icon: <BarChart3 size={20} color={colors.accent} />,
    points: [t('قوالب برامج قابلة للتعديل'), t('مكتبة تمارين كاملة'), t('تنزيل القالب لمتدرب')],
  },
  {
    step: '03',
    kicker: t('شغل وأرباح'),
    title: t('شغل احترافي\nوأرباح واضحة'),
    body: t('طلبات اشتراك، أرباحك من الاشتراكات، وتقييمات حقيقية من المتدربين المشتركين فقط.'),
    icon: <ShieldCheck size={20} color={colors.accent} />,
    points: [t('قبول أو رفض طلبات الاشتراك'), t('أرباحك من الاشتراكات واضحة'), t('تقييم من مشتركين حقيقيين')],
  },
];

export const OnboardingScreen: React.FC<any> = ({ navigation, route }) => {
  const index = route?.params?.index ?? 0;
  const slide = slides[index] || slides[0];
  const last = index === slides.length - 1;
  const go = (next: number) =>
    next > slides.length - 1 ? navigation?.replace?.('Login') : navigation?.push?.('Onboarding', { index: next });

  return (
    <SafeAreaView style={s.root}>
      <View style={s.top}>
        <Image source={require('../../assets/logo.jpg')} style={s.logo} />
        <Pressable onPress={() => navigation?.replace?.('Login')} hitSlop={10}>
          <Text style={s.skip}>{t('تخطي')}</Text>
        </Pressable>
      </View>

      <View style={{ flex: 1, paddingHorizontal: space.screenX }}>
        <Text style={s.step}>{slide.step} / 03</Text>
        <Text style={s.title}>{slide.title}</Text>
        <View style={{}}>
          <Pill label={slide.kicker} tone="accent" icon={slide.icon} />
        </View>
        <Text style={s.body}>{slide.body}</Text>

        <View style={s.points}>
          {slide.points.map((p) => (
            <View key={p} style={s.point}>
              <View style={s.dot} />
              <Text style={s.pointText}>{p}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={s.bottom}>
        <View style={s.dots}>
          {slides.map((_, i) => (
            <View key={i} style={[s.dotNav, i === index && s.dotNavActive]} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {!last ? (
            <Btn label={t('التالي')} variant="soft" style={{ flex: 1 }} onPress={() => go(index + 1)} icon={<ArrowLeft size={18} color={colors.text} />} />
          ) : (
            <Btn label={t('ابدأ دلوقتي')} style={{ flex: 1 }} onPress={() => go(index + 1)} />
          )}
        </View>
        <Pressable onPress={() => navigation?.replace?.('Login')} style={{ alignItems: 'center' }}>
          <Text style={s.have}>{t('عندك حساب؟')}<Text style={{ color: colors.accent, fontFamily: fonts.bold }}>{t('دخول')}</Text></Text>
        </Pressable>
      </View>
      <LinearGradient colors={gradients.glow as any} style={s.glow} pointerEvents="none" />
    </SafeAreaView>
  );
};

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  glow: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 220 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.screenX, paddingTop: 8 },
  logo: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: colors.line },
  skip: { fontFamily: fonts.medium, fontSize: size.small, color: colors.textDim },
  step: { fontFamily: fonts.kufi, fontSize: 12, color: colors.textFaint, letterSpacing: 2, marginTop: 30, textAlign: 'right' },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 42, color: colors.text, textAlign: 'right', marginTop: 10 },
  body: { fontFamily: fonts.body, fontSize: size.body, lineHeight: 23, color: colors.textDim, textAlign: 'right', marginTop: 14 },
  points: { marginTop: 22, gap: 12 },
  point: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 12 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent },
  pointText: { fontFamily: fonts.body, fontSize: size.small, color: colors.text, textAlign: 'right', flex: 1 },
  bottom: { paddingHorizontal: space.screenX, paddingBottom: 26, gap: 18 },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center' },
  dotNav: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.surfaceUp },
  dotNavActive: { width: 22, backgroundColor: colors.accent },
  have: { fontFamily: fonts.body, fontSize: size.small, color: colors.textDim },
});
