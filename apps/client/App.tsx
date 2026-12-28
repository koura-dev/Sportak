import React, { useEffect, useState } from 'react';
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
// SPORTAK FIX: Import the language and push APIs used by the startup effects.
import { registerPush } from './src/data/push';
import { LanguageProvider, applyDirection, loadLang, useLang } from './src/i18n';

function shotRoute(): string | undefined {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
  try {
    const q = new URLSearchParams(window.location.search).get('shot');
    return q || undefined;
  } catch {
    return undefined;
  }
}

// SPORTAK FIX: Explore is the tab route; Subscriptions is a separate stack screen.
const TABS = ['Home', 'Explore', 'Chat', 'Saved', 'Profile'];

export default function App() {
  const [langReady, setLangReady] = useState(false);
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
    loadLang().then((lang) => {
      applyDirection(lang);
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
        document.documentElement.lang = lang;
        document.body.style.backgroundColor = colors.bg;
      }
      setLangReady(true);
    });
  }, []);

  const shot = shotRoute();
  const isTab = shot ? TABS.includes(shot) : false;
  if (isTab) setShotTab(shot);

  if (!fontsLoaded || !langReady) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <Shell initialRoute={(isTab ? 'Tabs' : shot || 'Tabs') as any} />
      </LanguageProvider>
    </SafeAreaProvider>
  );
}

/** Remounts the navigator when the language changes, so every screen redraws in the new one. */
function Shell({ initialRoute }: { initialRoute?: any }) {
  const { lang } = useLang();
  return (
    <NavigationContainer key={lang}>
      <StatusBar style="dark" />
      <RootNavigator initialRoute={initialRoute} />
    </NavigationContainer>
  );
}
