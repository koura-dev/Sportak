import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, CalendarCheck, MessageCircle, Sparkles } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Btn, Pill } from '../components/ui';
import { colors, fonts, gradients, radius, size, softShadow, space } from '../theme/tokens';

const slides = [
  { step: '01', kicker: 'اختار كابتنك', title: 'كابتن واحد\nيفهم هدفك', body: 'شوف بروفايلات الكباتن، تقييماتهم ونتايج متدربينهم، واختار اللي يناسب هدفك وميزانيتك.', icon: <Sparkles size={14} color={colors.primary} />, points: ['بروفايل CV لكل كابتن', 'تقييم من مشتركين حقيقيين', 'أسعار واضحة من الأول'] },
  { step: '02', kicker: 'برنامجك الشخصي', title: 'تمرين وأكل\nمتظبطين عليك', body: 'الكابتن يبني لك برنامج تمرين وخطة أكل على وزنك وهدفك، وتلاقيهم في التطبيق كل يوم.', icon: <CalendarCheck size={14} color={colors.primary} />, points: ['تمرين كل يوم بخطوات', 'خطة أكل بالسعرات', 'متابعة وزن وقياسات'] },
  { step: '03', kicker: 'متابعة مستمرة', title: 'كابتنك معاك\nعلى الشات', body: 'اسأل، ابعت صور القياس، وخد تعديلات على البرنامج في أي وقت — كله موثق في مكان واحد.', icon: <MessageCircle size={14} color={colors.primary} />, points: ['شات مباشر مع الكابتن', 'تنبيهات التمرين', 'سجل كامل لتقدمك'] },
];

export const OnboardingScreen: React.FC<any> = ({ navigation, route }) => {
  const index = route?.params?.index ?? 0;
  const slide = slides[index] || slides[0];
  const last = index === slides.length - 1;
  const go = (n: number) => (n > slides.length - 1 ? navigation?.replace?.('Login') : navigation?.push?.('Onboarding', { index: n }));

  return (
    <SafeAreaView style={s.root}>
      <View style={s.top}>
        <Image source={require('../../assets/logo.jpg')} style={s.logo} />
        <Pressable onPress={() => navigation?.replace?.('Login')} hitSlop={10}><Text style={s.skip}>تخطي</Text></Pressable>
      </View>

      <View style={{ flex: 1, paddingHorizontal: space.screenX }}>
        <LinearGradient colors={gradients.glow as any} style={s.glow} pointerEvents="none" />
        <Text style={s.step}>{slide.step} / 03</Text>
        <Text style={s.title}>{slide.title}</Text>
        <View style={{ marginTop: 14 }}><Pill label={slide.kicker} tone="primary" icon={slide.icon} /></View>
        <Text style={s.body}>{slide.body}</Text>

        <View style={s.points}>
          {slide.points.map((p) => (
            <View key={p} style={s.point}>
              <View style={s.tick}><Text style={s.tickText}>✓</Text></View>
              <Text style={s.pointText}>{p}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={s.bottom}>
        <View style={s.dots}>
          {slides.map((_, i) => <View key={i} style={[s.dot, i === index && s.dotActive]} />)}
        </View>
        {!last ? (
          <Btn label="التالي" variant="soft" onPress={() => go(index + 1)} icon={<ArrowLeft size={18} color={colors.primary} />} />
        ) : (
          <Btn label="يلا نبدأ" onPress={() => go(index + 1)} />
        )}
        <Pressable onPress={() => navigation?.replace?.('Login')} style={{ alignItems: 'center', marginTop: 12 }}>
          <Text style={s.have}>عندك حساب؟ <Text style={{ color: colors.primary, fontFamily: fonts.bold }}>دخول</Text></Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, overflow: 'hidden' },
  glow: { position: 'absolute', top: -40, left: 0, right: 0, height: 240 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.screenX, paddingTop: 8 },
  logo: { width: 42, height: 42, borderRadius: 14 },
  skip: { fontFamily: fonts.medium, fontSize: size.small, color: colors.muted },
  step: { fontFamily: fonts.kufi, fontSize: 12, color: colors.faint, letterSpacing: 2, marginTop: 26, textAlign: 'right' },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 42, color: colors.ink, textAlign: 'right', marginTop: 8 },
  body: { fontFamily: fonts.body, fontSize: size.body, lineHeight: 23, color: colors.muted, textAlign: 'right', marginTop: 14 },
  points: { marginTop: 22, gap: 10 },
  point: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.white, borderRadius: radius.md, padding: 14, ...softShadow },
  tick: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.mintSoft, alignItems: 'center', justifyContent: 'center' },
  tickText: { fontFamily: fonts.bold, fontSize: 11, color: colors.mint },
  pointText: { fontFamily: fonts.body, fontSize: size.small, color: colors.ink2, textAlign: 'right', flex: 1 },
  bottom: { paddingHorizontal: space.screenX, paddingBottom: 26, gap: 16 },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.line },
  dotActive: { width: 24, backgroundColor: colors.primary },
  have: { fontFamily: fonts.body, fontSize: size.small, color: colors.muted },
});
