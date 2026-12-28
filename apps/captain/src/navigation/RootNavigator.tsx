import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { TabBar } from './TabBar';
import { colors } from '../theme/tokens';
import {
  AccountScreen,
  AddExerciseScreen,
  AddPlanScreen,
  CertificatesScreen,
  ChatListScreen,
  ChatThreadScreen,
  DashboardScreen,
  EarningsScreen,
  EditProfileScreen,
  LoginScreen,
  MealPlanScreen,
  NotificationsScreen,
  OnboardingScreen,
  OtpScreen,
  PlansScreen,
  ProgramBuilderScreen,
  ProgramsScreen,
  RequestsScreen,
  ReviewsScreen,
  SettingsScreen,
  SignupBasicScreen,
  SignupProfileScreen,
  SplashScreen,
  TemplatesScreen,
  TraineeProfileScreen,
  TraineeProgressScreen,
  TraineesScreen,
  VerificationScreen,
  PaymentMethodsScreen,
  WelcomeScreen,
  AboutScreen,
} from '../screens';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const Tabs = () => (
  <Tab.Navigator tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
    <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ tabBarLabel: 'الرئيسية' }} />
    <Tab.Screen name="Trainees" component={TraineesScreen} options={{ tabBarLabel: 'متدربيني' }} />
    <Tab.Screen name="Programs" component={ProgramsScreen} options={{ tabBarLabel: 'البرامج' }} />
    <Tab.Screen name="Chat" component={ChatListScreen} options={{ tabBarLabel: 'المحادثات' }} />
    <Tab.Screen name="Account" component={AccountScreen} options={{ tabBarLabel: 'حسابي' }} />
  </Tab.Navigator>
);

const SHOT_PARAMS: Record<string, any> = {
  TraineeProfile: { traineeId: 't1' },
  TraineeProgress: { traineeId: 't1' },
  ProgramBuilder: { traineeId: 't1' },
  ChatThread: { chatId: 'c1' },
  Onboarding: { index: 0 },
  Splash: { stay: true },
};

export const RootNavigator: React.FC<{ initialRoute?: string }> = ({ initialRoute = 'Splash' }) => (
  <Stack.Navigator
    initialRouteName={initialRoute}
    screenOptions={{
      headerShown: false,
      animation: 'slide_from_left',
      contentStyle: { backgroundColor: colors.bg },
    }}
  >
    <Stack.Screen name="Splash" component={SplashScreen} initialParams={SHOT_PARAMS.Splash} />
    <Stack.Screen name="Onboarding" component={OnboardingScreen} initialParams={SHOT_PARAMS.Onboarding} />
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Otp" component={OtpScreen} />
    <Stack.Screen name="SignupBasic" component={SignupBasicScreen} />
    <Stack.Screen name="SignupProfile" component={SignupProfileScreen} />
    <Stack.Screen name="Verification" component={VerificationScreen} />
    <Stack.Screen name="Welcome" component={WelcomeScreen} />
    <Stack.Screen name="Tabs" component={Tabs} />
    <Stack.Screen name="TraineeProfile" component={TraineeProfileScreen} initialParams={SHOT_PARAMS.TraineeProfile} />
    <Stack.Screen name="TraineeProgress" component={TraineeProgressScreen} initialParams={SHOT_PARAMS.TraineeProgress} />
    <Stack.Screen name="Requests" component={RequestsScreen} />
    <Stack.Screen name="ProgramBuilder" component={ProgramBuilderScreen} initialParams={SHOT_PARAMS.ProgramBuilder} />
    <Stack.Screen name="Templates" component={TemplatesScreen} />
    <Stack.Screen name="AddExercise" component={AddExerciseScreen} />
    <Stack.Screen name="ChatThread" component={ChatThreadScreen} initialParams={SHOT_PARAMS.ChatThread} />
    <Stack.Screen name="Earnings" component={EarningsScreen} />
    <Stack.Screen name="Plans" component={PlansScreen} />
    <Stack.Screen name="AddPlan" component={AddPlanScreen} />
    <Stack.Screen name="Reviews" component={ReviewsScreen} />
    <Stack.Screen name="Notifications" component={NotificationsScreen} />
    <Stack.Screen name="PaymentMethods" component={PaymentMethodsScreen} />
    <Stack.Screen name="About" component={AboutScreen} />
    <Stack.Screen name="Settings" component={SettingsScreen} />
    <Stack.Screen name="EditProfile" component={EditProfileScreen} />
    <Stack.Screen name="Certificates" component={CertificatesScreen} />
    <Stack.Screen name="MealPlan" component={MealPlanScreen} />
  </Stack.Navigator>
);
