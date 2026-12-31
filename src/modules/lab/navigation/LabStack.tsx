import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { LabStackParamList } from './types';
import LabWidgetScreen from '../screens/LabWidgetScreen';
import HealthHomeScreen from '../screens/HealthHomeScreen';

const Stack = createNativeStackNavigator<LabStackParamList>();

export default function LabStack() {
  return (
    <Stack.Navigator
      id="LabStack"
      initialRouteName="LabWidget"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        gestureEnabled: true,
      }}
    >
      <Stack.Screen name="LabWidget" component={LabWidgetScreen} />
      <Stack.Screen name="HealthHome" component={HealthHomeScreen} />
    </Stack.Navigator>
  );
}
