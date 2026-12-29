import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Dimensions,
  Image,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import type { HealthStackParamList } from '../../navigation/types';

const CbcImg = require('../../assets/images/cbc.png');
const LftImg = require('../../assets/images/lft.png');

type Props = NativeStackScreenProps<HealthStackParamList, 'BookAppointment'>;

interface CartTestItem {
  id: string;
  title: string;
  reportTimeText: string;
  reportHrs: string;
  price: number;
  originalPrice: number;
  image: any;
}

const ALL_TEST_DEFS: Record<string, CartTestItem> = {
  cbc: {
    id: 'cbc',
    title: 'CBC (Complete Blood Count)',
    reportTimeText: 'Report in ',
    reportHrs: '7 hrs',
    price: 309,
    originalPrice: 389,
    image: CbcImg,
  },
  lft: {
    id: 'lft',
    title: 'LFT(Liver Function Test)',
    reportTimeText: 'Report in ',
    reportHrs: '7 hrs',
    price: 300,
    originalPrice: 779,
    image: LftImg,
  },
  cbc_2: {
    id: 'cbc_2',
    title: 'CBC (Complete Blood Count)',
    reportTimeText: 'Report in ',
    reportHrs: '7 hrs',
    price: 250,
    originalPrice: 389,
    image: CbcImg,
  },
  lft_2: {
    id: 'lft_2',
    title: 'LFT(Liver Function Test)',
    reportTimeText: 'Report in ',
    reportHrs: '7 hrs',
    price: 300,
    originalPrice: 779,
    image: LftImg,
  },
};

