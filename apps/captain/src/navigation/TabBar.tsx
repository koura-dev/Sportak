import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ClipboardList, LayoutGrid, MessageSquare, User, Users } from 'lucide-react-native';
import { colors, fonts } from '../theme/tokens';

const icons: Record<string, any> = {
  Dashboard: LayoutGrid,
  Trainees: Users,
  Programs: ClipboardList,
  Chat: MessageSquare,
  Account: User,
};

export const TabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const Icon = icons[route.name] || LayoutGrid;
        const label = (descriptors[route.key].options.tabBarLabel as string) || route.name;
        return (
          <Pressable
            key={route.key}
            onPress={() => {
              const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !e.defaultPrevented) navigation.navigate(route.name);
            }}
            style={s.item}
          >
            <View style={[s.indicator, focused && { backgroundColor: colors.accent }]} />
            <Icon size={20} color={focused ? colors.accent : colors.textFaint} />
            <Text style={[s.label, { color: focused ? colors.accent : colors.textFaint }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const s = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.bgAlt,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 6,
    paddingHorizontal: 6,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 4 },
  indicator: { position: 'absolute', top: -6, width: 26, height: 2, borderRadius: 2, backgroundColor: 'transparent' },
  label: { fontFamily: fonts.medium, fontSize: 10 },
});
