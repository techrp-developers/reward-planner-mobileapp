import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RootNavigator from './src/navigation/RootNavigator';
import { AuthProvider } from './src/modules/common/auth/context/AuthContext';
import { AlertProvider, AlertContainer } from './src/modules/ecommerce/components/alerts';
import { CartProvider } from './src/modules/ecommerce/context/CartContext';
import { CmsAppShellProvider } from './src/modules/common/cms/CmsAppShellContext';
import { NavigationContainer, LinkingOptions, NavigatorScreenParams } from "@react-navigation/native";
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './src/query/queryClient';
import { AppThemeProvider } from "./src/theme/ThemeContext";
import NetworkGuard from './src/modules/common/noInternet/NetworkGuard';
import PushNotificationManager from './src/modules/common/notifications/PushNotificationManager';
import { navigationRef } from './src/navigation/navigationRef';
import { useFestivalIcon } from './src/hooks/useFestivalIcon';
import { LanguageProvider } from './src/i18n/LanguageContext';
type AuthModalStackParamList = {
  Login: undefined;
  LoginOTP: { identifier: string };
};

type RootStackParamList = {
  SplashScreen: undefined;
  AuthStack: NavigatorScreenParams<AuthModalStackParamList>;
  AppStack: undefined;
};

const linking: LinkingOptions<RootStackParamList> = {
  filter: url => !url.startsWith('rewardplanners://share/'),
  prefixes: ['rewardplanners://', 'rewardapp://'],
  config: {
    screens: {
      AuthStack: {
        screens: {
          Login: 'login',
          LoginOTP: 'login/otp',
        },
      },
    },
  },
};

export default function App() {
  useFestivalIcon();
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AppThemeProvider>
          <AlertProvider>
            <AuthProvider>
              <LanguageProvider>
                <CartProvider>
                  <CmsAppShellProvider>
                    <NetworkGuard>
                      <NavigationContainer ref={navigationRef} linking={linking}>
                        <PushNotificationManager />
                        <AlertContainer />
                        <RootNavigator />
                      </NavigationContainer>
                    </NetworkGuard>
                  </CmsAppShellProvider>
                </CartProvider>
              </LanguageProvider>
            </AuthProvider>
          </AlertProvider>
        </AppThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}


