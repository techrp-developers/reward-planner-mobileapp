// navigation/types.ts
import type { NavigatorScreenParams } from '@react-navigation/native';
import type { MainTabParamList } from '../modules/ecommerce/navigation/types';

export type RootStackParamList = {
  SplashScreen: undefined;
  AuthStack: undefined;
  AppStack: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  ServiceStack: undefined;
  HealthStack: { screen?: string; params?: any } | undefined;
  LabStack: { screen?: string; params?: any } | undefined;
  WellnessStack: { screen?: string; params?: any } | undefined;
  RewardStack: { moduleName?: string } | undefined;
  ComingSoon: { moduleName?: string } | undefined;
  BottomTabs: undefined;
  ProductModule: { moduleName?: string } | undefined;
  ServicesModule: { moduleName?: string } | undefined;
  PaymentsModule: { moduleName?: string } | undefined;
  DineOutModule: { moduleName?: string } | undefined;
  Checkout: undefined;
  Profile: undefined;
  Orders: undefined;
  Address: undefined;
  WalletHistory: undefined;
  Notification: undefined;
  NotificationSettings: undefined;
  SearchScreen: undefined;
  BBPSHomeStack: undefined;
  ExploreModule: undefined;
  LoanStack: undefined;
  HelpForm: undefined;
  StepCount: undefined;
  TermsAndConditions: undefined;
  OrderConfirmedScreen: { order_id?: number } | undefined;
};
