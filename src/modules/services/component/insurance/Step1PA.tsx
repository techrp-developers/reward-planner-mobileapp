import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import InsuranceActions from "./InsuranceActions";
import { useInsuranceFooter } from "./useInsuranceFooter";
import { useTranslation } from 'react-i18next';
import React from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useServicesTheme } from "../../utils/useServicesTheme";

import Husband from "../../assete/insurance/Gender (1).png";
import Wife from "../../assete/insurance/Gender (2).png";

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

export default function Step1PA({ data, setData, onNext }: Props) {
  const { t: translateUi } = useTranslation('common');
  const servicesTheme = useServicesTheme();
  const footerStyle = useInsuranceFooter();
  const selectedGender = data.gender || "Male";
  const selfIcon = selectedGender === "Male" ? Husband : Wife;

  const handleGenderChange = (gender: string) => {
    setData({
      ...data,
      gender,
      members: ["self"],
      memberCounts: {},
    });
  };

  const handleContinue = () => {
    if (!data.members.includes("self")) {
      setData({
        ...data,
        gender: selectedGender,
        members: ["self"],
        memberCounts: {},
      });
    }

    onNext();
  };

  const { colors } = servicesTheme;
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: colors.textStrong }]}>Select your gender</Text>
        <View style={[styles.genderContainer, { backgroundColor: colors.surfaceAlt }]}>
          {["Male", "Female"].map(gender => {
            const active = selectedGender === gender;
            const color = active ? "#FFFFFF" : colors.text;
            return (
              <TouchableOpacity
                key={gender}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                onPress={() => handleGenderChange(gender)}
                style={[styles.genderOption, active && styles.genderOptionActive]}
              >
                <MaterialIcons name={gender === "Male" ? "male" : "female"} size={21} color={color} />
                <Text style={[styles.genderText, { color }]}>{gender}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Text style={[styles.title, { color: colors.textStrong }]}>Who is covered?</Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.accent }]}>
          <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
            <Image source={selfIcon} style={styles.image} resizeMode="contain" />
          </View>
          <View style={styles.root}>
            <Text style={[styles.genderText, { color: colors.textStrong }]}>Self</Text>
            <Text style={[styles.hint, { color: colors.muted }]}>This policy covers you only.</Text>
          </View>
          <MaterialIcons name="check-circle" size={22} color={colors.accent} />
        </View>
      </ScrollView>
      <View style={footerStyle}>
        <InsuranceActions title={translateUi("common:continue")} onPress={handleContinue} disabled={false} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16 },
  title: { fontSize: 17, fontWeight: "700" },
  genderContainer: { flexDirection: "row", borderRadius: 14, padding: 4, marginTop: 12, marginBottom: 24 },
  genderOption: { flex: 1, minHeight: 44, flexDirection: "row", gap: 6, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  genderOptionActive: { backgroundColor: "#6026B5" },
  genderText: { fontSize: 15, fontWeight: "600" },
  card: { marginTop: 12, padding: 14, flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, borderWidth: 1 },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  image: { width: 46, height: 46 },
  hint: { fontSize: 13, lineHeight: 19, marginTop: 4 },
});
