import React, { useEffect } from 'react';
import { I18nManager, Platform, View, ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  NotoKufiArabic_700Bold,
  NotoKufiArabic_800ExtraBold,
} from '@expo-google-fonts/noto-kufi-arabic';
import {
  NotoSansArabic_400Regular,
  NotoSansArabic_600SemiBold,
  NotoSansArabic_700Bold,
} from '@expo-google-fonts/noto-sans-arabic';

import { colors } from './src/theme/tokens';
import { RootNavigator, setShotTab } from './src/navigation/RootNavigator';

function shotRoute(): string | undefined {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
  try {
    const q = new URLSearchParams(window.location.search).get('shot');
    return q || undefined;
  } catch {
    return undefined;
  }
}

const TABS = ['Home', 'Subscriptions', 'Chat', 'Saved', 'Profile'];

export default function App() {
  const [fontsLoaded] = useFonts({
    NotoKufiArabic_800ExtraBold,
    NotoKufiArabic_700Bold,
    NotoSansArabic_400Regular,
    NotoSansArabic_600SemiBold,
    NotoSansArabic_700Bold,
  });

  useEffect(() => {
    registerPush().catch(() => {});
  }, []);

  useEffect(() => {
    I18nManager.allowRTL(true);
    I18nManager.forceRTL(true);
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.dir = 'rtl';
      document.documentElement.lang = 'ar';
      document.body.style.backgroundColor = colors.bg;
    }
  }, []);

  const shot = shotRoute();
  const isTab = shot ? TABS.includes(shot) : false;
  if (isTab) setShotTab(shot);

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="dark" />
        <RootNavigator initialRoute={(isTab ? 'Tabs' : shot || 'Tabs') as any} />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
