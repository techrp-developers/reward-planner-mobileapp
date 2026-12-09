import React, { useCallback, useRef } from 'react';
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type {
  DoctorDetailsRouteItem,
  HealthStackParamList,
} from '../../navigation/types';
import HealthBottomTabs, {
  HEALTH_TAB_BAR_HEIGHT,
  type HealthTabKey,
} from '../HealthBottomTabs';
import DrImageSvg from '../../assets/homescreenimages/drimage.svg';
import DrImage2Svg from '../../assets/homescreenimages/drimage2.svg';
import DrFullImgSvg from '../../assets/homescreenimages/drfullimg.svg';

type NavigationProp = NativeStackNavigationProp<HealthStackParamList>;

interface UpcomingAppointmentItem extends DoctorDetailsRouteItem {
  id: string;
  clinicName: string;
  dateLabel: string;
}

const UPCOMING_APPOINTMENTS_LIST: UpcomingAppointmentItem[] = [
  {
    id: 'appt-1',
    name: 'Dr James Center',
    specialty: 'Cardiologist',
    clinicName: 'City Heart & Care Clinic',
    dateLabel: 'Today',
    timeSlot: '8:00 am - 5:00 pm',
    rating: '4.8',
    avatarType: 'james',
  },
  {
    id: 'appt-2',
    name: 'Dr Priya Mehta',
    specialty: 'Dermatologist',
    clinicName: 'Apollo Wellness Centre',
    dateLabel: 'Tomorrow',
    timeSlot: '10:30 am - 2:00 pm',
    rating: '4.9',
    avatarType: 'priya',
  },
  {
    id: 'appt-3',
    name: 'Dr. Aarav Sharma',
    specialty: 'General Physician',
    clinicName: 'MedCare Multispeciality Clinic',
    dateLabel: 'Fri, 14 Aug',
    timeSlot: '9:00 am - 6:00 pm',
    rating: '4.8',
    avatarType: 'aarav',
  },
  {
    id: 'appt-4',
    name: 'Dr James Center',
    specialty: 'Cardiologist',
    clinicName: 'City Heart & Care Clinic',
    dateLabel: 'Mon, 17 Aug',
    timeSlot: '11:00 am - 4:00 pm',
    rating: '4.8',
    avatarType: 'james',
  },
];

export default function AppointmentsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<ScrollView>(null);

  const handleBottomTabPress = useCallback(
    (tab: HealthTabKey) => {
      if (tab === 'Home') {
        navigation.navigate('Home');
      } else if (tab === 'Appointments') {
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      } else if (tab === 'Reports') {
        navigation.navigate('LabSectionScreen');
      } else if (tab === 'Profile') {
        const parentNav = (navigation as any).getParent?.() ?? navigation;
        parentNav.navigate('Profile', { context: 'dashboard' });
      }
    },
    [navigation],
  );

  const handleGoToAppHome = useCallback(() => {
    const parentNav = (navigation as any).getParent?.() ?? navigation;
    parentNav.navigate('Dashboard');
  }, [navigation]);

  const renderAvatar = (avatarType?: DoctorDetailsRouteItem['avatarType']) => {
    if (avatarType === 'priya') {
      return (
        <DrImage2Svg
          width="100%"
          height="100%"
          preserveAspectRatio="xMidYMid slice"
        />
      );
    }
    if (avatarType === 'aarav') {
      return (
        <DrFullImgSvg
          width="100%"
          height="100%"
          preserveAspectRatio="xMidYMid slice"
        />
      );
    }
    return <DrImageSvg width={54} height={54} />;
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <MaterialCommunityIcons
            name="chevron-left"
            size={28}
            color="#1E293B"
          />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Upcoming Appointments</Text>

        <View style={styles.headerSpacer} />
      </View>

      {/* Upcoming Appointments List */}
      <ScrollView
        ref={scrollViewRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingBottom:
              HEALTH_TAB_BAR_HEIGHT + Math.max(insets.bottom, 8) + 24,
          },
        ]}
      >
        {UPCOMING_APPOINTMENTS_LIST.map(appt => (
          <TouchableOpacity
            key={appt.id}
            activeOpacity={0.88}
            style={styles.appointmentCard}
            onPress={() =>
              navigation.navigate('DoctorDetailsScreen', {
                doctor: {
                  name: appt.name,
                  specialty: appt.specialty,
                  timeSlot: appt.timeSlot,
                  rating: appt.rating,
                  avatarType: appt.avatarType,
                },
              })
            }
          >
            <View style={styles.appointmentMainRow}>
              <View style={styles.appointmentAvatarWrap}>
                {renderAvatar(appt.avatarType)}
              </View>

              <View style={styles.appointmentInfo}>
                <Text style={styles.appointmentDoctorName} numberOfLines={1}>
                  {appt.name}
                </Text>
                <Text style={styles.appointmentSpecialty} numberOfLines={1}>
                  {appt.specialty}
                </Text>
                <Text style={styles.appointmentClinicText} numberOfLines={1}>
                  {appt.clinicName}
                </Text>
              </View>

              <View style={styles.appointmentRightCol}>
                <View style={styles.appointmentRatingPill}>
                  <MaterialCommunityIcons
                    name="star"
                    size={14}
                    color="#F59E0B"
                  />
                  <Text style={styles.appointmentRatingText}>
                    {appt.rating}
                  </Text>
                </View>
                <View style={styles.appointmentChevronCircle}>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={18}
                    color="#00838F"
                  />
                </View>
              </View>
            </View>

            <View style={styles.appointmentFooterDivider} />

            <View style={styles.appointmentFooterRow}>
              <View style={styles.appointmentFooterPill}>
                <MaterialCommunityIcons
                  name="calendar-check-outline"
                  size={14}
                  color="#00838F"
                />
                <Text style={styles.appointmentFooterText}>
                  {appt.dateLabel}
                </Text>
              </View>

              <View style={styles.appointmentFooterPill}>
                <MaterialCommunityIcons
                  name="clock-outline"
                  size={14}
                  color="#00838F"
                />
                <Text style={styles.appointmentFooterText}>
                  {appt.timeSlot}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <HealthBottomTabs
        activeTabKey="Appointments"
        onTabPress={handleBottomTabPress}
        onCenterPress={handleGoToAppHome}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.2,
  },
  headerSpacer: {
    width: 36,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 12,
  },
  appointmentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  appointmentMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  appointmentAvatarWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    overflow: 'hidden',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#B2EBF2',
  },
  appointmentInfo: {
    flex: 1,
    marginLeft: 12,
    gap: 2,
  },
  appointmentDoctorName: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  appointmentSpecialty: {
    fontSize: 13,
    fontWeight: '600',
    color: '#00838F',
  },
  appointmentClinicText: {
    fontSize: 12,
    fontWeight: '400',
    color: '#64748B',
  },
  appointmentRightCol: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  appointmentRatingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 999,
  },
  appointmentRatingText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#B45309',
  },
  appointmentChevronCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appointmentFooterDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginTop: 12,
    marginBottom: 10,
  },
  appointmentFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  appointmentFooterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  appointmentFooterText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#334155',
  },
});
