import { useTranslation } from 'react-i18next';
import React, { useState } from "react";
import { View, StatusBar, Alert } from "react-native";
import InsuranceLayout from "./InsuranceLayout";
import { useNavigation } from "@react-navigation/native";
import { useAlert } from "../../../ecommerce/components/alerts/useAlert";
import Step2PA from "./Step2PA";
import Step3PA from "./Step3PA";
import QuotesResult from "./QuotesResult";
import Step1PA from "./Step1PA";
import { startInsurance, saveStep, mapMembersConfig } from "../../api/InsuranceApi";
import { useServicesTheme } from "../../utils/useServicesTheme";

export type FormData = {
  gender: string;
  members: string[];
  memberCounts: Record<string, number>;
  ages: Record<string, string | number>;
  details: {
    firstName?: string;
    lastName?: string;
    dob?: string;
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

export type QuoteData = {
  url: string;
  success: boolean;
  data?: any;
  error?: string;
};

const steps = ["Self", "Details", "Cover"];

export default function PersonalAccident() {
  const { t: translateUi } = useTranslation('common');
  const navigation = useNavigation();
  const { success, info } = useAlert();
  const servicesTheme = useServicesTheme();
  const [step, setStep] = useState(0);
  const [stepLoading, setStepLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [quoteResults, setQuoteResults] = useState<QuoteData[]>([]);
  const [resultCoverAmount, setResultCoverAmount] = useState(1000000);
  const [resultEnquiryId, setResultEnquiryId] = useState<number | undefined>(undefined);

  const [formData, setFormData] = useState<FormData>({
    gender: "Male",
    members: ["self"],
    memberCounts: {},
    ages: {},
    details: {},
  });

  const ensureEnquiryId = async (): Promise<number> => {
    const existing = formData.details?.enquiryId;
    if (existing) return existing;

    const startRes = await startInsurance("personal_accident");
    const numId = startRes.enquiryId;

    setFormData((prev) => ({
      ...prev,
      details: { ...prev.details, enquiryId: numId },
    }));

    return numId;
  };

  const handleNextStep = async () => {
    if (step !== 0 && step !== 1) return;

    setStepLoading(true);
    try {
      if (step === 0) {
        const enquiryId = await ensureEnquiryId();
        await saveStep(enquiryId, 1, "members_config", mapMembersConfig(formData));
        setStep(1);
        return;
      }

      if (step === 1) {
        const enquiryId = formData.details?.enquiryId;
        if (!enquiryId) {
          Alert.alert(translateUi('common:error'), translateUi('common:sessionStepOne'));
          return;
        }
        // Basic details will be submitted from Step3PA via saveStep(3, "basic", ...)
        setStep(2);
      }
    } catch (e: any) {
      Alert.alert(
        translateUi('common:error'),
        e?.response?.data?.message || e?.message || "Failed to proceed. Please try again.",
      );
    } finally {
      setStepLoading(false);
    }
  };

  const handleBackStep = () => {
    if (step > 0) {
      setStep(step - 1);
    }
  };

  const handleShowResults = (results: any) => {
    // Handle both old format (array) and new format (object with plans, coverAmount, formData)
    if (Array.isArray(results)) {
      setQuoteResults(results);
      setResultEnquiryId(undefined);
    } else if (results.plans) {
      setQuoteResults(results.plans);
      setResultCoverAmount(results.coverAmount);
      setResultEnquiryId(results.enquiryId);
    }
    setShowResults(true);

    const successCount = Array.isArray(results)
      ? results.filter((q: any) => q.success).length
      : results.plans?.filter((q: any) => q.success).length || 0;

    success("PA Quotes Fetched!", `Found ${successCount} customized plans for you`);
  };

  const handleBackToForm = () => {
    setShowResults(false);
    setStep(2); // Go back to Step 3
    info("Modify Details", "Update your information to fetch new PA quotes");
  };

  // If showing results, render QuotesResult screen
  if (showResults) {
    return (
      <View style={{ flex: 1, backgroundColor: servicesTheme.colors.background }}>
        <StatusBar barStyle={servicesTheme.isDark ? "light-content" : "dark-content"} backgroundColor={servicesTheme.colors.background} />
        <QuotesResult
          quotes={quoteResults}
          onBack={handleBackToForm}
          coverAmount={resultCoverAmount}
          insuranceType="personal_accident"
          enquiryId={resultEnquiryId}
        />
      </View>
    );
  }

  return (
    <InsuranceLayout
      title="Personal Accident Insurance"
      subtitle="Accident cover for you"
      step={step}
      steps={steps}
      stepLoading={stepLoading}
      onBack={step > 0 ? handleBackStep : () => navigation.goBack()}
    >
      {step === 0 && (
        <Step1PA
          data={formData}
          setData={setFormData}
          onNext={handleNextStep}
        />
      )}

      {step === 1 && (
        <Step2PA
          data={formData}
          setData={setFormData}
          onNext={handleNextStep}
          onBack={handleBackStep}
        />
      )}

      {step === 2 && (
        <Step3PA
          data={formData}
          setData={setFormData}
          onBack={handleBackStep}
          onShowResults={handleShowResults}
        />
      )}
    </InsuranceLayout>
  );
}
