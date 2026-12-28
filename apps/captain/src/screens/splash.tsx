import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, size } from '../theme/tokens';
import { t } from '../i18n';

export const SplashScreen: React.FC<any> = ({ navigation }) => {
  const fade = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(16)).current;
  const bar = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 520, useNativeDriver: true }),
      Animated.timing(rise, { toValue: 0, duration: 620, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(bar, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
    ]).start();
    const t = setTimeout(() => navigation?.replace?.('Onboarding'), 1700);
    return () => clearTimeout(t);
  }, []);

  return (
    <View style={s.root}>
      <LinearGradient colors={['rgba(255,106,0,0.20)', 'rgba(7,10,18,0)']} style={s.glow} />
      <Animated.View style={{ opacity: fade, transform: [{ translateY: rise }], alignItems: 'center' }}>
        <Image source={require('../../assets/logo.jpg')} style={s.logo} />
        <Text style={s.brand}>SPORTAK</Text>
        <View style={s.rule} />
        <Text style={s.tag}>{t('أدوات الكابتن')}</Text>
      </Animated.View>
      <View style={s.footer}>
        <View style={s.track}>
          <Animated.View style={[s.fill, { width: bar.interpolate({ inputRange: [0, 1], outputRange: ['8%', '100%'] }) }]} />
        </View>
        <Text style={s.foot}>{t('الإصدار 1.0 · نسخة الكابتن')}</Text>
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', top: -140, left: -80, right: -80, height: 520 },
  logo: { width: 108, height: 108, borderRadius: 26, borderWidth: 1, borderColor: colors.line },
  brand: { fontFamily: fonts.display, fontSize: 30, color: colors.text, letterSpacing: 4, marginTop: 22 },
  rule: { width: 46, height: 3, borderRadius: 2, backgroundColor: colors.accent, marginTop: 14 },
  tag: { fontFamily: fonts.medium, fontSize: size.small, color: colors.textDim, marginTop: 14, letterSpacing: 1 },
  footer: { position: 'absolute', bottom: 56, left: 44, right: 44, alignItems: 'center', gap: 14 },
  track: { width: '100%', height: 3, borderRadius: 2, backgroundColor: colors.surfaceUp, overflow: 'hidden' },
  fill: { height: 3, borderRadius: 2, backgroundColor: colors.accent },
  foot: { fontFamily: fonts.body, fontSize: size.tiny, color: colors.textFaint },
});
