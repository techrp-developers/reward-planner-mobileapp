import { useInsuranceFooter } from "./useInsuranceFooter";
import { useTranslation } from 'react-i18next';
import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
} from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";

import InsuranceActions from "./InsuranceActions";
import { useServicesTheme } from "../../utils/useServicesTheme";

// Assuming these are your image imports
import Husband from "../../assete/insurance/Gender (1).png"; 
import Wife from "../../assete/insurance/Gender (2).png"; 
import Son from "../../assete/insurance/Gender (3).png";
import Daughter from "../../assete/insurance/Gender (4).png";

type FormData = {
  gender: string;
  members: string[];
  memberCounts: Record<string, number>;
  ages: Record<string, string | number>;
  details: Record<string, any>;
};

type Props = {
  data: FormData;
  setData: (data: FormData) => void;
  onNext: () => void;
};

const membersList = [
  { key: "self", label: "Self", hasGenderIcon: true },
  { key: "spouse", label: "Spouse", hasGenderIcon: true },
  { key: "son", label: "Son", icon: Son, hasCount: true },
  { key: "daughter", label: "Daughter", icon: Daughter, hasCount: true },
];

export default function Step1({ data, setData, onNext }: Props) {
  const footerStyle = useInsuranceFooter();
  const { t: translateUi } = useTranslation('common');
  const servicesTheme = useServicesTheme();
  // Get appropriate icon based on member type and selected gender
  const getIconForMember = (memberKey: string): any => {
    if (memberKey === 'self') {
      return data.gender === 'Male' ? Husband : Wife;
    }
    if (memberKey === 'spouse') {
      return data.gender === 'Male' ? Wife : Husband;
    }
    if (memberKey === 'son') return Son;
    if (memberKey === 'daughter') return Daughter;
    return Husband;
  };

  const toggleMember = (member: string) => {
    const exists = data.members.includes(member);
    const updated = exists
      ? data.members.filter((m: string) => m !== member)
      : [...data.members, member];

    // Initialize count to 1 if adding a child for the first time
    const newCounts = { ...data.memberCounts };
    if (!exists && (member === 'son' || member === 'daughter')) {
        newCounts[member] = 1;
    }

    setData({ ...data, members: updated, memberCounts: newCounts });
  };

  const updateMemberCount = (member: string, increment: boolean) => {
    const currentCount = data.memberCounts?.[member] || 1;
    const newCount = increment ? currentCount + 1 : Math.max(1, currentCount - 1);

    setData({
      ...data,
      memberCounts: { ...data.memberCounts, [member]: newCount },
    });
  };

  const memberTotal = data.members.reduce((total: number, key: string) =>
    total + (key === 'son' || key === 'daughter' ? data.memberCounts?.[key] || 1 : 1), 0);
  const isNextDisabled = data.members.length === 0 || !data.gender;

  return (
    <View style={[styles.safeArea, { backgroundColor: servicesTheme.colors.background }]}>
      <View style={[styles.backgroundGradient, { backgroundColor: servicesTheme.colors.background }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* Modern Gender Selection */}
        <View style={styles.section}>
          <View style={[styles.genderContainer, { backgroundColor: servicesTheme.colors.surfaceAlt }]}>
            {["Male", "Female"].map((g) => {
              const isActive = data.gender === g;
              return (
                <TouchableOpacity
                  key={g}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isActive }}
                  onPress={() => setData({ ...data, gender: g })}
                  style={[styles.genderOption, isActive && styles.genderOptionActive]}
                  activeOpacity={0.8}
                >
                  <MaterialIcons name={g === "Male" ? "male" : "female"} size={21} color={isActive ? "#FFFFFF" : servicesTheme.colors.muted} />
                  <Text style={[styles.genderText, { color: servicesTheme.colors.text }, isActive && styles.textWhite]}>{g}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Members Selection Grid */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: servicesTheme.colors.textStrong }]}>Insure your family</Text>
            <Text style={[styles.sectionSubtitle, { color: servicesTheme.colors.muted }]}>Select everyone you want to protect</Text>
          </View>

          <View style={styles.grid}>
            {membersList.map((member) => {
              const isSelected = data.members.includes(member.key);
              const count = data.memberCounts?.[member.key] || 1;

              return (
                <View key={member.key} style={styles.cardContainer}>
                  <TouchableOpacity
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isSelected }}
                    onPress={() => toggleMember(member.key)}
                    activeOpacity={0.9}
                    style={[
                      styles.card,
                      { backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.colors.border, shadowColor: servicesTheme.colors.shadow },
                      isSelected && styles.cardActive,
                      isSelected && { backgroundColor: servicesTheme.isDark ? "#2B1E40" : "#F9F8FF", borderColor: servicesTheme.colors.primary },
                    ]}
                  >
                    <View style={[styles.iconCircle, { backgroundColor: servicesTheme.colors.surfaceAlt }, isSelected && { backgroundColor: servicesTheme.colors.primarySoft }]}>
                      <Image source={getIconForMember(member.key)} style={styles.iconImage} />
                    </View>
                    
                    <Text style={[styles.cardLabel, { color: servicesTheme.colors.text }, isSelected && { color: servicesTheme.colors.textStrong }]}>
                      {member.label}
                    </Text>

                    <MaterialIcons
                      style={styles.selectedBadge}
                      name={isSelected ? "check-circle" : "radio-button-unchecked"}
                      color={isSelected ? servicesTheme.colors.accent : servicesTheme.colors.subtle}
                      size={21}
                    />
                  </TouchableOpacity>

                  {member.hasCount && isSelected && (
                    <View style={[styles.stepper, { backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.colors.border }]}>
                      <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Decrease ${member.label} count`} disabled={count <= 1} onPress={() => updateMemberCount(member.key, false)} style={styles.stepBtn}>
                        <MaterialIcons name="remove" size={19} color={count <= 1 ? servicesTheme.colors.subtle : servicesTheme.colors.accent} />
                      </TouchableOpacity>
                      <Text style={[styles.stepValue, { color: servicesTheme.colors.textStrong }]}>{count}</Text>
                      <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Increase ${member.label} count`} onPress={() => updateMemberCount(member.key, true)} style={styles.stepBtn}>
                        <MaterialIcons name="add" size={19} color={servicesTheme.colors.accent} />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </View>

      </ScrollView>

      <View style={footerStyle}>
        {memberTotal > 0 && (
          <View style={styles.summaryCard}>
            <MaterialIcons name="verified-user" size={18} color={servicesTheme.colors.accent} />
            <Text style={[styles.summaryHeadline, { color: servicesTheme.colors.textStrong }]}>
              Review Coverage
            </Text>
            <Text style={[styles.summaryDesc, { color: servicesTheme.colors.muted }]}>
              {memberTotal} {memberTotal === 1 ? 'member' : 'members'}
            </Text>
          </View>
        )}
        <InsuranceActions
          title={translateUi('common:continue')}
          onPress={onNext}
          disabled={isNextDisabled}
        />
      </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  backgroundGradient: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  section: { marginBottom: 16 },
  sectionHeader: { marginBottom: 16 },
  sectionTitle: { fontSize: 17, fontWeight: "700", color: "#111111", marginBottom: 4 },
  sectionSubtitle: { fontSize: 13, color: "#1F2937", fontWeight: "500" },
  
  // Gender Pill Styling
  genderContainer: {
    flexDirection: "row",
    backgroundColor: "#F2F2F7",
    borderRadius: 14,
    padding: 4,
    marginTop: 12,
  },
  genderOption: {
    flex: 1,
    minHeight: 44,
    flexDirection: "row",
    gap: 6,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  genderOptionActive: { backgroundColor: "#6026B5" },
  genderText: { fontSize: 15, fontWeight: "600", color: "#111111" },
  textWhite: { color: "#FFF" },

  // Grid & Cards
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  cardContainer: { width: "48%", marginBottom: 12 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#F2F2F7",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 0,
  },
  cardActive: {
    borderColor: "#6026B5",
    backgroundColor: "#F9F8FF",
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 40,
    backgroundColor: "#F8F9FE",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },

  iconImage: { width: 50, height: 50, resizeMode: "contain" },
  cardLabel: { fontSize: 14, fontWeight: "600", color: "#111111" },
  cardLabelActive: { color: "#000000" },
  selectedBadge: { position: "absolute", top: 10, right: 10 },

  // Stepper
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    marginTop: 6,
    alignSelf: "center",
    borderRadius: 20,
    paddingHorizontal: 2,
    borderWidth: 1,
    borderColor: "#E5E5EA",
    elevation: 0,
  },
  stepBtn: { width: 40, height: 42, alignItems: "center", justifyContent: "center" },
  stepValue: { fontSize: 14, fontWeight: "bold", color: "#000000", marginHorizontal: 8 },

  summaryCard: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  summaryHeadline: { flex: 1, fontSize: 14, fontWeight: "600" },
  summaryDesc: { fontSize: 13 },
});
