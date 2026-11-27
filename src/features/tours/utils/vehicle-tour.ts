export type VehicleEditorType = "JETSKI" | "ATV" | "BUGGY";

export type VehiclePricingMode =
  | "PER_VEHICLE"
  | "PER_RIDER"
  | "PER_PASSENGER"
  | "ADULT_CHILD"
  | "RIDER_PASSENGER_CHILD";

export interface PackagePricingConfig {
  packageId?: string;
  name?: string;
  pricingMode: VehiclePricingMode;
  minVehicles?: number;
  maxVehicles?: number;
  vehiclePrice?: number;
  riderPrice?: number;
  passengerPrice?: number;
  childPrice?: number;
  childAgeRange?: string;
}

export interface PickupZoneConfig {
  zoneId?: string;
  zoneName?: string;
  minPax?: number;
  payableOnDay?: boolean;
  pickupTimes?: string[];
}

export interface VehicleLabels {
  editorType: VehicleEditorType;
  displayName: string;
  unitSingular: string;
  unitPlural: string;
  passengerLabel: string;
  packageSectionTitle: string;
  modelLabel: string;
}

const VEHICLE_LABELS_MAP: Record<VehicleEditorType, VehicleLabels> = {
  JETSKI: {
    editorType: "JETSKI",
    displayName: "Jet Ski",
    unitSingular: "Jet Ski",
    unitPlural: "Jet Skis",
    passengerLabel: "Riders",
    packageSectionTitle: "Jet Ski Package Details",
    modelLabel: "Jet Ski Model",
  },
  ATV: {
    editorType: "ATV",
    displayName: "ATV",
    unitSingular: "ATV",
    unitPlural: "ATVs",
    passengerLabel: "Riders / Passengers",
    packageSectionTitle: "ATV Package Details",
    modelLabel: "ATV Model",
  },
  BUGGY: {
    editorType: "BUGGY",
    displayName: "Buggy",
    unitSingular: "Buggy",
    unitPlural: "Buggies",
    passengerLabel: "Riders / Passengers",
    packageSectionTitle: "Buggy Package Details",
    modelLabel: "Buggy Model",
  },
};

export function getVehicleEditorType(source: {
  editorType?: string | null;
  metadata?: Record<string, unknown> | null;
  operator?: string | null;
  title?: string | null;
  name?: string | null;
  categoryName?: string | null;
  packages?: Array<{ name?: string; boatType?: string }> | null;
} | null | undefined): VehicleEditorType | null {
  if (!source) return null;
  const meta = (source.metadata || {}) as Record<string, unknown>;
  const rawEditorType = String(source.editorType || meta.editorType || "").toUpperCase().trim();

  if (rawEditorType === "ATV") return "ATV";
  if (rawEditorType === "BUGGY") return "BUGGY";
  if (rawEditorType === "JETSKI") return "JETSKI";
  if (rawEditorType === "AQUATHRILL" || rawEditorType === "SIREY_ELEPHANTS" || rawEditorType === "TOUR_PACKAGE") {
    return null;
  }

  const operator = String(source.operator || meta.operator || "").toUpperCase();
  const text = `${source.title || ""} ${source.name || ""} ${source.categoryName || ""}`;

  if (/\batv\b/i.test(text) || operator.includes("ATV")) return "ATV";
  if (/\bbuggy\b/i.test(text) || operator.includes("BUGGY")) return "BUGGY";

  const hasJetskiPkg = Boolean(
    source.packages?.some((p) =>
      /jet\s*ski|jetski|sea-?doo|yamaha/i.test(`${p.name || ""} ${p.boatType || ""}`)
    )
  );
  if (
    operator.includes("JETSKI") ||
    operator.includes("JET_SKI") ||
    operator.includes("SUNRISE") ||
    hasJetskiPkg ||
    /jet\s*ski|jetski/i.test(text)
  ) {
    return "JETSKI";
  }

  return null;
}

export function isVehiclePackageTour(source: Parameters<typeof getVehicleEditorType>[0]): boolean {
  return getVehicleEditorType(source) !== null;
}

export function getVehicleLabels(editorType: VehicleEditorType | null | undefined): VehicleLabels {
  return VEHICLE_LABELS_MAP[editorType || "JETSKI"];
}

