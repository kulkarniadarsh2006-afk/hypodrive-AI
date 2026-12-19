import type { MedicationReference } from "./types";

/**
 * Verified Clinical Medication Reference Catalog.
 * IMPORTANT: This is strictly a drug-class reference knowledge base — NOT fake patient records.
 * No driver is assigned any medication until they explicitly register their own prescription.
 */
export const MEDICATION_CATALOG: MedicationReference[] = [
  {
    id: "insulin_rapid",
    generic_name: "Insulin Aspart / Lispro (Rapid-acting)",
    brand_examples: ["NovoRapid", "Humalog", "Fiasp"],
    drug_class: "Insulin",
    hypo_risk_level: "high",
    hypo_association_notes:
      "Direct exogenous insulin carries HIGH risk of hypoglycaemia, especially when meals are delayed, portions are smaller than expected, or physical workload increases.",
    duration_of_action: "3–5 hours",
    onset_notes: "10–20 minutes",
    known_risk_factors: [
      "Skipped or delayed meal after dosing",
      "Unplanned physical exertion or loading cargo",
      "Long driving shifts without glucose check",
      "Previous hypoglycaemic episodes",
      "Impaired renal function",
    ],
    interaction_notes:
      "Additive hypoglycaemia risk with sulfonylureas, meglitinides, alcohol, and non-selective beta-blockers (which may mask early tremor/palpitations).",
    clinical_references: [
      "ADA Standards of Care in Diabetes — Glycemic Goals and Hypoglycemia",
      "ICMR Guidelines for Management of Type 2 Diabetes",
    ],
  },
  {
    id: "insulin_basal",
    generic_name: "Insulin Glargine / Degludec (Long-acting basal)",
    brand_examples: ["Lantus", "Tresiba", "Basaglar", "Toujeo"],
    drug_class: "Insulin",
    hypo_risk_level: "high",
    hypo_association_notes:
      "Long-acting basal insulin lowers fasting and inter-meal glucose; carries clinically important hypoglycaemia risk during prolonged fasting or irregular commercial shifts.",
    duration_of_action: "24–42 hours",
    onset_notes: "1–2 hours",
    known_risk_factors: [
      "Prolonged fasting or missed meals",
      "Overnight or dawn highway driving",
      "Renal or hepatic impairment",
      "History of severe hypoglycaemia",
    ],
    interaction_notes:
      "Combined use with rapid-acting insulin or sulfonylureas significantly elevates overall hypoglycaemia risk. Never alter dose without prescribing clinician guidance.",
    clinical_references: [
      "ADA Standards of Care in Diabetes",
      "Endocrine Society Clinical Practice Guideline on Hypoglycemia",
    ],
  },
  {
    id: "insulin_premix",
    generic_name: "Premixed Insulin (70/30, 50/50)",
    brand_examples: ["Mixtard", "NovoMix 30", "Humalog Mix"],
    drug_class: "Insulin",
    hypo_risk_level: "high",
    hypo_association_notes:
      "Combines rapid- and intermediate-acting insulin in fixed ratios; inflexible meal timing during commercial driving increases hypoglycaemia risk.",
    duration_of_action: "12–18 hours",
    onset_notes: "15–30 minutes",
    known_risk_factors: [
      "Delayed or skipped meal after injection",
      "Variable shift schedules",
      "Previous hypoglycaemia",
    ],
    interaction_notes:
      "Additive risk with sulfonylureas and alcohol. Always review meal-insulin timing with a qualified healthcare professional.",
    clinical_references: ["RSSDI Clinical Practice Recommendations", "ADA Standards of Care"],
  },
  {
    id: "glimepiride",
    generic_name: "Glimepiride",
    brand_examples: ["Amaryl", "Glimy", "Zoryl"],
    drug_class: "Sulfonylurea",
    hypo_risk_level: "high",
    hypo_association_notes:
      "Sulfonylurea that stimulates endogenous insulin secretion independent of blood glucose; strongly associated with medication-induced hypoglycaemia.",
    duration_of_action: "Up to 24 hours",
    onset_notes: "~1 hour",
    known_risk_factors: [
      "Missed or delayed meals",
      "Older age (>60 years)",
      "Renal or hepatic impairment",
      "Alcohol intake",
      "Prolonged commercial driving without breaks",
    ],
    interaction_notes:
      "Increased hypoglycaemia risk with insulin, NSAIDs, fluoroquinolones, warfarin, or alcohol.",
    clinical_references: [
      "ADA Standards of Care in Diabetes",
      "ICMR Guidelines for Management of Type 2 Diabetes",
    ],
  },
  {
    id: "gliclazide",
    generic_name: "Gliclazide",
    brand_examples: ["Diamicron", "Glizid", "Reclide"],
    drug_class: "Sulfonylurea",
    hypo_risk_level: "high",
    hypo_association_notes:
      "Insulin secretagogue associated with hypoglycaemia when meals are delayed or skipped. Modified-release (MR) formulations may have lower nocturnal incidence than older sulfonylureas, yet remain a high-priority class for drivers.",
    duration_of_action: "12–24 hours (MR)",
    onset_notes: "1–2 hours",
    known_risk_factors: [
      "Delayed or missed meals",
      "Irregular shift eating",
      "Renal impairment",
      "Unaccustomed exertion",
    ],
    interaction_notes:
      "Additive hypoglycaemia risk with insulin and certain antibiotics or antifungal agents; review with prescribing doctor.",
    clinical_references: [
      "RSSDI Clinical Practice Recommendations",
      "ADA Standards of Care in Diabetes",
    ],
  },
  {
    id: "glipizide",
    generic_name: "Glipizide",
    brand_examples: ["Glucotrol", "Glynase"],
    drug_class: "Sulfonylurea",
    hypo_risk_level: "high",
    hypo_association_notes:
      "Sulfonylurea class agent that stimulates insulin release; carries clinically meaningful hypoglycaemia risk if food intake is missed after taking the dose.",
    duration_of_action: "10–24 hours",
    onset_notes: "~30 minutes",
    known_risk_factors: [
      "Delayed meal after dose",
      "Renal or liver dysfunction",
      "Alcohol use",
    ],
    interaction_notes:
      "Coadministration with insulin, sulfonamides, or beta-blockers requires heightened clinician oversight.",
    clinical_references: ["ADA Standards of Care in Diabetes"],
  },
  {
    id: "repaglinide",
    generic_name: "Repaglinide",
    brand_examples: ["Prandin", "Novonorm"],
    drug_class: "Meglitinide",
    hypo_risk_level: "moderate",
    hypo_association_notes:
      "Short-acting mealtime insulin secretagogue; hypoglycaemia risk is moderate overall and increases sharply if taken without an accompanying meal.",
    duration_of_action: "3–4 hours",
    onset_notes: "15–30 minutes",
    known_risk_factors: [
      "Dose taken before a skipped meal",
      "Irregular eating schedule",
      "Heavy physical workload",
    ],
    interaction_notes:
      "Contraindicated with gemfibrozil; additive hypoglycaemia risk when combined with insulin.",
    clinical_references: ["ADA Standards of Care in Diabetes"],
  },
  {
    id: "metformin",
    generic_name: "Metformin",
    brand_examples: ["Glucophage", "Glycomet", "Obimet"],
    drug_class: "Biguanide (Metformin)",
    hypo_risk_level: "low",
    hypo_association_notes:
      "Metformin alone generally has a LOW risk of hypoglycaemia because it reduces hepatic glucose production without forcing insulin secretion. Risk rises ONLY when combined with insulin, sulfonylureas, or meglitinides.",
    duration_of_action: "6–12 hours (IR); up to 24 hours (ER)",
    onset_notes: "1–3 hours",
    known_risk_factors: [
      "Combination therapy with insulin or sulfonylurea raises overall regimen risk",
      "Severe renal impairment (clinical monitoring required)",
      "Heavy alcohol use",
    ],
    interaction_notes:
      "Minimal hypoglycaemia risk as monotherapy; evaluate full regimen if taken in fixed-dose combinations (e.g., Glimepiride + Metformin).",
    clinical_references: [
      "ADA Standards of Care in Diabetes",
      "ICMR Guidelines for Management of Type 2 Diabetes",
    ],
  },
  {
    id: "sitagliptin",
    generic_name: "Sitagliptin",
    brand_examples: ["Januvia", "Istavel"],
    drug_class: "DPP-4 Inhibitor",
    hypo_risk_level: "low",
    hypo_association_notes:
      "Glucose-dependent incretin enhancer with LOW intrinsic hypoglycaemia risk as monotherapy. Hypoglycaemia risk increases when combined with sulfonylureas or insulin.",
    duration_of_action: "24 hours",
    onset_notes: "1–2 hours",
    known_risk_factors: ["Concurrent insulin or sulfonylurea use"],
    interaction_notes:
      "Prescriber typically evaluates sulfonylurea/insulin risk when co-prescribing DPP-4 inhibitors.",
    clinical_references: ["ADA Standards of Care in Diabetes"],
  },
  {
    id: "empagliflozin",
    generic_name: "Empagliflozin",
    brand_examples: ["Jardiance"],
    drug_class: "SGLT2 Inhibitor",
    hypo_risk_level: "low",
    hypo_association_notes:
      "LOW intrinsic hypoglycaemia risk as monotherapy (glucose-independent urinary excretion). Drivers should maintain adequate hydration during long hot-weather shifts.",
    duration_of_action: "24 hours",
    onset_notes: "1–2 hours",
    known_risk_factors: [
      "Combined therapy with insulin or sulfonylurea",
      "Dehydration or prolonged fasting during illness",
    ],
    interaction_notes:
      "Combination with insulin/sulfonylureas raises hypoglycaemia risk; seek medical advice if unwell with nausea or vomiting.",
    clinical_references: ["ADA Standards of Care in Diabetes"],
  },
  {
    id: "dapagliflozin",
    generic_name: "Dapagliflozin",
    brand_examples: ["Forxiga", "Oxra"],
    drug_class: "SGLT2 Inhibitor",
    hypo_risk_level: "low",
    hypo_association_notes:
      "LOW intrinsic risk of hypoglycaemia alone; higher overall risk when co-prescribed with insulin or sulfonylureas.",
    duration_of_action: "24 hours",
    onset_notes: "2 hours",
    known_risk_factors: ["Combined therapy with insulin or sulfonylurea", "Dehydration"],
    interaction_notes: "Review full regimen with prescribing clinician before long-distance trips.",
    clinical_references: ["ADA Standards of Care in Diabetes"],
  },
  {
    id: "semaglutide",
    generic_name: "Semaglutide",
    brand_examples: ["Ozempic", "Rybelsus"],
    drug_class: "GLP-1 Receptor Agonist",
    hypo_risk_level: "low",
    hypo_association_notes:
      "Glucose-dependent GLP-1 receptor agonist; LOW intrinsic hypoglycaemia risk alone. Appetite reduction may lower carbohydrate intake — caution if combined with insulin or sulfonylureas.",
    duration_of_action: "7 days (weekly SC) / 24 hours (daily oral)",
    onset_notes: "Gradual",
    known_risk_factors: [
      "Combined with insulin or sulfonylurea",
      "Markedly reduced meal intake",
    ],
    interaction_notes:
      "Additive hypoglycaemia risk occurs when combined with insulin or sulfonylurea secretagogues.",
    clinical_references: ["ADA Standards of Care in Diabetes"],
  },
  {
    id: "pioglitazone",
    generic_name: "Pioglitazone",
    brand_examples: ["Actos", "Pioz"],
    drug_class: "Thiazolidinedione",
    hypo_risk_level: "low",
    hypo_association_notes:
      "Insulin sensitiser with LOW intrinsic risk of hypoglycaemia when used alone; monitor overall risk if combined with insulin or sulfonylureas.",
    duration_of_action: "24+ hours (sustained effect)",
    onset_notes: "Gradual (weeks for full effect)",
    known_risk_factors: ["Combined therapy with insulin or sulfonylurea"],
    interaction_notes: "Discuss oedema or cardiovascular precautions with your clinician.",
    clinical_references: ["ADA Standards of Care in Diabetes"],
  },
];

export function getMedicationById(id: string): MedicationReference | undefined {
  return MEDICATION_CATALOG.find((m) => m.id === id);
}

export function searchMedications(query: string): MedicationReference[] {
  const q = query.trim().toLowerCase();
  if (!q) return MEDICATION_CATALOG;
  return MEDICATION_CATALOG.filter(
    (m) =>
      m.generic_name.toLowerCase().includes(q) ||
      m.drug_class.toLowerCase().includes(q) ||
      m.brand_examples.some((b) => b.toLowerCase().includes(q))
  );
}
