import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { HealthStackParamList } from "./types";
import LabSectionScreen from "../components/screens/LabSectionScreen";
import HomeScreen from "../components/screens/HomeScreen";
import ProvidersScreen from "../components/screens/ProvidersScreen";
import EventsScreen from "../components/screens/EventsScreen";
import AppointmentsScreen from "../components/screens/AppointmentsScreen";
import DoctorDetailsScreen from "../components/screens/DoctorDetailsScreen";
import FullBodyScreen from "../components/screens/FullBodyScreen";
import MenCheckupScreen from "../components/screens/MenCheckupScreen";
import WomenCheckupScreen from "../components/screens/WomenCheckupScreen";
import KidsCheckupScreen from "../components/screens/KidsCheckupScreen";
import SeniorsCheckupScreen from "../components/screens/SeniorsCheckupScreen";
import SexualCheckupScreen from "../components/screens/SexualCheckupScreen";
import DiabetesCheckupScreen from "../components/screens/DiabetesCheckupScreen";
import MostBookedTestsScreen from "../components/screens/MostBookedTestsScreen";
import VitalBodyPartScreen from "../components/screens/VitalBodyPartScreen";
import FullBodyDetailsScreen from "../components/screens/FullBodyDetailsScreen";
import LabTestsPackagesScreen from "../components/screens/LabTestsPackagesScreen";
import BookAppointment from "../components/screens/BookAppointment";
import UploadPrescription from "../components/screens/UploadPrescription";
import ComingSoonScreen from "../components/screens/ComingSoonScreen";

const Stack = createNativeStackNavigator<HealthStackParamList>();

export default function HealthHomeStack() {
  return (
    <Stack.Navigator
      id="HealthHomeStack"
      initialRouteName="Home"
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
        gestureEnabled: true,
      }}
    >
      <Stack.Screen name="LabSectionScreen" component={LabSectionScreen} />
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="ProvidersScreen" component={ProvidersScreen} />
      <Stack.Screen name="EventsScreen" component={EventsScreen} />
      <Stack.Screen name="AppointmentsScreen" component={AppointmentsScreen} />
      <Stack.Screen
        name="DoctorDetailsScreen"
        component={DoctorDetailsScreen}
      />
      <Stack.Screen name="FullBodyScreen" component={FullBodyScreen} />
      <Stack.Screen name="MenCheckupScreen" component={MenCheckupScreen} />
      <Stack.Screen name="WomenCheckupScreen" component={WomenCheckupScreen} />
      <Stack.Screen name="KidsCheckupScreen" component={KidsCheckupScreen} />
      <Stack.Screen name="SeniorsCheckupScreen" component={SeniorsCheckupScreen} />
      <Stack.Screen name="SexualCheckupScreen" component={SexualCheckupScreen} />
      <Stack.Screen name="DiabetesCheckupScreen" component={DiabetesCheckupScreen} />
      <Stack.Screen name="MostBookedTestsScreen" component={MostBookedTestsScreen} />
      <Stack.Screen name="VitalBodyPartScreen" component={VitalBodyPartScreen} />
      <Stack.Screen
        name="FullBodyDetailsScreen"
        component={FullBodyDetailsScreen}
      />
      <Stack.Screen
        name="LabTestsPackagesScreen"
        component={LabTestsPackagesScreen}
      />
      <Stack.Screen name="BookAppointment" component={BookAppointment} />
      <Stack.Screen
        name="UploadPrescription"
        component={UploadPrescription}
      />
      <Stack.Screen name="ComingSoonScreen" component={ComingSoonScreen} />
    </Stack.Navigator>
  );
}
