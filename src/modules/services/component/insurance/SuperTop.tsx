import React from "react";
import { InsuranceFlow } from "./Health";

export type { FormData, QuoteData } from "./Health";

export default function SuperTop() {
  return <InsuranceFlow product="super_topup" />;
}
