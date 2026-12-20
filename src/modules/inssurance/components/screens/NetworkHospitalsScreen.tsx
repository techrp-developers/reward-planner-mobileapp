import { useTranslation } from 'react-i18next';
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  TextInput,
  Linking,
  Alert,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { useAppTheme } from '../../../../theme/ThemeContext';
import { rs, fs } from '../../../../utils/responsive';
import OrderHeading from '../../../ecommerce/constants/heading/OrderHeading';
import InsuranceTabBar from '../InsuranceTabBar';

const NetworkHospitalsScreen: React.FC = () => {
  const { t: translateUi } = useTranslation('common');
  const navigation = useNavigation<any>();
  const { isDark } = useAppTheme();

  const [selectedSpecialty, setSelectedSpecialty] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const specialties = [
    { id: 'All', label: 'All Specialties' },
    { id: 'Cardiology', label: 'Cardiology' },
    { id: 'Orthopedics', label: 'Orthopedics' },
    { id: 'Pediatrics', label: 'Pediatrics' },
    { id: 'Oncology', label: 'Oncology' },
    { id: 'Neurology', label: 'Neurology' },
    { id: 'Surgery', label: 'General Surgery' },
  ];

  const hospitalsList = [
    {
      id: 'manipal',
      name: 'Manipal Hospital',
      address: 'Old Airport Road, HAL 2nd Stage, Bengaluru, Karnataka 560008',
      distance: '1.2 km away',
      rating: '4.8',
      reviews: '1.2k reviews',
      cashlessType: '100% Cashless Available',
      phone: '+918025024444',
      mapUrl: 'https://maps.google.com/?q=Manipal+Hospital+Old+Airport+Road+Bengaluru',
    },
    {
      id: 'sakra',
      name: 'Sakra World Hospital',
      address: '52/2 & 52/3, Devarabisanahalli, Outer Ring Road, Bengaluru, 560103',
      distance: '4.5 km away',
      rating: '4.7',
      reviews: '950 reviews',
      cashlessType: 'Cashless Treatment',
      phone: '+918049694969',
      mapUrl: 'https://maps.google.com/?q=Sakra+World+Hospital+Bengaluru',
    },
    {
      id: 'columbia',
      name: 'Columbia Asia Hospital',
      address: 'No. 22, 2nd Main, Yeshwanthpur, Bengaluru, Karnataka 560022',
      distance: '6.2 km away',
      rating: '4.6',
      reviews: '800 reviews',
      cashlessType: 'Cashless Treatment',
      phone: '+918039898960',
      mapUrl: 'https://maps.google.com/?q=Columbia+Asia+Hospital+Yeshwanthpur+Bengaluru',
    },
    {
      id: 'fortis',
      name: 'Fortis Hospital',
      address: '154/9, Bannerghatta Road, Opposite IIM-B, Bengaluru, 560076',
      distance: '8.1 km away',
      rating: '4.8',
      reviews: '1.5k reviews',
      cashlessType: '100% Cashless Available',
      phone: '+918066222222',
      mapUrl: 'https://maps.google.com/?q=Fortis+Hospital+Bannerghatta+Road+Bengaluru',
    },
  ];

  const handleDirections = (mapUrl: string) => {
    Linking.openURL(mapUrl).catch(() => {
      Alert.alert(translateUi('common:error'), 'Unable to open maps application.');
    });
  };

  const handleCall = (phone: string) => {
    Linking.openURL(`tel:${phone}`).catch(() => {
      Alert.alert(translateUi('common:error'), 'Calling is not supported on this device.');
    });
  };

  const handleBookAdmission = (hospitalName: string) => {
    Alert.alert(
      'Admission Intimation',
      `Would you like to start a cashless pre-authorization request at ${hospitalName}?`,
      [
        { text: translateUi('common:cancel'), style: 'cancel' },
        { 
          text: 'Proceed', 
          onPress: () => navigation.navigate('StartClaimScreen') 
        },
      ]
    );
  };

  // Filter list based on search query
  const filteredHospitals = hospitalsList.filter(h => 
    h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    h.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#000000' : '#F9FAFB' }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Header bar */}
      <OrderHeading
        title="Network Hospitals"
        isDark={isDark}
        fallbackRouteNames={['HealthDashboard', 'Home', 'Dashboard']}
        onHelpPress={() => (navigation as any).navigate('HelpForm', { context: 'dashboard' })}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContainer}>
        
        {/* Search and Location Blocks */}
        <View style={styles.searchBlock}>
          <View style={styles.inputsRow}>
            {/* Search Box */}
            <View style={[styles.searchBox, { backgroundColor: isDark ? '#151517' : '#FFFFFF', borderColor: isDark ? '#27272A' : '#E5E7EB' }]}>
              <MaterialCommunityIcons name="magnify" size={18} color={isDark ? '#71717A' : '#9CA3AF'} style={{ marginRight: 6 }} />
              <TextInput 
                placeholder="Search hospital, specialty or doctor" 
                placeholderTextColor={isDark ? '#52525B' : '#9CA3AF'}
                value={searchQuery}
                onChangeText={setSearchQuery}
                style={[styles.searchInput, { color: isDark ? '#FFFFFF' : '#111111' }]}
              />
            </View>
            {/* Location Selector */}
            <TouchableOpacity style={[styles.locationBtn, { backgroundColor: isDark ? '#151517' : '#FFFFFF', borderColor: isDark ? '#27272A' : '#E5E7EB' }]} activeOpacity={0.7}>
              <MaterialCommunityIcons name="map-marker" size={16} color="#111111" style={{ marginRight: 4 }} />
              <Text style={[styles.locationText, { color: isDark ? '#FFFFFF' : '#1F1F1F' }]}>Bengaluru</Text>
              <MaterialCommunityIcons name="chevron-down" size={14} color={isDark ? '#71717A' : '#9CA3AF'} />
            </TouchableOpacity>
          </View>

          {/* Specialties quick filter scroll */}
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false} 
            style={styles.specialtiesScroll}
            contentContainerStyle={styles.specialtiesContent}
          >
            {specialties.map((spec) => {
              const isSelected = selectedSpecialty === spec.id;
              return (
                <TouchableOpacity
                  key={spec.id}
                  style={[
                    styles.specChip,
                    { 
                      backgroundColor: isSelected ? '#111111' : isDark ? '#151517' : '#FFFFFF',
                      borderColor: isSelected ? '#111111' : isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)',
                    }
                  ]}
                  onPress={() => setSelectedSpecialty(spec.id)}
                  activeOpacity={0.8}
                >
                  <Text 
                    style={[
                      styles.specChipText, 
                      { 
                        color: isSelected ? '#FFFFFF' : isDark ? '#D4D4D8' : '#4B5563',
                        fontFamily: 'Manrope', fontWeight: isSelected ? '800' : '600'
                      }
                    ]}
                  >
                    {spec.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Network Hospital Count Banner */}
        <View style={[styles.infoBanner, { backgroundColor: isDark ? '#1F1F1F' : '#F3F4F6' }]}>
          <MaterialCommunityIcons name="shield-check" size={18} color="#10B981" />
          <View style={{ flex: 1, marginLeft: 6 }}>
            <Text style={[styles.infoBannerTitle, { color: isDark ? '#FFFFFF' : '#111111' }]}>
              6,200+ Network Hospitals
            </Text>
            <Text style={[styles.infoBannerText, { color: isDark ? '#A1A1AA' : '#111111' }]}>
              Enjoy 100% cashless claims at all network partner hospitals.
            </Text>
          </View>
        </View>

        {/* Hospitals Card List */}
        <View style={styles.hospitalsList}>
          {filteredHospitals.map((hospital) => (
            <View 
              key={hospital.id} 
              style={[styles.hospitalCard, { backgroundColor: isDark ? '#151517' : '#FFFFFF' }]}
            >
              {/* Card Main Info */}
              <View style={styles.cardHeaderRow}>
                <View style={[styles.hospIconBox, { backgroundColor: isDark ? '#27272A' : '#F9FAFB' }]}>
                  <MaterialCommunityIcons name="hospital-building" size={24} color="#EA580C" />
                </View>
                <View style={styles.hospTextCol}>
                  <View style={styles.hospNameRow}>
                    <Text style={[styles.hospName, { color: isDark ? '#FFFFFF' : '#111111' }]}>{hospital.name}</Text>
                    <View style={styles.ratingBox}>
                      <MaterialCommunityIcons name="star" size={12} color="#FBBF24" />
                      <Text style={styles.ratingText}>{hospital.rating}</Text>
                    </View>
                  </View>
                  <Text style={[styles.hospAddress, { color: isDark ? '#A1A1AA' : '#6B7280' }]} numberOfLines={2}>
                    {hospital.address}
                  </Text>
                </View>
              </View>

              {/* Distance and Cashless Status info bar */}
              <View style={[styles.metaBar, { borderBottomColor: isDark ? '#27272A' : '#F3F4F6' }]}>
                <View style={styles.metaCol}>
                  <MaterialCommunityIcons name="navigation-variant" size={12} color="#EA580C" />
                  <Text style={[styles.metaText, { color: '#EA580C' }]}>{hospital.distance}</Text>
                  <Text style={[styles.metaSub, { color: isDark ? '#71717A' : '#9CA3AF' }]}>({hospital.reviews})</Text>
                </View>

                <View style={[styles.cashlessBadge, { backgroundColor: '#ECFDF5' }]}>
                  <MaterialCommunityIcons name="shield-check" size={10} color="#10B981" style={{ marginRight: 2 }} />
                  <Text style={styles.cashlessText}>{hospital.cashlessType}</Text>
                </View>
              </View>

              {/* Action buttons row */}
              <View style={styles.cardActionRow}>
                <TouchableOpacity 
                  style={[styles.actionSubBtn, { borderColor: isDark ? '#52525B' : '#D1D5DB' }]} 
                  activeOpacity={0.7}
                  onPress={() => handleDirections(hospital.mapUrl)}
                >
                  <MaterialCommunityIcons name="directions" size={14} color={isDark ? '#A1A1AA' : '#4B5563'} style={{ marginRight: 4 }} />
                  <Text style={[styles.actionSubBtnText, { color: isDark ? '#A1A1AA' : '#4B5563' }]}>Directions</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.actionSubBtn, { borderColor: isDark ? '#52525B' : '#D1D5DB' }]} 
                  activeOpacity={0.7}
                  onPress={() => handleCall(hospital.phone)}
                >
                  <MaterialCommunityIcons name="phone" size={14} color={isDark ? '#A1A1AA' : '#4B5563'} style={{ marginRight: 4 }} />
                  <Text style={[styles.actionSubBtnText, { color: isDark ? '#A1A1AA' : '#4B5563' }]}>Call</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.bookBtn} 
                  activeOpacity={0.8}
                  onPress={() => handleBookAdmission(hospital.name)}
                >
                  <Text style={styles.bookBtnText}>Book Admission</Text>
                </TouchableOpacity>
              </View>

            </View>
          ))}
        </View>

      </ScrollView>

      {/* Custom Bottom Tab Bar (Highlighting Hospitals tab) */}
      <InsuranceTabBar active="claims" />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: rs(16),
    paddingVertical: rs(10),
    marginTop: rs(24),
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(10),
  },
  backBtn: {
    width: rs(34),
    height: rs(34),
    borderRadius: rs(17),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.5,
    borderColor: 'rgba(0,0,0,0.06)',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  headerTitle: {
    fontSize: fs(18),
    fontFamily: 'Manrope', fontWeight: '700',
  },
  scrollContainer: {
    paddingHorizontal: rs(16),
    paddingBottom: rs(96), // Space for bottom tab bar
  },
  searchBlock: {
    marginTop: rs(12),
  },
  inputsRow: {
    flexDirection: 'row',
    gap: rs(8),
  },
  searchBox: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: rs(10),
    borderRadius: rs(10),
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: fs(13),
    paddingVertical: rs(6),
  },
  locationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: rs(10),
    borderRadius: rs(10),
    borderWidth: 1,
    minWidth: rs(105),
  },
  locationText: {
    fontSize: fs(13),
    fontFamily: 'Manrope', fontWeight: '700',
  },
  specialtiesScroll: {
    marginTop: rs(12),
    maxHeight: rs(38),
  },
  specialtiesContent: {
    alignItems: 'center',
    paddingRight: rs(16),
    gap: rs(6),
  },
  specChip: {
    paddingHorizontal: rs(12),
    paddingVertical: rs(5),
    borderRadius: rs(20),
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  specChipText: {
    fontSize: fs(12),
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: rs(12),
    borderRadius: rs(20),
    marginTop: rs(16),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  infoBannerTitle: {
    fontSize: fs(13.5),
    fontFamily: 'Manrope', fontWeight: '700',
  },
  infoBannerText: {
    fontSize: fs(11.5),
    lineHeight: fs(12),
    fontFamily: 'Manrope', fontWeight: '600',
    marginTop: rs(2),
  },
  hospitalsList: {
    marginTop: rs(16),
    gap: rs(12),
  },
  hospitalCard: {
    borderRadius: rs(20),
    padding: rs(12),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.06)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(10),
  },
  hospIconBox: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(8),
    alignItems: 'center',
    justifyContent: 'center',
  },
  hospTextCol: {
    flex: 1,
  },
  hospNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hospName: {
    fontSize: fs(14.5),
    fontFamily: 'Manrope', fontWeight: '700',
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    paddingHorizontal: rs(6),
    paddingVertical: rs(2),
    borderRadius: rs(4),
    borderWidth: 0.5,
    borderColor: '#FEF3C7',
  },
  ratingText: {
    fontSize: fs(11.5),
    fontFamily: 'Manrope', fontWeight: '700',
    color: '#D97706',
    marginLeft: rs(2),
  },
  hospAddress: {
    fontSize: fs(12),
    lineHeight: fs(12.5),
    fontFamily: 'Manrope', fontWeight: '500',
    marginTop: rs(3),
  },
  metaBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: rs(10),
    paddingBottom: rs(10),
    borderBottomWidth: 0.5,
  },
  metaCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(3),
  },
  metaText: {
    fontSize: fs(12),
    fontFamily: 'Manrope', fontWeight: '700',
  },
  metaSub: {
    fontSize: fs(11.5),
    fontFamily: 'Manrope', fontWeight: '500',
  },
  cashlessBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: rs(6),
    paddingVertical: rs(2.5),
    borderRadius: rs(4),
  },
  cashlessText: {
    fontSize: fs(11),
    color: '#047857',
    fontFamily: 'Manrope', fontWeight: '700',
  },
  cardActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: rs(10),
    gap: rs(8),
  },
  actionSubBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: rs(7),
    paddingHorizontal: rs(10),
    borderRadius: rs(8),
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  actionSubBtnText: {
    fontSize: fs(12),
    fontFamily: 'Manrope', fontWeight: '700',
  },
  bookBtn: {
    flex: 1.5,
    backgroundColor: '#111111',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: rs(7),
    borderRadius: rs(8),
  },
  bookBtnText: {
    color: '#FFFFFF',
    fontSize: fs(12),
    fontFamily: 'Manrope', fontWeight: '700',
  },
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: rs(68),
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopWidth: 0.5,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 4,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    height: '100%',
  },
  tabLabel: {
    fontSize: fs(13),
    marginTop: rs(2),
    fontFamily: 'Manrope', fontWeight: '600',
  },
});

export default NetworkHospitalsScreen;
