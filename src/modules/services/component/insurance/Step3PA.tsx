import InsuranceActions from "./InsuranceActions";
import { useInsuranceFooter } from "./useInsuranceFooter";
import { useTranslation } from 'react-i18next';
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { saveStep, completeInsurance, getQuotes } from "../../api/InsuranceCrmApi";
import { getAllPAPremiums } from "../../api/PolicyPlannerApi";
import { createFirebaseEnquiry } from "../../api/FirebaseService";
import { mapBasicDetails, mapPaDetails, normalizeQuotesForUi } from "./insurancePayloadMappers";
import { buildPersonalAccidentEnquiryData } from "../../api/enquiryPayloadBuilders";
import {
  CoverAmount,
  INCOME_RANGES,
  NATURE_OF_WORK,
  OCCUPATIONS,
  PA_COVER_AMOUNTS,
  PA_NATURE_OF_WORK_OPTIONS,
  SelectionOption,
} from "../../constant/InsuranceConstants";
import {
  fetchUserInfo,
  getAuthHeaders,
  isAuthenticated,
} from "../../../common/auth/api/AuthAPI";
import { useServicesTheme } from "../../utils/useServicesTheme";

type FormData = {
  gender: string;
  members: string[];
  memberCounts: Record<string, number>;
  ages: Record<string, string | number>;
  details: {
    firstName?: string;
    lastName?: string;
    mobileNumber?: string;
    pincode?: string;
    city?: string;
    zone?: string;
    coverAmount?: string;
    agreeToTerms?: boolean;
    occupation?: string;
    annualIncomeRange?: string;
    natureOfWork?: string;
    enquiryId?: number;
  };
};

type Props = {
  data: FormData;
  setData: (data: FormData) => void;
  onBack: () => void;
  onShowResults?: (results: {
    plans: any[];
    coverAmount: number;
    formData: FormData;
    enquiryId?: number;
  }) => void;
};

const getCategoryFromWork = (selectedWork?: string): number | null => {
  if (!selectedWork) return null;

  for (const [category, items] of Object.entries(NATURE_OF_WORK)) {
    if (items.some((item) => item.label === selectedWork)) {
      return Number(category);
    }
  }
  return null;
};

