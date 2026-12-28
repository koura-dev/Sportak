import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bookmark, CalendarCheck, Home, MessageCircle, User } from 'lucide-react-native';
import { colors, fonts, radius, softShadow } from '../theme/tokens';

// SPORTAK FIX: Match the renamed Explore tab route.
const icons: Record<string, any> = { Home: Home, Explore: CalendarCheck, Chat: MessageCircle, Saved: Bookmark, Profile: User };

export const TabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]} pointerEvents="box-none">
      <View style={s.bar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const Icon = icons[route.name] || Home;
          const label = (descriptors[route.key].options.tabBarLabel as string) || route.name;
          return (
            <Pressable
              key={route.key}
              onPress={() => {
                const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !e.defaultPrevented) navigation.navigate(route.name);
              }}
              style={[s.item, focused && s.itemActive]}
            >
              <Icon size={19} color={focused ? '#fff' : colors.muted} />
              {focused ? <Text style={s.labelActive}>{label}</Text> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    paddingHorizontal: 10,
    paddingVertical: 10,
    ...softShadow,
    shadowOpacity: 0.12,
  },
  item: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 44, borderRadius: radius.pill },
  itemActive: { backgroundColor: colors.primary, flex: 1, justifyContent: 'center' },
  labelActive: { fontFamily: fonts.medium, fontSize: 12, color: '#fff' },
});
