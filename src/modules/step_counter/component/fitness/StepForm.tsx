import { goBackInFitness } from "../../utils/fitnessNavigation";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Modal from "react-native-modal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { type RouteProp, useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";

import type { FitnessStackParamList } from "../../navigation/RewardHomeStack";
import {
  updateBasicProfile,
  updateBodyProfile,
  type GoalType,
} from "../../api/ProfileAPI";
import { useInvalidateFitnessQueries } from "../../api/useFitnessQueries";
import { useProfilePlanCache, useProfilePlanQuery } from "../../api/useProfilePlan";
import { getSelectedGender, rememberSelectedGender } from "../../utils/userGender";
import {
  DEFAULT_HEIGHT_CM,
  DEFAULT_WEIGHT_KG,
  HEIGHT_OPTIONS,
  WEIGHT_OPTIONS,
  nearestOption,
  optionLabel,
} from "../../utils/measurements";
import { useTranslation } from "react-i18next";
import i18n from "../../../../i18n";
import { translateSourceText } from "../../../../i18n/sourceText";
import { GradientPrimaryButton, PlatformSelectionCard, StepOnboardingScreen } from "../StepCode/onboarding/components";
import { OB_DARK, OB_LIGHT, type ObPalette } from "../StepCode/onboarding/theme";
import { useStepStyles } from "../../utils/useStepTheme";

type StepFormNavProp = NativeStackNavigationProp<FitnessStackParamList, "StepForm">;

type FieldKey = "age" | "height" | "weight";
type Gender = "male" | "female" | "other";

const TOTAL_STEPS = 3;
// The server accepts ages 13–120.
const ageList = Array.from({ length: 78 }, (_, i) => `${i + 13} Years`);
const DEFAULT_AGE = "24 Years";
const heightList = HEIGHT_OPTIONS.map((o) => o.label);
const weightList = WEIGHT_OPTIONS.map((o) => o.label);

const goals = [
  { id: 1, label: "Weight Loss", goalType: "weight_loss" as GoalType, icon: "trending-down" },
  { id: 2, label: "Weight Gain", goalType: "weight_gain" as GoalType, icon: "trending-up" },
  { id: 3, label: "Stay Healthy", goalType: "stay_healthy" as GoalType, icon: "heart-pulse" },
];

const GENDERS: { key: Gender; label: string; icon: string }[] = [
  { key: "male", label: "stepCounter:stepForm.male", icon: "gender-male" },
  { key: "female", label: "stepCounter:stepForm.female", icon: "gender-female" },
  { key: "other", label: "stepCounter:stepForm.others", icon: "dots-horizontal" },
];

const genderOf = (value: unknown): Gender | null => {
  const g = String(value ?? "").trim().toLowerCase();
  if (g === "male" || g === "m") return "male";
  if (g === "female" || g === "f") return "female";
  if (g === "other" || g === "others" || g === "o") return "other";
  return null;
};

