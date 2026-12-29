import { mapHealthCoverage, mapSuperTopupCoverage, saveStep } from "../../api/InsuranceApi";

export async function saveSuperTopUpCoverage(enquiryId: number, coverAmountValue: number) {
  try {
    await saveStep(enquiryId, 4, "super_topup", mapSuperTopupCoverage(coverAmountValue));
  } catch (coverageError: any) {
    const coverageMessage = String(
      coverageError?.response?.data?.message || coverageError?.message || ""
    ).toLowerCase();

    const needsFallback =
      coverageMessage.includes("coverage") ||
      coverageMessage.includes("details missing") ||
      coverageMessage.includes("invalid section") ||
      coverageError?.response?.status === 400;

    if (!needsFallback) throw coverageError;

    // Fallback for CRM variants expecting health section + sum_insured.
    await saveStep(enquiryId, 4, "health", mapHealthCoverage(coverAmountValue));
  }
}