export default function Step3PA({ data, setData, onBack, onShowResults }: Props) {
  const { t: translateUi } = useTranslation('common');
  const servicesTheme = useServicesTheme();
  const footerStyle = useInsuranceFooter();
  const [dropdownVisibleFor, setDropdownVisibleFor] = useState<string | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const checkAuthAndLoadUser = async () => {
      try {
        if (!isAuthenticated()) {
          Alert.alert(
            translateUi('common:loginRequired'),
            translateUi('common:loginForQuotes'),
            [{ text: translateUi('common:ok'), onPress: () => onBack() }]
          );
          setChecking(false);
          return;
        }

        await getAuthHeaders();

        const userInfo = await fetchUserInfo();
        if (userInfo?.user) {
          const user = userInfo.user;
          setData({
            ...data,
            details: {
              ...data.details,
              firstName: data.details.firstName || user.first_name || "",
              lastName: data.details.lastName || user.last_name || "",
              mobileNumber: data.details.mobileNumber || user.phone || "",
            },
          });
        }
      } catch (error) {
        console.error("PA auth check error:", error);
      } finally {
        setChecking(false);
      }
    };

    checkAuthAndLoadUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedCategory = useMemo(
    () => getCategoryFromWork(data.details.natureOfWork),
    [data.details.natureOfWork]
  );

  const updateDetails = (field: string, value: any) => {
    setData({
      ...data,
      details: { ...data.details, [field]: value },
    });
  };

  const handleNatureOfWorkSelect = (nature: string) => {
    updateDetails("natureOfWork", nature);
    setDropdownVisibleFor(null);
  };

  const renderOptionItem = (
    item: SelectionOption,
    selectedValue: string | undefined,
    onSelect: (value: string) => void
  ) => (
    <TouchableOpacity
      style={[styles.modalItem, { borderBottomColor: servicesTheme.colors.divider }]}
      onPress={() => {
        onSelect(item.label);
        setDropdownVisibleFor(null);
      }}
      activeOpacity={0.85}
    >
      <View style={styles.modalTextContainer}>
        <Text style={[styles.modalItemText, { color: servicesTheme.colors.text }]}>{item.label}</Text>
        {typeof item.category === "number" && (
          <Text style={[styles.modalItemMeta, { color: servicesTheme.colors.muted }]}>{`Category ${item.category}`}</Text>
        )}
      </View>
      {selectedValue === item.label && (
        <MaterialIcons name="check-circle" size={20} color={servicesTheme.colors.accent} />
      )}
    </TouchableOpacity>
  );

  const isFormValid =
    !!data.details.occupation &&
    !!data.details.annualIncomeRange &&
    !!data.details.natureOfWork &&
    !!data.details.coverAmount &&
    !!data.details.agreeToTerms;

  const handleSubmit = async () => {
    if (!isFormValid) {
      Alert.alert(translateUi('common:validation'), translateUi('common:requiredFields'));
      return;
    }

    const category = getCategoryFromWork(data.details.natureOfWork);
    if (!category) {
      Alert.alert(translateUi('common:validation'), "Please select a valid nature of work");
      return;
    }

    if (!isAuthenticated()) {
      Alert.alert(translateUi('common:authRequired'), translateUi('common:loginToContinue'));
      return;
    }

    const enquiryId = data.details.enquiryId;
    if (!enquiryId) {
      Alert.alert(translateUi('common:error'), translateUi('common:sessionRestart'));
      return;
    }

    const selectedCover = PA_COVER_AMOUNTS.find(
      (item) => item.label === data.details.coverAmount
    );
    const coverAmountValue = selectedCover?.value || 1000000;

    setLoading(true);
    try {
      // Step 3 – basic details
      await saveStep(enquiryId, 3, "basic", mapBasicDetails(data));

      // Step 4 – PA specific details
      await saveStep(enquiryId, 4, "personal_accident", mapPaDetails(data, coverAmountValue, category));

      // Complete enquiry
      await completeInsurance(enquiryId);

      await new Promise((resolve) => setTimeout(resolve, 800));

      // Fetch quotes from PolicyPlanner as primary source.
      let plans = await getAllPAPremiums({
        coverAmount: coverAmountValue,
        category,
        age: Number(data.ages?.self) || 30,
      });

      // CRM fallback if PolicyPlanner gives no success rows.
      if (!plans.some((p: any) => p.success)) {
        const quotesResponse = await getQuotes(enquiryId);
        plans = normalizeQuotesForUi(quotesResponse);
      }

      __DEV__ && console.log(`[PA] ✅ getQuotes returned ${plans.length} plans for enquiry: ${enquiryId}`);

      if (plans.some((p: any) => p.success)) {
        const enquiryData = buildPersonalAccidentEnquiryData(data, coverAmountValue);
        __DEV__ && console.log("[Firebase][PersonalAccident] enquiry_data:", enquiryData);

        await createFirebaseEnquiry({
          service_id: 3,
          variant_id: 1,
          name: `${data.details.firstName || ""} ${data.details.lastName || ""}`.trim(),
          city: data.details.city,
          mobile: data.details.mobileNumber || "",
          email: "",
          enquiry_data: enquiryData,
        });

        onShowResults?.({
          plans,
          coverAmount: coverAmountValue,
          formData: data,
          enquiryId,
        });
      } else {
        Alert.alert(translateUi('common:error'), translateUi('common:noQuotes'));
      }
    } catch (error: any) {
      Alert.alert(translateUi('common:error'), error?.response?.data?.message || error?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <View style={[styles.safeArea, { backgroundColor: servicesTheme.colors.background }]}>
        <View style={styles.centerContainer}>
          <MaterialIcons name="lock-outline" size={50} color={servicesTheme.colors.accent} />
          <Text style={[styles.loadingText, { color: servicesTheme.colors.primary }]}>{translateUi('common:verifyingAuth')}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.safeArea, { backgroundColor: servicesTheme.colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardAvoidingView}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.header}>
            <Text style={[styles.headerTitle, { color: servicesTheme.colors.textStrong }]}>Additional Details</Text>
            <Text style={[styles.headerSubtitle, { color: servicesTheme.colors.muted }]}>
              Help us classify risk and fetch Personal Accident quotes.
            </Text>
          </View>

          <View style={styles.formContainer}>
            {/* Occupation */}
            <View style={styles.fieldWrapper}>
              <Text style={[styles.label, { color: servicesTheme.colors.text }]}>Occupation of Insured *</Text>
              <TouchableOpacity
                style={[styles.dropdownField, { backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.colors.border, shadowColor: servicesTheme.colors.shadow }]}
                onPress={() => setDropdownVisibleFor("occupation")}
                activeOpacity={0.85}
              >
                <View style={styles.dropdownLeft}>
                  <View style={[styles.iconCircle, { backgroundColor: servicesTheme.colors.surfaceAlt }]}>
                    <MaterialIcons name="work-outline" size={20} color={servicesTheme.colors.accent} />
                  </View>
                  <Text
                    style={[
                      styles.valueText,
                      { color: data.details.occupation ? servicesTheme.colors.text : servicesTheme.colors.subtle },
                    ]}
                    numberOfLines={1}
                  >
                    {data.details.occupation || "Select Occupation"}
                  </Text>
                </View>
                <MaterialIcons name="expand-more" size={22} color={servicesTheme.colors.muted} />
              </TouchableOpacity>
            </View>

            {/* Annual Income */}
            <View style={styles.fieldWrapper}>
              <Text style={[styles.label, { color: servicesTheme.colors.text }]}>Annual Income Range *</Text>
              <TouchableOpacity
                style={[styles.dropdownField, { backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.colors.border, shadowColor: servicesTheme.colors.shadow }]}
                onPress={() => setDropdownVisibleFor("income")}
                activeOpacity={0.85}
              >
                <View style={styles.dropdownLeft}>
                  <View style={[styles.iconCircle, { backgroundColor: servicesTheme.colors.surfaceAlt }]}>
                    <MaterialIcons name="currency-rupee" size={20} color={servicesTheme.colors.accent} />
                  </View>
                  <Text
                    style={[
                      styles.valueText,
                      { color: data.details.annualIncomeRange ? servicesTheme.colors.text : servicesTheme.colors.subtle },
                    ]}
                    numberOfLines={1}
                  >
                    {data.details.annualIncomeRange || "Select Income Range"}
                  </Text>
                </View>
                <MaterialIcons name="expand-more" size={22} color={servicesTheme.colors.muted} />
              </TouchableOpacity>
            </View>

            {/* Nature of Work */}
            <View style={styles.fieldWrapper}>
              <Text style={[styles.label, { color: servicesTheme.colors.text }]}>Nature of Work / Designation *</Text>
              <TouchableOpacity
                style={[styles.dropdownField, { backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.colors.border, shadowColor: servicesTheme.colors.shadow }]}
                onPress={() => setDropdownVisibleFor("natureOfWork")}
                activeOpacity={0.85}
              >
                <View style={styles.dropdownLeft}>
                  <View style={[styles.iconCircle, { backgroundColor: servicesTheme.colors.surfaceAlt }]}>
                    <MaterialIcons name="badge" size={20} color={servicesTheme.colors.accent} />
                  </View>
                  <Text
                    style={[
                      styles.valueText,
                      { color: data.details.natureOfWork ? servicesTheme.colors.text : servicesTheme.colors.subtle },
                    ]}
                    numberOfLines={1}
                  >
                    {data.details.natureOfWork || "Select Nature of Work / Designation"}
                  </Text>
                </View>
                <MaterialIcons name="expand-more" size={22} color={servicesTheme.colors.muted} />
              </TouchableOpacity>

              {!!selectedCategory && (
                <View style={[styles.categoryPill, { backgroundColor: servicesTheme.isDark ? "#2B1E40" : "#F8F7FF", borderColor: servicesTheme.colors.border }]}>
                  <MaterialIcons name="verified" size={16} color={servicesTheme.colors.accent} />
                  <Text style={[styles.categoryPillText, { color: servicesTheme.colors.primary }]}>
                    {`Mapped to Category ${selectedCategory}`}
                  </Text>
                </View>
              )}
            </View>

            {/* Cover Amount */}
            <View style={styles.fieldWrapper}>
              <Text style={[styles.label, { color: servicesTheme.colors.text }]}>Cover Amount *</Text>
              <TouchableOpacity
                style={[styles.dropdownField, { backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.colors.border, shadowColor: servicesTheme.colors.shadow }]}
                onPress={() => setDropdownVisibleFor("coverAmount")}
                activeOpacity={0.85}
              >
                <View style={styles.dropdownLeft}>
                  <View style={[styles.iconCircle, { backgroundColor: servicesTheme.colors.surfaceAlt }]}>
                    <MaterialIcons name="health-and-safety" size={20} color={servicesTheme.colors.accent} />
                  </View>
                  <Text
                    style={[
                      styles.valueText,
                      { color: data.details.coverAmount ? servicesTheme.colors.text : servicesTheme.colors.subtle },
                    ]}
                    numberOfLines={1}
                  >
                    {data.details.coverAmount || "Select Cover Amount"}
                  </Text>
                </View>
                <MaterialIcons name="expand-more" size={22} color={servicesTheme.colors.muted} />
              </TouchableOpacity>
            </View>

            {/* Terms */}
            <TouchableOpacity
              style={styles.termsRow}
              onPress={() =>
                updateDetails("agreeToTerms", !data.details.agreeToTerms)
              }
              activeOpacity={0.85}
            >
              <View
                style={[
                  styles.customCheckbox,
                  { borderColor: servicesTheme.colors.border },
                  data.details.agreeToTerms && styles.checkboxChecked,
                ]}
              >
                {data.details.agreeToTerms && (
                  <MaterialIcons name="check" size={14} color="#FFF" />
                )}
              </View>
              <Text style={[styles.termsLabel, { color: servicesTheme.colors.muted }]}>
                I agree to the <Text style={[styles.boldLink, { color: servicesTheme.colors.accent }]}>{translateUi('common:terms')}</Text>{" "}
                and <Text style={[styles.boldLink, { color: servicesTheme.colors.accent }]}>{translateUi('common:privacyPolicy')}</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Footer */}
      <View style={footerStyle}>
        <InsuranceActions
          title={loading ? "Searching..." : "Get Quotes"}
          onPress={handleSubmit}
          loading={loading}
          icon="search"
          onBack={onBack}
          disabled={!isFormValid}
        />
      </View>

      <Modal visible={dropdownVisibleFor !== null} transparent animationType="slide" onRequestClose={() => setDropdownVisibleFor(null)}>
        <TouchableOpacity
          style={styles.modalOverlay}
          onPress={() => setDropdownVisibleFor(null)}
          activeOpacity={1}
        >
          <View style={[styles.modalContent, { backgroundColor: servicesTheme.colors.surface }]}>
            <View style={[styles.modalBar, { backgroundColor: servicesTheme.colors.divider }]} />

            {dropdownVisibleFor === "occupation" && (
              <FlatList
                data={OCCUPATIONS}
                keyExtractor={(item) => item.value}
                renderItem={({ item }) =>
                  renderOptionItem(item, data.details.occupation, (value) =>
                    updateDetails("occupation", value)
                  )
                }
              />
            )}

            {dropdownVisibleFor === "income" && (
              <FlatList
                data={INCOME_RANGES}
                keyExtractor={(item) => item.value}
                renderItem={({ item }) =>
                  renderOptionItem(item, data.details.annualIncomeRange, (value) =>
                    updateDetails("annualIncomeRange", value)
                  )
                }
              />
            )}

            {dropdownVisibleFor === "natureOfWork" && (
              <FlatList
                data={PA_NATURE_OF_WORK_OPTIONS}
                keyExtractor={(item) => `${item.category}-${item.value}`}
                renderItem={({ item }) =>
                  renderOptionItem(item, data.details.natureOfWork, handleNatureOfWorkSelect)
                }
              />
            )}

            {dropdownVisibleFor === "coverAmount" && (
              <FlatList
                data={PA_COVER_AMOUNTS}
                keyExtractor={(item) => item.label}
                renderItem={({ item }: { item: CoverAmount }) => (
                  <TouchableOpacity
                    style={[styles.modalItem, { borderBottomColor: servicesTheme.colors.divider }]}
                    onPress={() => {
                      updateDetails("coverAmount", item.label);
                      setDropdownVisibleFor(null);
                    }}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.modalItemText, { color: servicesTheme.colors.text }]}>{item.label}</Text>
                    {data.details.coverAmount === item.label && (
                      <MaterialIcons name="check-circle" size={20} color={servicesTheme.colors.accent} />
                    )}
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  keyboardAvoidingView: { flex: 1 },
  scrollContent: { padding: 16 },

  header: { marginBottom: 18 },
  headerTitle: { fontSize: 17, fontWeight: "700", color: "#0F172A", marginBottom: 6 },
  headerSubtitle: { fontSize: 14, color: "#64748B", lineHeight: 20 },

  formContainer: { gap: 16 },
  fieldWrapper: { width: "100%" },

  label: { fontSize: 13, fontWeight: "700", color: "#334155", marginBottom: 8, marginLeft: 4 },

  dropdownField: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#EAEAF5",
    paddingHorizontal: 14,
    height: 56,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 0,
  },
  dropdownLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    marginRight: 8,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#F8F7FF",
    justifyContent: "center",
    alignItems: "center",
  },
  valueText: { fontSize: 15, fontWeight: "700", color: "#0F172A", flex: 1 },
  placeholderText: { color: "#94A3B8" },

  categoryPill: {
    marginTop: 8,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#F8F7FF",
    borderColor: "#EBE8FF",
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  categoryPillText: { color: "#6C4AB6", fontSize: 12, fontWeight: "700" },

  termsRow: { flexDirection: "row", alignItems: "center", marginTop: 6 },
  customCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#CBD5E1",
    marginRight: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxChecked: { backgroundColor: "#6026B5", borderColor: "#6026B5" },
  termsLabel: { fontSize: 13, color: "#475569", flex: 1, lineHeight: 18 },
  boldLink: { color: "#6026B5", fontWeight: "700" },

  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  modalContent: {
    backgroundColor: "#FFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "60%",
    padding: 18,
  },
  modalBar: {
    width: 44,
    height: 5,
    backgroundColor: "#E5E7EB",
    borderRadius: 999,
    alignSelf: "center",
    marginBottom: 14,
  },
  modalItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  modalTextContainer: { flex: 1, marginRight: 10 },
  modalItemText: { fontSize: 15, fontWeight: "700", color: "#0F172A" },
  modalItemMeta: { marginTop: 3, fontSize: 12, color: "#64748B" },

  centerContainer: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20 },
  loadingText: { marginTop: 15, color: "#6026B5", fontWeight: "700", fontSize: 14 },
});
