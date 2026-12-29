import { useTranslation } from 'react-i18next';
import React, { useState } from "react";
import { View, StatusBar, Alert } from "react-native";
import InsuranceLayout from "./InsuranceLayout";
import { useNavigation } from "@react-navigation/native";
import { useAlert } from "../../../ecommerce/components/alerts/useAlert";
import Step1 from "./Step1";
import Step2 from "./Step2";
import Step3 from "./Step3";
import QuotesResult from "./QuotesResult";
import { useServicesTheme } from "../../utils/useServicesTheme";

import { startInsurance, saveStep, mapMembersAges, mapMembersConfig } from "../../api/InsuranceApi";

export type FormData = {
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
    enquiryId?: number;
  };
};

export type QuoteData = {
  url: string;
  success: boolean;
  data?: any;
  error?: string;
};

const steps = ["Members", "Ages", "Details"];

export default function Health() {
  return <InsuranceFlow product="health" />;
}

export function InsuranceFlow({ product }: { product: "health" | "super_topup" }) {
  const isTopUp = product === "super_topup";
  const { t: translateUi } = useTranslation('common');
  const navigation = useNavigation<any>();
  const { success, info } = useAlert();
  const servicesTheme = useServicesTheme();

  const [step, setStep] = useState(0);
  const [stepLoading, setStepLoading] = useState(false);

  const [showResults, setShowResults] = useState(false);
  const [quoteResults, setQuoteResults] = useState<QuoteData[]>([]);
  const [resultCoverAmount, setResultCoverAmount] = useState(isTopUp ? 1000000 : 500000);
  const [resultEnquiryId, setResultEnquiryId] = useState<number | undefined>(
    undefined
  );

  const [formData, setFormData] = useState<FormData>({
    gender: "Male",
    members: [],
    memberCounts: {},
    ages: {},
    details: {},
  });

  const ensureEnquiryId = async () => {
    const existing = formData.details?.enquiryId;
    if (existing) return existing;

    try {
      const startRes = await startInsurance(product);
      const enquiryId = startRes?.enquiry_id || startRes?.enquiryId || startRes?.id;

      if (!enquiryId) {
        throw new Error("Unable to parse enquiry ID from response");
      }

      const numId = Number(enquiryId);
      if (!Number.isFinite(numId)) {
        throw new Error("Invalid enquiry ID");
      }

      setFormData((prev) => ({
        ...prev,
        details: { ...prev.details, enquiryId: numId },
      }));

      return numId;
    } catch (error: any) {
      throw error;
    }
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
        await saveStep(enquiryId, 2, "members", mapMembersAges(formData));
        setStep(2);
        return;
      }
    } catch (e: any) {
      Alert.alert(
        translateUi('common:error'),
        e?.response?.data?.message || e?.message || "Failed to proceed. Please try again."
      );
    } finally {
      setStepLoading(false);
    }
  };

  const handleBackStep = () => {
    if (step > 0) setStep(step - 1);
  };

  const handleShowResults = (results: any) => {
    if (Array.isArray(results)) {
      setQuoteResults(results);
      setResultEnquiryId(undefined);
    } else if (results?.plans) {
      setQuoteResults(results.plans);
      setResultCoverAmount(results.coverAmount);
      setResultEnquiryId(results.enquiryId);
    }

    setShowResults(true);

    const successCount = Array.isArray(results)
      ? results.filter((q: any) => q.success).length
      : results.plans?.filter((q: any) => q.success).length || 0;

    success("Quotes Fetched!", `Found ${successCount} customized plans for you`);
  };

  const handleBackToForm = () => {
    setShowResults(false);
    setStep(2);
    info("Go Back", "You can modify your details and fetch new quotes");
  };

  if (showResults) {
    return (
      <View style={{ flex: 1, backgroundColor: servicesTheme.colors.background }}>
        <StatusBar barStyle={servicesTheme.isDark ? "light-content" : "dark-content"} backgroundColor={servicesTheme.colors.background} />
        <QuotesResult
          quotes={quoteResults}
          onBack={handleBackToForm}
          coverAmount={resultCoverAmount}
          insuranceType={isTopUp ? "supertopup" : "health"}
          enquiryId={resultEnquiryId}
        />
      </View>
    );
  }

  return (
    <InsuranceLayout
      title={isTopUp ? "Super Top-Up Insurance" : translateUi("common:healthInsurance")}
      subtitle={isTopUp ? "Extra coverage with affordable premiums" : "Simple health cover for you and your family"}
      step={step}
      steps={steps}
      stepLoading={stepLoading}
      onBack={step > 0 ? handleBackStep : () => navigation.goBack()}
    >
      {step === 0 && <Step1 data={formData} setData={setFormData} onNext={handleNextStep} />}

      {step === 1 && (
        <Step2
          data={formData}
          setData={setFormData}
          onNext={handleNextStep}
          onBack={handleBackStep}
        />
      )}

      {step === 2 && (
        <Step3
          product={product}
          data={formData}
          setData={setFormData}
          onBack={handleBackStep}
          onShowResults={handleShowResults}
        />
      )}
    </InsuranceLayout>
  );
}
