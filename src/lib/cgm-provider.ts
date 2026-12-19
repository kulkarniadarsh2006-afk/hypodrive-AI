/**
 * Extensible CGMProvider Architecture
 * -----------------------------------
 * Defines the contract for connecting future manufacturer-supported CGM hardware
 * without inventing private APIs or assuming third-party Bluetooth access.
 */

export type ProviderAvailability = "available_virtual" | "requires_manufacturer_approval";

export interface CgmProviderDescriptor {
  id: "virtual_hd_cgm_01" | "dexcom_future" | "abbott_libre_future" | "medtronic_future";
  displayName: string;
  modelCode: string;
  isVirtual: boolean;
  availability: ProviderAvailability;
  description: string;
  integrationRequirements: string[];
}

export const CGM_PROVIDERS: CgmProviderDescriptor[] = [
  {
    id: "virtual_hd_cgm_01",
    displayName: "HD-CGM 01 — HypoDrive Virtual Glucose Sensor",
    modelCode: "HD-CGM 01",
    isVirtual: true,
    availability: "available_virtual",
    description:
      "Interactive virtual wearable patch for demonstration and pipeline validation. Accepts only explicitly user-entered or CSV-imported readings — never fabricates sensor data.",
    integrationRequirements: [
      "No physical hardware required",
      "Does not use real Bluetooth LE",
      "Requires explicit user-supplied actual glucose measurements",
    ],
  },
  {
    id: "dexcom_future",
    displayName: "Dexcom CGM (Future Authorized API Adapter)",
    modelCode: "Dexcom Share / Web API",
    isVirtual: false,
    availability: "requires_manufacturer_approval",
    description:
      "Extensible interface placeholder for official manufacturer-authorized OAuth2 cloud integration.",
    integrationRequirements: [
      "Approved Dexcom Developer application credentials",
      "User-consented OAuth2 authorization flow",
      "Regional regulatory & API access approval",
    ],
  },
  {
    id: "abbott_libre_future",
    displayName: "Abbott FreeStyle Libre (Future Authorized Adapter)",
    modelCode: "LibreLink / Partner API",
    isVirtual: false,
    availability: "requires_manufacturer_approval",
    description:
      "Extensible interface placeholder. Note: direct third-party Bluetooth access is restricted by manufacturer protocols.",
    integrationRequirements: [
      "Manufacturer partner integration agreement",
      "Explicit patient data-sharing consent",
      "Server-side verified token exchange",
    ],
  },
  {
    id: "medtronic_future",
    displayName: "Medtronic Guardian (Future Authorized Adapter)",
    modelCode: "CareLink Partner",
    isVirtual: false,
    availability: "requires_manufacturer_approval",
    description:
      "Extensible interface placeholder for approved clinical partner data exchange.",
    integrationRequirements: [
      "Manufacturer partnership & sandbox approval",
      "HIPAA/DPDP compliant encrypted transport",
      "End-user informed consent",
    ],
  },
];

export interface CGMProvider {
  readonly descriptor: CgmProviderDescriptor;
  pair(userId: string): Promise<{ connected: boolean; isVirtual: boolean; note: string }>;
  disconnect(userId: string): Promise<void>;
  /**
   * Returns only verified readings supplied by the provider.
   * For HD-CGM 01, returns empty unless the user explicitly submitted data.
   */
  fetchLatestReadings(userId: string): Promise<never[]>;
}
