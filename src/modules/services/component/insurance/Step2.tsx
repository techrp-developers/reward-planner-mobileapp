import { useInsuranceFooter } from "./useInsuranceFooter";
import { useTranslation } from 'react-i18next';
import React from "react";
import { View, Text, StyleSheet, ScrollView, Image } from "react-native";
import QtyDropdown from "../../../ecommerce/constants/itemcart/QtyDropdown";
import InsuranceActions from "./InsuranceActions";
import { useServicesTheme } from "../../utils/useServicesTheme";

// Image Imports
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
  onBack: () => void;
};

export default function Step2({ data, setData, onNext, onBack }: Props) {
  const footerStyle = useInsuranceFooter();
  const { t: translateUi } = useTranslation('common');
  const servicesTheme = useServicesTheme();
  const { colors } = servicesTheme;
  const avatars: Record<string, typeof Husband> = {
    self: data.gender === "Male" ? Husband : Wife,
    spouse: data.gender === "Male" ? Wife : Husband,
    son: Son,
    daughter: Daughter,
  };

  // Expand members
  const expandedMembers: { id: string; label: string; type: string }[] = [];
  data.members.forEach((memberType) => {
    const count = data.memberCounts?.[memberType] || 1;
    if (count === 1) {
      expandedMembers.push({
        id: memberType,
        label: memberType.charAt(0).toUpperCase() + memberType.slice(1),
        type: memberType,
      });
    } else {
      for (let i = 1; i <= count; i++) {
        expandedMembers.push({
          id: `${memberType}_${i}`,
          label: `${memberType.charAt(0).toUpperCase() + memberType.slice(1)} ${i}`,
          type: memberType,
        });
      }
    }
  });

  const updateAge = (memberId: string, age: number) => {
    setData({
      ...data,
      ages: { ...data.ages, [memberId]: age },
    });
  };

  const isNextDisabled = expandedMembers.some((m) => !data.ages?.[m.id]);

  return (
    <View style={[styles.safeArea, { backgroundColor: servicesTheme.colors.background }]}>
      <View style={[styles.backgroundGradient, { backgroundColor: servicesTheme.colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: servicesTheme.colors.textStrong }]}>How old are they?</Text>
          <Text style={[styles.headerSubtitle, { color: servicesTheme.colors.muted }]}>
            Age helps us find the most accurate plans for your family.
          </Text>
        </View>

        <View style={styles.listContainer}>
          {expandedMembers.map((member) => (
            <View key={member.id} style={[styles.ageCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.memberLeft}>
                <View style={[styles.iconCircle, { backgroundColor: data.ages?.[member.id] ? colors.primarySoft : colors.surfaceAlt }]}>
                  <Image source={avatars[member.type] ?? Husband} style={styles.iconImage} />
                </View>
                <View style={styles.textContainer}>
                  <Text style={[styles.memberLabel, { color: colors.textStrong }]}>{member.label}</Text>
                  <Text style={[styles.memberSubLabel, { color: colors.muted }]}>Age in years</Text>
                </View>
              </View>
              <QtyDropdown
                label="Age"
                entryTitle="Enter Age"
                quantity={Number(data.ages?.[member.id]) || undefined}
                max={100}
                strictMax
                onChange={age => updateAge(member.id, age)}
              />
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Footer */}
      <View style={footerStyle}>
        <InsuranceActions
          title={translateUi('common:next')}
          onBack={onBack}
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
  scrollView: { flex: 1 },
  scrollContent: { padding: 16 },

  header: { marginBottom: 24 },
  headerTitle: { fontSize: 17, fontWeight: "700", color: "#111111", marginBottom: 6 },
  headerSubtitle: { fontSize: 14, color: "#1F2937", lineHeight: 20 },

  listContainer: { gap: 12 },
  ageCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#F2EBFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 0,
  },
  memberLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
    paddingRight: 10,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: "#F8F9FE",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  iconImage: { width: 32, height: 32, resizeMode: "contain" },

  textContainer: { flex: 1, justifyContent: "center", minWidth: 0 },
  memberLabel: { fontSize: 15, fontWeight: "600", color: "#111111", letterSpacing: -0.3 },
  memberSubLabel: { fontSize: 12, color: "#1F2937", marginTop: 2 },
});
