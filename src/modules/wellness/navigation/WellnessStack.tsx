import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { WellnessProvider } from '../context/WellnessContext';
import type { WellnessStackParamList } from './types';
import WellnessHomeScreen from '../components/screens/WellnessHomeScreen';
import WellnessExploreScreen from '../components/screens/WellnessExploreScreen';
import BookSessionScreen from '../components/screens/BookSessionScreen';
import ReviewAndPayScreen from '../components/screens/ReviewAndPayScreen';
import BookingConfirmedScreen from '../components/screens/BookingConfirmedScreen';
import MySessionsScreen from '../components/screens/MySessionsScreen';
import WellnessHelpScreen from '../components/screens/WellnessHelpScreen';

const Stack = createNativeStackNavigator<WellnessStackParamList>();

export default function WellnessStack() {
  return (
    <WellnessProvider>
      <Stack.Navigator
        id="WellnessStack"
        initialRouteName="WellnessHome"
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          gestureEnabled: true,
        }}
      >
        <Stack.Screen
          name="WellnessHome"
          component={WellnessHomeScreen}
          options={{ animation: 'none' }}
        />
        <Stack.Screen
          name="WellnessExplore"
          component={WellnessExploreScreen}
          options={{ animation: 'none' }}
        />
        <Stack.Screen
          name="MySessions"
          component={MySessionsScreen}
          options={{ animation: 'none' }}
        />
        <Stack.Screen
          name="WellnessHelp"
          component={WellnessHelpScreen}
          options={{ animation: 'none' }}
        />
        <Stack.Screen name="BookSession" component={BookSessionScreen} />
        <Stack.Screen name="ReviewAndPay" component={ReviewAndPayScreen} />
        <Stack.Screen
          name="BookingConfirmed"
          component={BookingConfirmedScreen}
          options={{ gestureEnabled: false }}
        />
      </Stack.Navigator>
    </WellnessProvider>
  );
}