const parseLeadingNumber = (value: string) => {
  const parsed = Number.parseFloat(value.replace(/[^\d.]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
};

// Labels are feet + inches (5' 8"); the cm value comes from the same option.
const heightLabelToCm = (label: string) =>
  HEIGHT_OPTIONS.find((o) => o.label === label)?.value ?? DEFAULT_HEIGHT_CM;

// ─── Pieces ───────────────────────────────────────────────────────────────────

const Field = ({ label, icon, value, onPress }: {
  label: string; icon: string; value: string; onPress: () => void;
}) => {
  const { palette, styles } = useStepStyles(OB_LIGHT, OB_DARK, createStyles);
  return (
    <TouchableOpacity style={styles.field} onPress={onPress} activeOpacity={0.8}
      accessibilityRole="button" accessibilityLabel={label} accessibilityValue={{ text: value }}>
      <MaterialCommunityIcons name={icon} size={22} color={palette.selected} />
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <MaterialCommunityIcons name="chevron-down" size={20} color={palette.muted} />
    </TouchableOpacity>
  );
};

const StepForm = () => {
  const { palette: OB, styles } = useStepStyles(OB_LIGHT, OB_DARK, createStyles);
  const { t: tx } = useTranslation();
  const navigation = useNavigation<StepFormNavProp>();
  const route = useRoute<RouteProp<FitnessStackParamList, "StepForm">>();
  const invalidateFitnessQueries = useInvalidateFitnessQueries();
  const { invalidate: invalidateProfilePlan } = useProfilePlanCache();
  const { data: savedPlan } = useProfilePlanQuery();
  const insets = useSafeAreaInsets();

  // Users whose basic details are already saved resume on measurements.
  const [step, setStep] = useState(route.params?.startAt === "body" ? 3 : 1);
  const [gender, setGender] = useState<Gender | null>(() => genderOf(getSelectedGender()));
  const [age, setAge] = useState(DEFAULT_AGE);
  const [selectedGoal, setSelectedGoal] = useState<number | null>(null);
  const [heightValue, setHeightValue] = useState(() => optionLabel(HEIGHT_OPTIONS, DEFAULT_HEIGHT_CM));
  const [weight, setWeight] = useState(() => optionLabel(WEIGHT_OPTIONS, DEFAULT_WEIGHT_KG));
  const [modalVisible, setModalVisible] = useState(false);
  const [currentField, setCurrentField] = useState<FieldKey | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Show the user's latest saved details instead of blank defaults — once,
  // so a refetch never overwrites what they are changing now.
  const prefilled = useRef(false);
  useEffect(() => {
    if (prefilled.current || !savedPlan) return;
    prefilled.current = true;
    const savedGender = genderOf(getSelectedGender()) ?? genderOf(savedPlan.gender);
    if (savedGender) setGender(savedGender);
    const savedAge = Number(savedPlan.age);
    if (savedAge >= 13 && savedAge <= 90) setAge(`${savedAge} Years`);
    const savedGoal = goals.find((g) => g.goalType === savedPlan.goal_type || g.label === savedPlan.goal);
    if (savedGoal) setSelectedGoal(savedGoal.id);
    const h = nearestOption(HEIGHT_OPTIONS, savedPlan.height_cm);
    if (h) setHeightValue(h.label);
    const w = nearestOption(WEIGHT_OPTIONS, savedPlan.weight_kg);
    if (w) setWeight(w.label);
  }, [savedPlan]);

  const dropdownItems = useMemo(() => {
    if (currentField === "age") return ageList;
    if (currentField === "height") return heightList;
    if (currentField === "weight") return weightList;
    return [];
  }, [currentField]);
  const currentValue = currentField === "age" ? age : currentField === "height" ? heightValue : weight;

  const handleBack = useCallback(() => {
    if (step > 1) {
      setStep((prev) => prev - 1);
      return true;
    }
    goBackInFitness(navigation, "StepWelcome");
    return true;
  }, [navigation, step]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener("hardwareBackPress", handleBack);
      return () => subscription.remove();
    }, [handleBack])
  );

  const openDropdown = useCallback((field: FieldKey) => {
    setCurrentField(field);
    setModalVisible(true);
  }, []);

  const handleSelect = useCallback((value: string) => {
    if (currentField === "age") setAge(value);
    if (currentField === "height") setHeightValue(value);
    if (currentField === "weight") setWeight(value);
    setModalVisible(false);
  }, [currentField]);

  const selectedGoalType = useMemo(
    () => goals.find((goal) => goal.id === selectedGoal)?.goalType,
    [selectedGoal]
  );

  const handleNext = useCallback(async () => {
    if (step === 1) {
      if (!gender) return;
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!gender) {
        setStep(1);
        return;
      }
      if (!selectedGoalType) {
        Alert.alert(i18n.t("stepCounter:stepForm.selectGoal"), i18n.t("stepCounter:stepForm.pleaseSelectYourGoalFirst"));
        return;
      }
      try {
        setSubmitting(true);
        const res = await updateBasicProfile({
          gender,
          age: Math.round(parseLeadingNumber(age)),
          goal_type: selectedGoalType,
        });

        if (!res.success) {
          Alert.alert(i18n.t("stepCounter:stepForm.profileUpdateFailed"), res.message);
          return;
        }

        rememberSelectedGender(gender);
        invalidateFitnessQueries();
        invalidateProfilePlan();
        setStep(3);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    try {
      setSubmitting(true);
      const res = await updateBodyProfile({
        height_cm: heightLabelToCm(heightValue),
        weight_kg: Math.round(parseLeadingNumber(weight)),
      });

      if (!res.success) {
        Alert.alert(i18n.t("stepCounter:stepForm.bodyProfileUpdateFailed"), res.message);
        return;
      }

      invalidateFitnessQueries();
      invalidateProfilePlan();
      navigation.navigate("BMICart");
    } finally {
      setSubmitting(false);
    }
  }, [
    age,
    gender,
    heightValue,
    invalidateFitnessQueries,
    invalidateProfilePlan,
    navigation,
    selectedGoalType,
    step,
    weight,
  ]);

  const copy = step === 1
    ? { title: tx("stepCounter:stepForm.aboutYou"), sub: tx("stepCounter:stepForm.selectGenderSub") }
    : step === 2
      ? { title: tx("stepCounter:stepForm.whatSYourGoal"), sub: tx("stepCounter:stepForm.chooseWhatYouWantRp") }
      : { title: tx("stepCounter:bMIScreen.addMeasurements"), sub: tx("stepCounter:stepForm.addYourBodyMetricsTo") };

  const canContinue = step === 1 ? !!gender : step === 2 ? !!selectedGoal : true;

  return (
    <>
      <StepOnboardingScreen
        key={step}
        progress={{ index: step - 1, total: TOTAL_STEPS }}
        onBack={handleBack}
        backLabel={tx("common:back")}
        title={copy.title}
        subtitle={copy.sub}
        footer={
          <GradientPrimaryButton
            label={step === 3 ? tx("stepCounter:stepForm.submit") : tx("stepCounter:stepForm.continue")}
            disabled={!canContinue || submitting}
            loading={submitting}
            onPress={handleNext}
          />
        }
      >
        {step === 1 && (
          <>
            <View accessibilityRole="radiogroup">
              {GENDERS.map(option => (
                <PlatformSelectionCard
                  key={option.key}
                  label={tx(option.label)}
                  icon={<MaterialCommunityIcons name={option.icon} size={24} color={OB.text} />}
                  selected={gender === option.key}
                  onPress={() => setGender(option.key)}
                />
              ))}
            </View>
            <View style={styles.fields}>
              <Field label={tx("stepCounter:stepForm.age")} icon="cake-variant-outline"
                value={translateSourceText("stepCounter", age)} onPress={() => openDropdown("age")} />
            </View>
          </>
        )}
        {step === 2 && (
          <View accessibilityRole="radiogroup">
            {goals.map(goal => (
              <PlatformSelectionCard
                key={goal.id}
                label={translateSourceText("stepCounter", goal.label)}
                icon={<MaterialCommunityIcons name={goal.icon} size={24} color={OB.text} />}
                selected={selectedGoal === goal.id}
                onPress={() => setSelectedGoal(goal.id)}
              />
            ))}
          </View>
        )}
        {step === 3 && (
          <View style={styles.fields}>
            <Field label={tx("stepCounter:bMIScreen.height")} icon="human-male-height"
              value={heightValue} onPress={() => openDropdown("height")} />
            <View style={styles.divider} />
            <Field label={tx("stepCounter:bMIScreen.weight")} icon="weight-kilogram"
              value={weight} onPress={() => openDropdown("weight")} />
          </View>
        )}
      </StepOnboardingScreen>
      <Modal
        isVisible={modalVisible}
        onBackdropPress={() => setModalVisible(false)}
        onBackButtonPress={() => setModalVisible(false)}
        useNativeDriver
        hideModalContentWhileAnimating
        style={styles.modalWrap}
      >
        <View style={[styles.modalBox, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
          <View style={styles.modalHandle} />
          {dropdownItems.length === 0 ? (
            <ActivityIndicator color={OB.selected} />
          ) : (
            <FlatList
              data={dropdownItems}
              keyExtractor={(item) => item}
              initialNumToRender={18}
              maxToRenderPerBatch={18}
              windowSize={7}
              initialScrollIndex={Math.max(0, dropdownItems.indexOf(currentValue) - 2)}
              getItemLayout={(_, index) => ({ length: MODAL_ROW, offset: MODAL_ROW * index, index })}
              renderItem={({ item }) => {
                const active = item === currentValue;
                return (
                  <TouchableOpacity style={[styles.modalItem, active && styles.selected]} accessibilityRole="radio" accessibilityState={{ checked: active }} activeOpacity={0.8} onPress={() => handleSelect(item)}>
                    <Text style={[styles.modalText, active && styles.modalTextActive]}>
                      {currentField === "age" ? translateSourceText("stepCounter", item) : item}
                    </Text>
                    {active && <MaterialCommunityIcons name="check" size={18} color={OB.selected} />}
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </View>
      </Modal>
    </>
  );
};

export default React.memo(StepForm);

const MODAL_ROW = 52;

const createStyles = (OB: ObPalette) => StyleSheet.create({
  fields: { borderWidth: 1, borderColor: OB.border, backgroundColor: OB.card, borderRadius: 16, paddingHorizontal: 16 },
  field: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 68, paddingVertical: 12 },
  fieldLabel: { flex: 1, fontSize: 15, fontWeight: "600", color: OB.muted },
  fieldValue: { flexShrink: 1, fontSize: 16, fontWeight: "700", color: OB.text },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: OB.border },
  selected: { backgroundColor: OB.selectedBg, borderRadius: 12 },

  // Picker
  modalWrap: { justifyContent: "flex-end", margin: 0 },
  modalBox: {
    backgroundColor: OB.card,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    borderWidth: 1, borderColor: OB.border,
    maxHeight: "60%",
    padding: 14, paddingBottom: 28,
  },
  modalHandle: {
    width: 44, height: 4, borderRadius: 2,
    backgroundColor: OB.border, alignSelf: "center", marginBottom: 10,
  },
  modalItem: {
    height: MODAL_ROW,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 14,
    borderBottomWidth: 1, borderBottomColor: OB.border,
  },
  modalText: { fontSize: 15, fontWeight: "600", color: OB.text },
  modalTextActive: { color: OB.selected, fontWeight: "800" },
});
