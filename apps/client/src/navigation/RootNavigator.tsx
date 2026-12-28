import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { TabBar } from './TabBar';
import { colors } from '../theme/tokens';
import {
  AccountScreen,
  BookingScreen,
  BookingsScreen, CaptainProfileScreen, ChatListScreen, ChatThreadScreen, CheckoutScreen, ExploreScreen, HomeScreen,
  LogMeasurementScreen, LoginScreen, MealPlanScreen, NotificationsScreen, OnboardingScreen, PaymentPendingScreen,
  PaymentScreen, ProgramScreen, ProgressScreen, RateCoachScreen, SettingsScreen, SignupScreen, SubscriptionDoneScreen,
  SubscriptionsScreen, WorkoutScreen,
  AboutScreen,
} from '../screens';
import { t } from '../i18n';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

export let SHOT_TAB: string | undefined;
export const setShotTab = (t?: string) => { SHOT_TAB = t; };

const Tabs = () => (
  <Tab.Navigator initialRouteName={SHOT_TAB ?? 'Home'} tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
    <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: t('الرئيسية') }} />
    {/* SPORTAK FIX: Keep Explore distinct from the stack-level Subscriptions screen. */}
    <Tab.Screen name="Explore" component={ExploreScreen} options={{ tabBarLabel: t('استكشف') }} />
    <Tab.Screen name="Chat" component={ChatListScreen} options={{ tabBarLabel: t('المحادثات') }} />
    <Tab.Screen name="Saved" component={ProgramScreen} options={{ tabBarLabel: t('برنامجي') }} />
    <Tab.Screen name="Profile" component={AccountScreen} options={{ tabBarLabel: t('حسابي') }} />
  </Tab.Navigator>
);

export const RootNavigator: React.FC<{ initialRoute?: string }> = ({ initialRoute = 'Tabs' }) => (
  <Stack.Navigator initialRouteName={initialRoute} screenOptions={{ headerShown: false, animation: 'slide_from_left', contentStyle: { backgroundColor: colors.bg } }}>
    <Stack.Screen name="Tabs" component={Tabs} />
    <Stack.Screen name="Explore" component={ExploreScreen} />
    <Stack.Screen name="CaptainProfile" component={CaptainProfileScreen} initialParams={{ coachId: 'c1' }} />
    <Stack.Screen name="Workout" component={WorkoutScreen} />
    <Stack.Screen name="Onboarding" component={OnboardingScreen} initialParams={{ index: 0 }} />
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Signup" component={SignupScreen} />
    <Stack.Screen name="ChatThread" component={ChatThreadScreen} initialParams={{ chatId: '' }} />
    <Stack.Screen name="Checkout" component={CheckoutScreen} initialParams={{ planId: '' }} />
    <Stack.Screen name="Payment" component={PaymentScreen} initialParams={{ planId: '', method: 'vodafone_cash' }} />
    <Stack.Screen name="PaymentPending" component={PaymentPendingScreen} />
    <Stack.Screen name="SubscriptionDone" component={SubscriptionDoneScreen} />
    <Stack.Screen name="MealPlan" component={MealPlanScreen} />
    <Stack.Screen name="Progress" component={ProgressScreen} />
    <Stack.Screen name="LogMeasurement" component={LogMeasurementScreen} />
    <Stack.Screen name="Subscriptions" component={SubscriptionsScreen} />
    <Stack.Screen name="RateCoach" component={RateCoachScreen} />
    <Stack.Screen name="Notifications" component={NotificationsScreen} />
    <Stack.Screen name="About" component={AboutScreen} />
    <Stack.Screen name="Settings" component={SettingsScreen} />
    <Stack.Screen name="Booking" component={BookingScreen} />
    <Stack.Screen name="Bookings" component={BookingsScreen} />
    <Stack.Screen name="Program" component={ProgramScreen} />
  </Stack.Navigator>
);
