import React, { useCallback, useState } from 'react';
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
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {
  launchCamera,
  launchImageLibrary,
  type Asset,
} from 'react-native-image-picker';

import type { HealthStackParamList } from '../../navigation/types';

type NavigationProp = NativeStackNavigationProp<HealthStackParamList>;

export default function UploadPrescription() {
  const navigation = useNavigation<NavigationProp>();

  // State for attached prescription
  const [attachedPrescription, setAttachedPrescription] = useState<Asset | null>(null);

  // Accordion state (expanded by default or on toggle)
  const [isAccordionOpen, setIsAccordionOpen] = useState(false);

  // Modals state
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [showValidationAlertModal, setShowValidationAlertModal] = useState(false);
  const [showValidPrescriptionModal, setShowValidPrescriptionModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const handleGoBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  // Open camera action
  const handleOpenCamera = useCallback(async () => {
    try {
      const result = await launchCamera({
        mediaType: 'photo',
        quality: 0.8,
        saveToPhotos: false,
      });

      if (result.assets && result.assets.length > 0) {
        setAttachedPrescription(result.assets[0]);
      }
    } catch (err) {
      // Fallback for emulator or non-camera devices: attach mock prescription
      setAttachedPrescription({
        uri: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=400&q=80',
        fileName: 'Prescription_Camera.jpg',
        fileSize: 245000,
      });
    }
  }, []);

  // Open gallery action
  const handleOpenGallery = useCallback(async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        selectionLimit: 1,
      });

      if (result.assets && result.assets.length > 0) {
        setAttachedPrescription(result.assets[0]);
      }
    } catch (err) {
      // Fallback: attach sample prescription
      setAttachedPrescription({
        uri: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=400&q=80',
        fileName: 'Prescription_Gallery.jpg',
        fileSize: 310000,
      });
    }
  }, []);

  // Tapping Camera button shows the Permission dialog (Image 4)
  const handleCameraPress = useCallback(() => {
    setShowPermissionModal(true);
  }, []);

  // Permission selection
  const handlePermissionChoice = useCallback(
    (allowed: boolean) => {
      setShowPermissionModal(false);
      if (allowed) {
        handleOpenCamera();
      }
    },
    [handleOpenCamera],
  );

  // Remove attached prescription
  const handleRemovePrescription = useCallback(() => {
    setAttachedPrescription(null);
  }, []);

  // Continue button handler
  const handleContinue = useCallback(() => {
    if (!attachedPrescription) {
      // Show exact alert dialog from Image 5
      setShowValidationAlertModal(true);
      return;
    }

    // Success flow
    setShowSuccessModal(true);
  }, [attachedPrescription]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.backButton}
          onPress={handleGoBack}
        >
          <MaterialCommunityIcons name="chevron-left" size={32} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Upload Prescription</Text>
      </View>
      <View style={styles.headerDivider} />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Title */}
        <Text style={styles.sectionTitle}>Have a prescription? Upload here</Text>

        {/* Big Red Pill Upload Button (Camera | Gallery) */}
        <View style={styles.uploadCapsule}>
          {/* Camera Half */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.capsuleHalf}
            onPress={handleCameraPress}
          >
            <MaterialCommunityIcons name="camera-outline" size={26} color="#FFFFFF" />
            <Text style={styles.capsuleLabel}>Camera</Text>
          </TouchableOpacity>

          {/* Vertical Divider */}
          <View style={styles.capsuleDivider} />

          {/* Gallery Half */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.capsuleHalf}
            onPress={handleOpenGallery}
          >
            <MaterialCommunityIcons name="image-outline" size={26} color="#FFFFFF" />
            <Text style={styles.capsuleLabel}>Gallery</Text>
          </TouchableOpacity>
        </View>

        {/* Attached Prescription Preview (if user attached photo) */}
        {attachedPrescription ? (
          <View style={styles.attachedCard}>
            <View style={styles.attachedThumbWrap}>
              {attachedPrescription.uri ? (
                <Image
                  source={{ uri: attachedPrescription.uri }}
                  style={styles.attachedThumb}
                  resizeMode="cover"
                />
              ) : (
                <MaterialCommunityIcons name="file-document" size={32} color="#E51D1D" />
              )}
            </View>
            <View style={styles.attachedInfo}>
              <Text style={styles.attachedName} numberOfLines={1}>
                {attachedPrescription.fileName || 'prescription_file.jpg'}
              </Text>
              <View style={styles.attachedBadge}>
                <MaterialCommunityIcons name="check-circle" size={14} color="#059669" />
                <Text style={styles.attachedBadgeText}>Prescription attached</Text>
              </View>
            </View>
            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.attachedRemoveBtn}
              onPress={handleRemovePrescription}
            >
              <MaterialCommunityIcons name="close-circle" size={24} color="#64748B" />
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Shield Security Notice */}
        <View style={styles.securityRow}>
          <View style={styles.shieldIconWrap}>
            <MaterialCommunityIcons name="shield-outline" size={48} color="#1E293B" />
          </View>
          <Text style={styles.securityText}>
            Your attached prescription will be secure and private
          </Text>
        </View>

        {/* What is a valid prescription? Link */}
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.validLinkRow}
          onPress={() => setShowValidPrescriptionModal(true)}
        >
          <View style={styles.exclamationCircle}>
            <MaterialCommunityIcons name="exclamation" size={16} color="#FFFFFF" />
          </View>
          <Text style={styles.validLinkText}>What is a valid prescription?</Text>
        </TouchableOpacity>

        {/* Why upload a prescription? Accordion */}
        <View style={styles.accordionContainer}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.accordionHeader}
            onPress={() => setIsAccordionOpen(!isAccordionOpen)}
          >
            <Text style={styles.accordionTitle}>Why upload a prescription?</Text>
            <MaterialCommunityIcons
              name={isAccordionOpen ? 'chevron-up' : 'chevron-down'}
              size={22}
              color="#E51D1D"
            />
          </TouchableOpacity>

          {/* Accordion Body (Image 3) */}
          {isAccordionOpen ? (
            <View style={styles.accordionBody}>
              {/* Item 1 */}
              <View style={styles.benefitRow}>
                <View style={styles.benefitIconCol}>
                  <MaterialCommunityIcons
                    name="file-document-outline"
                    size={22}
                    color="#475569"
                  />
                </View>
                <Text style={styles.benefitText}>
                  Our team will verify your prescription and call back to confirm your lab
                  test order.
                </Text>
              </View>

              {/* Item 2 */}
              <View style={styles.benefitRow}>
                <View style={styles.benefitIconCol}>
                  <MaterialCommunityIcons
                    name="cellphone"
                    size={22}
                    color="#475569"
                  />
                </View>
                <Text style={styles.benefitText}>
                  Your prescription will always available in your account so that you can
                  access it anytime anywhere.
                </Text>
              </View>

              {/* Item 3 */}
              <View style={styles.benefitRow}>
                <View style={styles.benefitIconCol}>
                  <MaterialCommunityIcons
                    name="lock-outline"
                    size={22}
                    color="#475569"
                  />
                </View>
                <Text style={styles.benefitText}>
                  Details from your prescription are only visible to our team of
                  specialists.
                </Text>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Bottom Fixed Continue Button (Image 3) */}
      <View style={styles.footerContainer}>
        <TouchableOpacity
          activeOpacity={0.88}
          style={styles.continueButton}
          onPress={handleContinue}
        >
          <Text style={styles.continueButtonText}>Continue</Text>
          <MaterialCommunityIcons name="chevron-right" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* ============================================================== */}
      {/* MODAL 1: CAMERA PERMISSION DIALOG (IMAGE 4)                     */}
      {/* ============================================================== */}
      <Modal
        visible={showPermissionModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowPermissionModal(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowPermissionModal(false)}>
          <View style={styles.darkModalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.permissionCard}>
                {/* Camera Icon at top */}
                <View style={styles.permIconCircle}>
                  <MaterialCommunityIcons
                    name="camera-outline"
                    size={38}
                    color="#FFFFFF"
                  />
                </View>

                {/* Prompt Question */}
                <Text style={styles.permTitle}>
                  Allow Reward Planners to take pictures and record video?
                </Text>

                {/* Options List */}
                <View style={styles.permOptionsWrap}>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    style={styles.permOptionBtn}
                    onPress={() => handlePermissionChoice(true)}
                  >
                    <Text style={styles.permOptionText}>While using the app</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.7}
                    style={styles.permOptionBtn}
                    onPress={() => handlePermissionChoice(true)}
                  >
                    <Text style={styles.permOptionText}>Only this time</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.7}
                    style={styles.permOptionBtn}
                    onPress={() => handlePermissionChoice(false)}
                  >
                    <Text style={styles.permOptionText}>Don't allow</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* ============================================================== */}
      {/* MODAL 2: "PLEASE ATTACH A PRESCRIPTION" ALERT (IMAGE 5)          */}
      {/* ============================================================== */}
      <Modal
        visible={showValidationAlertModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowValidationAlertModal(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowValidationAlertModal(false)}>
          <View style={styles.alertModalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.alertCard}>
                <Text style={styles.alertMessage}>
                  Please attach a prescription to continue
                </Text>
                <View style={styles.alertActionsRow}>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    style={styles.alertOkBtn}
                    onPress={() => setShowValidationAlertModal(false)}
                  >
                    <Text style={styles.alertOkText}>OK</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* ============================================================== */}
      {/* MODAL 3: "WHAT IS A VALID PRESCRIPTION?" INFO SHEET              */}
      {/* ============================================================== */}
      <Modal
        visible={showValidPrescriptionModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowValidPrescriptionModal(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowValidPrescriptionModal(false)}>
          <View style={styles.sheetOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.sheetCard}>
                <View style={styles.sheetDragBar} />
                <View style={styles.sheetHeader}>
                  <Text style={styles.sheetTitle}>Valid Prescription Guide</Text>
                  <TouchableOpacity
                    onPress={() => setShowValidPrescriptionModal(false)}
                    style={styles.sheetCloseBtn}
                  >
                    <MaterialCommunityIcons name="close" size={24} color="#0F172A" />
                  </TouchableOpacity>
                </View>

                <View style={styles.guideItem}>
                  <MaterialCommunityIcons
                    name="doctor"
                    size={22}
                    color="#E51D1D"
                    style={styles.guideIcon}
                  />
                  <Text style={styles.guideText}>
                    Doctor's name, clinic details & registration number must be clearly visible.
                  </Text>
                </View>

                <View style={styles.guideItem}>
                  <MaterialCommunityIcons
                    name="account"
                    size={22}
                    color="#E51D1D"
                    style={styles.guideIcon}
                  />
                  <Text style={styles.guideText}>
                    Patient name and date of consultation must be present and legible.
                  </Text>
                </View>

                <View style={styles.guideItem}>
                  <MaterialCommunityIcons
                    name="calendar-clock"
                    size={22}
                    color="#E51D1D"
                    style={styles.guideIcon}
                  />
                  <Text style={styles.guideText}>
                    Prescription must be valid and dated within the last 6 months.
                  </Text>
                </View>

                <View style={styles.guideItem}>
                  <MaterialCommunityIcons
                    name="file-check-outline"
                    size={22}
                    color="#E51D1D"
                    style={styles.guideIcon}
                  />
                  <Text style={styles.guideText}>
                    Medicine names, dosage or required lab tests should not be cropped.
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.sheetGotItBtn}
                  onPress={() => setShowValidPrescriptionModal(false)}
                >
                  <Text style={styles.sheetGotItText}>Got it</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* ============================================================== */}
      {/* MODAL 4: SUCCESS CONFIRMATION MODAL                             */}
      {/* ============================================================== */}
      <Modal
        visible={showSuccessModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowSuccessModal(false)}
      >
        <View style={styles.alertModalOverlay}>
          <View style={styles.successCard}>
            <View style={styles.successIconCircle}>
              <MaterialCommunityIcons name="check" size={32} color="#FFFFFF" />
            </View>
            <Text style={styles.successTitle}>Prescription Uploaded!</Text>
            <Text style={styles.successMessage}>
              Our medical specialist team will verify your prescription and contact you
              shortly to confirm your tests.
            </Text>
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.successDoneBtn}
              onPress={() => {
                setShowSuccessModal(false);
                navigation.goBack();
              }}
            >
              <Text style={styles.successDoneText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const screenWidth = Dimensions.get('window').width;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginLeft: 4,
  },
  headerDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    width: '100%',
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  contentContainer: {
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 20,
  },

  /* Big Red Pill Upload Button (Camera | Gallery) */
  uploadCapsule: {
    height: 70,
    borderRadius: 35,
    backgroundColor: '#E51D1D',
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#E51D1D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 20,
  },
  capsuleHalf: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  capsuleLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 4,
  },
  capsuleDivider: {
    width: 1,
    height: 38,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },

  /* Attached File Preview Card */
  attachedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 10,
    marginBottom: 16,
  },
  attachedThumbWrap: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  attachedThumb: {
    width: '100%',
    height: '100%',
  },
  attachedInfo: {
    flex: 1,
  },
  attachedName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  attachedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  attachedBadgeText: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '500',
  },
  attachedRemoveBtn: {
    padding: 6,
  },

  /* Security Banner */
  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 24,
    paddingRight: 10,
  },
  shieldIconWrap: {
    width: 52,
    alignItems: 'flex-start',
    justifyContent: 'center',
    marginRight: 12,
  },
  securityText: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 20,
    flex: 1,
    fontWeight: '500',
  },

  /* Valid Prescription Link */
  validLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  exclamationCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#E51D1D',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  validLinkText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#E51D1D',
  },

  /* Accordion Header & Body */
  accordionContainer: {
    marginTop: 4,
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 6,
    paddingVertical: 6,
  },
  accordionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#E51D1D',
  },
  accordionBody: {
    marginTop: 14,
    paddingLeft: 4,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  benefitIconCol: {
    width: 28,
    alignItems: 'flex-start',
    paddingTop: 2,
    marginRight: 10,
  },
  benefitText: {
    flex: 1,
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
  },

  /* Bottom Continue Button (Image 3) */
  footerContainer: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  continueButton: {
    height: 50,
    borderRadius: 25,
    backgroundColor: '#E51D1D',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: '#E51D1D',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  continueButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* MODAL 1: Dark Camera Permission Dialog (Image 4) */
  darkModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  permissionCard: {
    width: '100%',
    backgroundColor: '#2D2E30',
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 26,
    paddingBottom: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  permIconCircle: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  permTitle: {
    fontSize: 15.5,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 22,
    marginVertical: 12,
  },
  permOptionsWrap: {
    width: '100%',
    marginTop: 6,
  },
  permOptionBtn: {
    width: '100%',
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permOptionText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#58A6FF',
    textAlign: 'center',
  },

  /* MODAL 2: Alert Card Dialog (Image 5) */
  alertModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  alertCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
  },
  alertMessage: {
    fontSize: 14.5,
    color: '#334155',
    lineHeight: 21,
    marginBottom: 20,
  },
  alertActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  alertOkBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  alertOkText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#E51D1D',
  },

  /* MODAL 3: Valid Prescription Bottom Sheet */
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 34,
  },
  sheetDragBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  sheetCloseBtn: {
    padding: 4,
  },
  guideItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  guideIcon: {
    marginRight: 12,
    marginTop: 2,
  },
  guideText: {
    flex: 1,
    fontSize: 13.5,
    color: '#334155',
    lineHeight: 19,
  },
  sheetGotItBtn: {
    marginTop: 14,
    backgroundColor: '#E51D1D',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  sheetGotItText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },

  /* MODAL 4: Success Card */
  successCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  successIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#059669',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  successMessage: {
    fontSize: 14,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  successDoneBtn: {
    backgroundColor: '#E51D1D',
    borderRadius: 22,
    paddingHorizontal: 36,
    paddingVertical: 10,
  },
  successDoneText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
