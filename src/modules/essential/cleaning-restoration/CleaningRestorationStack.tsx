import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { CleaningRestorationParamList } from './navigation';

const Stack = createNativeStackNavigator<CleaningRestorationParamList>();

export default function CleaningRestorationStack() {
  return (
    <Stack.Navigator initialRouteName="CleaningRestorationCategories" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="CleaningRestorationComingSoon" getComponent={() => require("./screens/CleaningRestorationComingSoonScreen").default} />
      <Stack.Screen name="CleaningRestorationCategories" getComponent={() => require("./screens/CleaningRestorationCategoriesScreen").default} />
      <Stack.Screen name="CleaningRestorationEnquiry" getComponent={() => require("./screens/CleaningRestorationEnquiryScreen").default} />
      <Stack.Screen name="CleaningRestorationConfirmation" getComponent={() => require("./screens/CleaningRestorationConfirmationScreen").default} />
      <Stack.Screen name="CleaningRestorationEnquiries" getComponent={() => require("./screens/CleaningRestorationEnquiriesScreen").default} />
      <Stack.Screen name="CleaningRestorationEnquiryDetail" getComponent={() => require("./screens/CleaningRestorationEnquiryDetailScreen").default} />
      <Stack.Screen name="CleaningRestorationPayment" getComponent={() => require("./screens/CleaningRestorationPaymentScreen").default} />
    </Stack.Navigator>
  );
}