export default function BookAppointment({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();

  // Initial cart items from navigation route, fallback to CBC test matching mockup
  const initialItems = useMemo(() => {
    const passed = route.params?.cartItems;
    if (passed && passed.length > 0) {
      return passed;
    }
    return ['cbc'];
  }, [route.params?.cartItems]);

  const [cartItemIds, setCartItemIds] = useState<string[]>(initialItems);
  const [patientCounts, setPatientCounts] = useState<Record<string, number>>(
    route.params?.patientCounts || { cbc: 1 },
  );

  const [selectedDelivery, setSelectedDelivery] = useState<'faster' | 'standard'>('faster');
  const [isPatientModalVisible, setIsPatientModalVisible] = useState(false);
  const [selectedItemForPatient, setSelectedItemForPatient] = useState<string | null>(null);
  const [isBillSummaryVisible, setIsBillSummaryVisible] = useState(false);

  const mergedDefs = useMemo(() => {
    const custom = route.params?.customTestDefs;
    if (!custom) return ALL_TEST_DEFS;
    const out: Record<string, CartTestItem> = { ...ALL_TEST_DEFS };
    Object.values(custom).forEach(def => {
      out[def.id] = { ...def, image: CbcImg };
    });
    return out;
  }, [route.params?.customTestDefs]);

  // Active cart items array
  const activeItems = useMemo(() => {
    return cartItemIds
      .map(id => mergedDefs[id] || ALL_TEST_DEFS.cbc)
      .filter(Boolean);
  }, [cartItemIds, mergedDefs]);

  // Total patient count
  const totalPatients = useMemo(() => {
    return cartItemIds.reduce((sum, id) => sum + (patientCounts[id] || 1), 0);
  }, [cartItemIds, patientCounts]);

  // Pricing calculation
  const itemsTotal = useMemo(() => {
    return cartItemIds.reduce((sum, id) => {
      const def = mergedDefs[id] || ALL_TEST_DEFS.cbc;
      const count = patientCounts[id] || 1;
      return sum + def.price * count;
    }, 0);
  }, [cartItemIds, mergedDefs, patientCounts]);

  const deliveryFee = selectedDelivery === 'faster' ? 29 : 0;
  const platformFee = itemsTotal > 0 ? 0 : 0; // matching exactly ₹338 (309 + 29 = 338)
  const finalTotal = itemsTotal > 0 ? itemsTotal + deliveryFee + platformFee : 0;

  const handleOpenPatientModal = useCallback((testId: string) => {
    setSelectedItemForPatient(testId);
    setIsPatientModalVisible(true);
  }, []);

  const handleSelectPatientCount = useCallback(
    (count: number) => {
      if (selectedItemForPatient) {
        setPatientCounts(prev => ({ ...prev, [selectedItemForPatient]: count }));
      }
      setIsPatientModalVisible(false);
    },
    [selectedItemForPatient],
  );

  const handleRemoveItem = useCallback(
    (testId: string) => {
      setCartItemIds(prev => prev.filter(id => id !== testId));
      setPatientCounts(prev => {
        const copy = { ...prev };
        delete copy[testId];
        return copy;
      });
      setIsPatientModalVisible(false);
    },
    [],
  );

  const handleContinue = useCallback(() => {
    Alert.alert(
      'Proceed to Booking',
      `Total payable: ₹${finalTotal}. Proceed to select slot & patient details?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: () => {
            Alert.alert('Booking Confirmed', 'Your home sample collection is scheduled successfully!', [
              {
                text: 'View Bookings',
                onPress: () => navigation.navigate('AppointmentsScreen'),
              },
            ]);
          },
        },
      ],
    );
  }, [finalTotal, navigation]);

  const handleAddAddress = useCallback(() => {
    Alert.alert('Address', 'Deliver sample collection to: Pune, Maharashtra, India', [
      { text: 'OK' },
    ]);
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* TOP HEADER (< Cart) */}
      <View style={styles.header}>
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <MaterialCommunityIcons name="chevron-left" size={26} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Cart</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 90 },
        ]}
      >
        {activeItems.length === 0 ? (
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="cart-off" size={60} color="#94A3B8" />
            <Text style={styles.emptyTitle}>Your cart is empty</Text>
            <Text style={styles.emptySubtitle}>
              Explore our wide range of lab tests & checkup packages.
            </Text>
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.exploreBtn}
              onPress={() => navigation.goBack()}
            >
              <Text style={styles.exploreBtnText}>Explore Tests</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* SECTION 1: Test Added */}
            <Text style={styles.sectionHeaderTitle}>Test Added</Text>

            {activeItems.map(item => {
              const currentCount = patientCounts[item.id] || 1;
              return (
                <View key={item.id} style={styles.testCard}>
                  {/* Big visual illustration */}
                  <Image source={item.image} style={styles.testCardImage} resizeMode="cover" />

                  {/* Card Details */}
                  <View style={styles.testCardBody}>
                    <View style={styles.testTitleRow}>
                      <Text style={styles.testTitle} numberOfLines={2}>
                        {item.title}
                      </Text>
                      <View style={styles.testPriceWrap}>
                        <Text style={styles.testPriceBold}>₹{item.price}</Text>
                        <Text style={styles.testPriceStrikethrough}>₹{item.originalPrice}</Text>
                      </View>
                    </View>

                    <Text style={styles.reportTimeLabel}>
                      {item.reportTimeText}
                      <Text style={styles.reportTimeHighlighted}>{item.reportHrs}</Text>
                    </Text>

                    {/* Patient Dropdown Button (Light Faint Green background, green text and icon) */}
                    <TouchableOpacity
                      activeOpacity={0.88}
                      style={styles.patientSelectBtn}
                      onPress={() => handleOpenPatientModal(item.id)}
                    >
                      <Text style={styles.patientSelectBtnText}>
                        {currentCount} Patient{currentCount > 1 ? 's' : ''}
                      </Text>
                      <View style={styles.patientChevronCircle}>
                        <MaterialCommunityIcons name="chevron-down" size={15} color="#047857" />
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}

            {/* DASHED DIVIDER */}
            <View style={styles.dashedDivider} />

            {/* SECTION 2: Faster Report */}
            <View style={styles.fasterReportSection}>
              <Text style={styles.fasterReportTitle}>Faster Report</Text>
              <Text style={styles.fasterReportSubtitle}>
                All of the tests in your cart are eligible for faster reports
              </Text>

              {/* Delivery Options 2 columns */}
              <View style={styles.deliveryCardsRow}>
                {/* Faster Delivery Option */}
                <TouchableOpacity
                  activeOpacity={0.88}
                  style={[
                    styles.deliveryCard,
                    selectedDelivery === 'faster' && styles.deliveryCardActive,
                  ]}
                  onPress={() => setSelectedDelivery('faster')}
                >
                  <View style={styles.deliveryCardHeader}>
                    <Text style={styles.deliveryCardTitle}>Faster Delivery</Text>
                    <View
                      style={[
                        styles.radioCircleOuter,
                        selectedDelivery === 'faster' && styles.radioCircleOuterActive,
                      ]}
                    >
                      {selectedDelivery === 'faster' && <View style={styles.radioCircleInner} />}
                    </View>
                  </View>
                  <Text style={styles.fasterDeliveryHours}>7 hrs</Text>
                  <View style={styles.deliveryCardDivider} />
                  <Text style={styles.deliveryPriceText}>
                    <Text style={styles.deliveryPriceBold}>₹29 </Text>per patient
                  </Text>
                </TouchableOpacity>

                {/* Standard Delivery Option */}
                <TouchableOpacity
                  activeOpacity={0.88}
                  style={[
                    styles.deliveryCard,
                    selectedDelivery === 'standard' && styles.deliveryCardActive,
                  ]}
                  onPress={() => setSelectedDelivery('standard')}
                >
                  <View style={styles.deliveryCardHeader}>
                    <Text style={styles.deliveryCardTitle}>Standard Delivery</Text>
                    <View
                      style={[
                        styles.radioCircleOuter,
                        selectedDelivery === 'standard' && styles.radioCircleOuterActive,
                      ]}
                    >
                      {selectedDelivery === 'standard' && <View style={styles.radioCircleInner} />}
                    </View>
                  </View>
                  <Text style={styles.standardDeliveryHours}>10 hrs</Text>
                  <View style={styles.deliveryCardDivider} />
                  <Text style={styles.deliveryPriceText}>
                    <Text style={styles.deliveryPriceBold}>₹29 </Text>per patient
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Add Address link */}
              <TouchableOpacity
                activeOpacity={0.7}
                style={styles.addAddressRow}
                onPress={handleAddAddress}
              >
                <Text style={styles.addAddressText}>Add Address</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>

      {/* STICKY BOTTOM BAR */}
      {activeItems.length > 0 && (
        <View
          style={[
            styles.bottomStickyBar,
            { paddingBottom: Math.max(insets.bottom, 12) + 6 },
          ]}
        >
          <View style={styles.bottomPriceCol}>
            <Text style={styles.bottomPriceBold}>₹{finalTotal}</Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setIsBillSummaryVisible(true)}
            >
              <Text style={styles.seeBillSummaryText}>See bill summary</Text>
            </TouchableOpacity>
          </View>

          {/* Continue button in Green shade (#047857) */}
          <TouchableOpacity
            activeOpacity={0.88}
            style={styles.continueButton}
            onPress={handleContinue}
          >
            <Text style={styles.continueButtonText}>Continue</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* SELECT NUMBER OF PATIENTS BOTTOM SHEET MODAL (Image 1) */}
      <Modal
        visible={isPatientModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsPatientModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setIsPatientModalVisible(false)}
          />
          <View
            style={[
              styles.patientSheetContainer,
              { paddingBottom: Math.max(insets.bottom, 16) + 12 },
            ]}
          >
            <Text style={styles.patientSheetTitle}>Select your number of patients</Text>
            <View style={styles.patientSheetDivider} />

            {/* Options 1 to 5 */}
            {[1, 2, 3, 4, 5].map(num => {
              const currentCount = selectedItemForPatient
                ? patientCounts[selectedItemForPatient] || 1
                : 1;
              const isSelected = currentCount === num;
              return (
                <TouchableOpacity
                  key={num}
                  activeOpacity={0.7}
                  style={styles.patientOptionRow}
                  onPress={() => handleSelectPatientCount(num)}
                >
                  <Text style={styles.patientOptionNumber}>{num}</Text>
                  <View
                    style={[
                      styles.patientRadioCircle,
                      isSelected && styles.patientRadioCircleActive,
                    ]}
                  >
                    {isSelected && (
                      <MaterialCommunityIcons name="check" size={14} color="#FFFFFF" />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}

            <View style={styles.patientSheetDivider} />

            {/* Remove Action */}
            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.patientRemoveBtn}
              onPress={() => {
                if (selectedItemForPatient) {
                  handleRemoveItem(selectedItemForPatient);
                }
              }}
            >
              <MaterialCommunityIcons name="delete-outline" size={19} color="#EF4444" />
              <Text style={styles.patientRemoveBtnText}>Remove</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* BILL SUMMARY MODAL */}
      <Modal
        visible={isBillSummaryVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsBillSummaryVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setIsBillSummaryVisible(false)}
          />
          <View
            style={[
              styles.billSheetContainer,
              { paddingBottom: Math.max(insets.bottom, 16) + 12 },
            ]}
          >
            <Text style={styles.billSheetTitle}>Bill Summary</Text>
            <View style={styles.billDivider} />

            <View style={styles.billRow}>
              <Text style={styles.billRowLabel}>
                Item Total ({totalPatients} patient{totalPatients > 1 ? 's' : ''})
              </Text>
              <Text style={styles.billRowValue}>₹{itemsTotal}</Text>
            </View>

            <View style={styles.billRow}>
              <Text style={styles.billRowLabel}>
                {selectedDelivery === 'faster' ? 'Faster Delivery (7 hrs)' : 'Standard Delivery (10 hrs)'}
              </Text>
              <Text style={styles.billRowValue}>₹{deliveryFee}</Text>
            </View>

            <View style={styles.billDivider} />

            <View style={styles.billRowTotal}>
              <Text style={styles.billTotalLabel}>Grand Total</Text>
              <Text style={styles.billTotalValue}>₹{finalTotal}</Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.88}
              style={styles.billCloseBtn}
              onPress={() => setIsBillSummaryVisible(false)}
            >
              <Text style={styles.billCloseBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  backButton: {
    padding: 4,
    marginRight: 8,
    marginLeft: -4,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
  },

  /* EMPTY STATE */
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 32,
    lineHeight: 18,
  },
  exploreBtn: {
    marginTop: 20,
    backgroundColor: '#047857',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  exploreBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },

  /* SECTION 1: Test Added */
  sectionHeaderTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  testCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  testCardImage: {
    width: '100%',
    height: 165,
    backgroundColor: '#F8FAFC',
  },
  testCardBody: {
    padding: 12,
  },
  testTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  testTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 19,
  },
  testPriceWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  testPriceBold: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  testPriceStrikethrough: {
    fontSize: 11.5,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
    marginLeft: 5,
  },
  reportTimeLabel: {
    fontSize: 12,
    color: '#475569',
    marginTop: 4,
    marginBottom: 12,
  },
  reportTimeHighlighted: {
    color: '#EF4444',
    fontWeight: '600',
  },

  /* Patient Dropdown Button (Light faint green bg) */
  patientSelectBtn: {
    height: 38,
    borderRadius: 8,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  patientSelectBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#047857',
    letterSpacing: -0.2,
  },
  patientChevronCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* DASHED DIVIDER */
  dashedDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#CBD5E1',
    borderStyle: 'dashed',
    marginVertical: 18,
  },

  /* SECTION 2: Faster Report */
  fasterReportSection: {
    marginTop: 2,
  },
  fasterReportTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  fasterReportSubtitle: {
    fontSize: 12,
    color: '#4B5563',
    marginTop: 4,
    marginBottom: 14,
    lineHeight: 17,
  },
  deliveryCardsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  deliveryCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  deliveryCardActive: {
    borderColor: '#047857',
    borderWidth: 1.5,
    shadowOpacity: 0.08,
    elevation: 2,
  },
  deliveryCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  deliveryCardTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
    marginRight: 4,
    lineHeight: 16,
  },
  radioCircleOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#4B5563',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  radioCircleOuterActive: {
    borderColor: '#047857',
  },
  radioCircleInner: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: '#047857',
  },
  fasterDeliveryHours: {
    fontSize: 13,
    fontWeight: '600',
    color: '#047857',
    marginTop: 4,
  },
  standardDeliveryHours: {
    fontSize: 13,
    fontWeight: '500',
    color: '#111827',
    marginTop: 4,
  },
  deliveryCardDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 10,
    width: '75%',
  },
  deliveryPriceText: {
    fontSize: 12,
    color: '#4B5563',
  },
  deliveryPriceBold: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#111827',
  },
  addAddressRow: {
    alignSelf: 'flex-end',
    marginTop: 16,
    paddingVertical: 4,
  },
  addAddressText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#F74619',
  },

  /* STICKY BOTTOM BAR */
  bottomStickyBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 10,
  },
  bottomPriceCol: {
    justifyContent: 'center',
  },
  bottomPriceBold: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  seeBillSummaryText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F74619',
    marginTop: 2,
  },
  continueButton: {
    backgroundColor: '#047857',
    borderRadius: 8,
    paddingHorizontal: 32,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#047857',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  continueButtonText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* MODAL SHARED */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    flex: 1,
  },

  /* SELECT NUMBER OF PATIENTS MODAL (Image 1) */
  patientSheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 10,
  },
  patientSheetTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    paddingBottom: 14,
  },
  patientSheetDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 6,
  },
  patientOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  patientOptionNumber: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  patientRadioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  patientRadioCircleActive: {
    borderColor: '#047857',
    backgroundColor: '#047857',
  },
  patientRemoveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    marginTop: 4,
  },
  patientRemoveBtnText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#EF4444',
  },

  /* BILL SUMMARY MODAL */
  billSheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  billSheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 12,
  },
  billDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 10,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  billRowLabel: {
    fontSize: 13.5,
    color: '#475569',
  },
  billRowValue: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#0F172A',
  },
  billRowTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  billTotalLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  billTotalValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  billCloseBtn: {
    marginTop: 14,
    backgroundColor: '#047857',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  billCloseBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