export function findPackagePricingConfig(
  metadata: Record<string, unknown> | null | undefined,
  pkg: { id?: string; name?: string } | null | undefined
): PackagePricingConfig | null {
  if (!metadata || !pkg) return null;
  const configs = Array.isArray(metadata.packagePricingConfigs)
    ? (metadata.packagePricingConfigs as PackagePricingConfig[])
    : [];
  return (
    configs.find(
      (c) =>
        (c.packageId && pkg.id && c.packageId === pkg.id) ||
        (c.name && pkg.name && c.name.toLowerCase().trim() === pkg.name.toLowerCase().trim())
    ) || null
  );
}

export function findPickupZoneConfig(
  metadata: Record<string, unknown> | null | undefined,
  zone: { id?: string; zoneName?: string } | null | undefined
): PickupZoneConfig | null {
  if (!metadata || !zone) return null;
  const configs = Array.isArray(metadata.zoneConfigs)
    ? (metadata.zoneConfigs as PickupZoneConfig[])
    : [];
  return (
    configs.find(
      (z) =>
        (z.zoneId && zone.id && z.zoneId === zone.id) ||
        (z.zoneName &&
          zone.zoneName &&
          z.zoneName.toLowerCase().trim() === zone.zoneName.toLowerCase().trim())
    ) || null
  );
}

export function calculateVehiclePricingPreview(params: {
  sellingPrice: number;
  packageQuantity: number;
  adults: number;
  children: number;
  infants?: number;
  pkgConfig?: PackagePricingConfig | null;
  zone?: {
    zoneName?: string;
    surchargeAmount?: number;
    surchargeUnit?: string;
    hasPrivateTransfer?: boolean;
    privateTransferCharge?: number;
  } | null;
  zoneConfig?: PickupZoneConfig | null;
  isPrivateTransfer?: boolean;
}): {
  basePrice: number;
  onlineTransferCharge: number;
  payableOnDayTransferCharge: number;
  onlineTotal: number;
  pricingMode: VehiclePricingMode;
} {
  const {
    sellingPrice,
    packageQuantity,
    adults,
    children,
    infants = 0,
    pkgConfig,
    zone,
    zoneConfig,
    isPrivateTransfer,
  } = params;

  const totalPax = adults + children + infants;
  const mode: VehiclePricingMode = pkgConfig?.pricingMode || "PER_VEHICLE";
  const riderRate = typeof pkgConfig?.riderPrice === "number" ? pkgConfig.riderPrice : sellingPrice;
  const passengerRate = typeof pkgConfig?.passengerPrice === "number" ? pkgConfig.passengerPrice : riderRate;
  const childRate = typeof pkgConfig?.childPrice === "number" ? pkgConfig.childPrice : passengerRate;

  let basePrice = Math.round(sellingPrice * packageQuantity * 100) / 100;
  if (mode === "PER_RIDER") {
    basePrice = Math.round(adults * riderRate * 100) / 100;
  } else if (mode === "PER_PASSENGER") {
    basePrice = Math.round(totalPax * passengerRate * 100) / 100;
  } else if (mode === "ADULT_CHILD") {
    basePrice = Math.round((adults * riderRate + children * childRate) * 100) / 100;
  } else if (mode === "RIDER_PASSENGER_CHILD") {
    const riders = Math.min(adults, packageQuantity);
    const passengers = Math.max(0, adults - riders);
    basePrice = Math.round((riders * riderRate + passengers * passengerRate + children * childRate) * 100) / 100;
  }

  let rawTransfer = 0;
  if (zone) {
    if (isPrivateTransfer && zone.hasPrivateTransfer) {
      rawTransfer = Number(zone.privateTransferCharge ?? 1600);
    } else {
      const stdCharge = Number(zone.surchargeAmount ?? 0);
      if (zone.surchargeUnit === "PER_PERSON") {
        const minPax =
          typeof zoneConfig?.minPax === "number" && zoneConfig.minPax > 0 ? zoneConfig.minPax : 1;
        rawTransfer = stdCharge * Math.max(minPax, totalPax);
      } else {
        rawTransfer = stdCharge;
      }
    }
  }

  const payableOnDayTransferCharge = zoneConfig?.payableOnDay ? Math.round(rawTransfer * 100) / 100 : 0;
  const onlineTransferCharge = zoneConfig?.payableOnDay ? 0 : Math.round(rawTransfer * 100) / 100;
  const onlineTotal = Math.round((basePrice + onlineTransferCharge) * 100) / 100;

  return {
    basePrice,
    onlineTransferCharge,
    payableOnDayTransferCharge,
    onlineTotal,
    pricingMode: mode,
  };
}
