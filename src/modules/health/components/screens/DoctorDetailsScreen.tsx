import React, { useCallback, useState } from 'react';
import {
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { HealthStackParamList } from '../../navigation/types';
import DrImageSvg from '../../assets/homescreenimages/drimage.svg';
import DrFullImgSvg from '../../assets/homescreenimages/drfullimg.svg';
import DrImage2Svg from '../../assets/homescreenimages/drimage2.svg';

type NavigationProp = NativeStackNavigationProp<HealthStackParamList>;
type DoctorDetailsRouteProp = RouteProp<
  HealthStackParamList,
  'DoctorDetailsScreen'
>;

const DAYS = [
  { id: 'mon-10', day: 'Mon', date: '10' },
  { id: 'tue-11', day: 'Tue', date: '11' },
  { id: 'wed-12', day: 'Wed', date: '12' },
  { id: 'thu-13', day: 'Thu', date: '13' },
  { id: 'fri-14', day: 'Fri', date: '14' },
] as const;

const TIME_SLOTS = ['08:00 am', '10:00 am', '2:30 pm', '5:30 pm'] as const;

const SYMPTOMS = [
  'Fever',
  'Headache',
  'Abdominal Pain',
  'Sore Throat',
  'Dizziness',
] as const;

export default function DoctorDetailsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<DoctorDetailsRouteProp>();
  const insets = useSafeAreaInsets();

  const doctor = route.params?.doctor ?? {
    name: 'Dr James Center',
    specialty: 'Cardiologist',
    timeSlot: '8:00 am- 5:00 pm',
    rating: '4.8',
    avatarType: 'james' as const,
  };

  const [selectedDayId, setSelectedDayId] = useState<string | null>(null);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string | null>(null);
  const [symptomSearch, setSymptomSearch] = useState('');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);

  const toggleSymptom = useCallback((symptom: string) => {
    setSelectedSymptoms(prev =>
      prev.includes(symptom)
        ? prev.filter(item => item !== symptom)
        : [...prev, symptom],
    );
  }, []);

  const isBookingReady = Boolean(
    selectedDayId &&
      selectedTimeSlot &&
      (selectedSymptoms.length > 0 || symptomSearch.trim().length > 0),
  );

  const handleBookNow = useCallback(() => {
    if (!isBookingReady) {
      Alert.alert(
        'Select Appointment Details',
        'Please select a day, time slot, and at least one symptom to book.',
      );
      return;
    }

    const pickedDay = DAYS.find(d => d.id === selectedDayId);
    const chosenSymptoms = [
      ...selectedSymptoms,
      ...(symptomSearch.trim() ? [symptomSearch.trim()] : []),
    ].join(', ');

    Alert.alert(
      'Appointment Booked',
      `${doctor.name} (${doctor.specialty})\nDate: ${pickedDay?.day} ${pickedDay?.date} August\nTime: ${selectedTimeSlot}\nSymptoms: ${chosenSymptoms}`,
      [
        {
          text: 'OK',
          onPress: () => navigation.goBack(),
        },
      ],
    );
  }, [
    isBookingReady,
    selectedDayId,
    selectedTimeSlot,
    selectedSymptoms,
    symptomSearch,
    doctor.name,
    doctor.specialty,
    navigation,
  ]);

  const renderDoctorPortrait = () => {
    if (doctor.avatarType === 'aarav') {
      return (
        <DrFullImgSvg
          width="100%"
          height="100%"
          preserveAspectRatio="xMidYMid slice"
        />
      );
    }
    if (doctor.avatarType === 'priya') {
      return (
        <DrImage2Svg
          width="100%"
          height="100%"
          preserveAspectRatio="xMidYMid slice"
        />
      );
    }
    return <DrImageSvg width={120} height={120} />;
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

        <Text style={styles.headerTitle}>Doctor Details</Text>

        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 24) + 12 },
        ]}
      >
        {/* Doctor Top Summary Row */}
        <View style={styles.doctorSummaryRow}>
          <View style={styles.doctorPortraitBox}>{renderDoctorPortrait()}</View>

          <View style={styles.doctorInfoCol}>
            <Text style={styles.doctorName}>{doctor.name}</Text>
            <Text style={styles.doctorSpecialty}>{doctor.specialty}</Text>
            <Text style={styles.doctorTimeSlot}>{doctor.timeSlot}</Text>
            <View style={styles.ratingRow}>
              <MaterialCommunityIcons name="star" size={16} color="#FBBF24" />
              <Text style={styles.ratingText}>{doctor.rating}</Text>
            </View>
          </View>
        </View>

        {/* Subtle Dashed Divider */}
        <View style={styles.dashedDivider} />

        {/* Appointment Slot Header */}
        <View style={styles.slotHeaderRow}>
          <Text style={styles.sectionTitle}>Appointment Slot</Text>
          <View style={styles.monthRow}>
            <MaterialCommunityIcons
              name="calendar-month-outline"
              size={18}
              color="#374151"
            />
            <Text style={styles.monthText}>August</Text>
          </View>
        </View>

        {/* 5 Day Circles */}
        <View style={styles.daysRow}>
          {DAYS.map(item => {
            const isSelected = selectedDayId === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.82}
                style={[styles.dayCircle, isSelected && styles.dayCircleSelected]}
                onPress={() => setSelectedDayId(item.id)}
              >
                <Text
                  style={[
                    styles.dayLabel,
                    isSelected && styles.dayTextSelected,
                  ]}
                >
                  {item.day}
                </Text>
                <Text
                  style={[
                    styles.dateLabel,
                    isSelected && styles.dayTextSelected,
                  ]}
                >
                  {item.date}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Time Slot Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.timeSlotsRow}
        >
          {TIME_SLOTS.map(slot => {
            const isSelected = selectedTimeSlot === slot;
            const displayLabel =
              isSelected && slot === '08:00 am' ? '8:00 am' : slot;
            return (
              <TouchableOpacity
                key={slot}
                activeOpacity={0.82}
                style={[styles.timePill, isSelected && styles.timePillSelected]}
                onPress={() => setSelectedTimeSlot(slot)}
              >
                <Text
                  style={[
                    styles.timePillText,
                    isSelected && styles.timePillTextSelected,
                  ]}
                >
                  {displayLabel}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Describe your symptoms */}
        <Text style={[styles.sectionTitle, styles.symptomsTitle]}>
          Describe your symptoms
        </Text>

        <View style={styles.symptomInputBox}>
          <MaterialCommunityIcons
            name="magnify"
            size={21}
            color="#374151"
            style={styles.symptomSearchIcon}
          />
          <TextInput
            style={styles.symptomInput}
            placeholder="Your symptoms"
            placeholderTextColor="#9CA3AF"
            value={symptomSearch}
            onChangeText={setSymptomSearch}
            returnKeyType="done"
          />
        </View>

        {/* Symptom Chips */}
        <View style={styles.symptomsGrid}>
          {SYMPTOMS.map(symptom => {
            const isSelected = selectedSymptoms.includes(symptom);
            return (
              <TouchableOpacity
                key={symptom}
                activeOpacity={0.82}
                style={[
                  styles.symptomChip,
                  isSelected && styles.symptomChipSelected,
                ]}
                onPress={() => toggleSymptom(symptom)}
              >
                <Text
                  style={[
                    styles.symptomChipText,
                    isSelected && styles.symptomChipTextSelected,
                  ]}
                >
                  {symptom}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Bottom CTA Button */}
        <TouchableOpacity
          activeOpacity={0.88}
          style={[
            styles.bookNowBtn,
            isBookingReady
              ? styles.bookNowBtnActive
              : styles.bookNowBtnInactive,
          ]}
          onPress={handleBookNow}
        >
          <Text
            style={[
              styles.bookNowBtnText,
              isBookingReady
                ? styles.bookNowBtnTextActive
                : styles.bookNowBtnTextInactive,
            ]}
          >
            Book Now
          </Text>
        </TouchableOpacity>
      </ScrollView>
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
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },

  /* Doctor Top Section */
  doctorSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 18,
  },
  doctorPortraitBox: {
    width: 122,
    height: 112,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#EBEBEB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doctorInfoCol: {
    flex: 1,
    marginLeft: 16,
    gap: 5,
  },
  doctorName: {
    fontSize: 16.5,
    fontWeight: '600',
    color: '#111827',
  },
  doctorSpecialty: {
    fontSize: 13.5,
    fontWeight: '400',
    color: '#6B7280',
  },
  doctorTimeSlot: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#111827',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  dashedDivider: {
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#E5E7EB',
    marginBottom: 16,
  },

  /* Appointment Slot */
  slotHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  monthText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  daysRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  dayCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  dayCircleSelected: {
    backgroundColor: '#257DF4',
    borderColor: '#257DF4',
  },
  dayLabel: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#374151',
  },
  dateLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginTop: 1,
  },
  dayTextSelected: {
    color: '#FFFFFF',
  },
  timeSlotsRow: {
    gap: 10,
    marginTop: 18,
    paddingRight: 4,
  },
  timePill: {
    height: 40,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timePillSelected: {
    backgroundColor: '#257DF4',
    borderColor: '#257DF4',
  },
  timePillText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#1F2937',
  },
  timePillTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },

  /* Symptoms */
  symptomsTitle: {
    marginTop: 24,
  },
  symptomInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    marginTop: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  symptomSearchIcon: {
    marginRight: 10,
  },
  symptomInput: {
    flex: 1,
    fontSize: 14.5,
    color: '#111827',
    paddingVertical: 0,
  },
  symptomsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 18,
  },
  symptomChip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  symptomChipSelected: {
    backgroundColor: '#257DF4',
    borderColor: '#257DF4',
  },
  symptomChipText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#1F2937',
  },
  symptomChipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },

  /* Book Now CTA */
  bookNowBtn: {
    marginTop: 32,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookNowBtnInactive: {
    backgroundColor: '#E2E2E2',
  },
  bookNowBtnActive: {
    backgroundColor: '#257DF4',
    shadowColor: '#257DF4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  bookNowBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  bookNowBtnTextInactive: {
    color: '#111827',
  },
  bookNowBtnTextActive: {
    color: '#FFFFFF',
  },
});
