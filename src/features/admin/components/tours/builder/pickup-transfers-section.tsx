"use client";

import * as React from "react";
import { RotateCcw, MapPin, Clock, Plus, Trash2, CheckCircle2, Info, ArrowUp, ArrowDown, AlertTriangle, Navigation, ExternalLink, GripVertical } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import { useGetGlobalPickupZonesQuery } from "../../../api/admin-api";
import type {
  AquaThrillConfig,
  AquaThrillTransferRule,
  AtvPickupScheduleConfig,
  AtvPickupSessionItem,
  AtvTransferZoneGroup,
  BuilderCustomPickupZone,
  BuilderPackageType,
  BuilderPickupAssignment,
  BuilderTimeSlotItem,
  GlobalPickupZone,
  MeetingPointConfig,
  PackageTransferSettings,
  PickupAssignmentExtra,
  PickupTransferType,
  TourPackagePickupConfig,
  TourPackagePickupLocation,
} from "../../../types/product-builder";
import { DEFAULT_AQUATHRILL_CONFIG } from "./aquathrill-boats-section";

export const DEFAULT_TOUR_PACKAGE_PICKUP_CONFIG: TourPackagePickupConfig = {
  currency: "THB",
  freeTransferPiers: ["Royal Phuket Marina", "Ao Po Pier"],
  privateTransferPrice: 1500,
  privateTransferMaxPassengers: 8,
  locations: [
    { id: "rawai-nai-harn-saiyuan", location: "Rawai - Nai Harn - Saiyuan", pickupTime: "07:00 - 07:10" },
    { id: "chalong-soi-ta-eiad", location: "Chalong - Soi Ta Eiad", pickupTime: "07:20 - 07:40" },
    { id: "kata-karon", location: "Kata - Karon", pickupTime: "07:20 - 07:40" },
    { id: "tri-trang-beach", location: "Tri Trang Beach", pickupTime: "07:20 - 07:40" },
    { id: "patong", location: "Patong", pickupTime: "07:40 - 08:00" },
    { id: "nakalay", location: "Nakalay", pickupTime: "07:40 - 08:00" },
    { id: "kamala", location: "Kamala", pickupTime: "07:40 - 08:00" },
    { id: "surin", location: "Surin", pickupTime: "08:00 - 08:20" },
    { id: "bangtao-cherngtalay", location: "Bangtao - Cherngtalay", pickupTime: "08:00 - 08:20" },
    { id: "laguna", location: "Laguna", pickupTime: "08:00 - 08:20" },
    { id: "kathu", location: "Kathu", pickupTime: "08:20 - 08:30" },
    { id: "phuket-town-samkong", location: "Phuket Town - Samkong", pickupTime: "08:00 - 08:20" },
    { id: "ao-por", location: "Ao Por", pickupTime: "08:30 - 08:50" },
    { id: "monument", location: "Monument", pickupTime: "08:30 - 08:50" },
    { id: "laem-hin-pier", location: "Laem Hin Pier", pickupTime: "08:30 - 08:50" },
    { id: "ao-po-pier-yamu", location: "Ao Po Pier, Yamu", pickupTime: "08:30 - 08:50" },
    { id: "thalang-layan", location: "Thalang, Layan", pickupTime: "08:00 - 08:20" },
    { id: "koh-siray", location: "Koh Siray", pickupTime: "07:50 - 08:00" },
    { id: "nai-thon-nai-yang", location: "Nai Thon - Nai Yang", pickupTime: "08:00 - 08:20" },
    { id: "maikhao-muang-mai", location: "Maikhao - Muang Mai", pickupTime: "08:00 - 08:20" },
    { id: "panwa-cape-makham-bay", location: "Panwa Cape - Makham Bay", pickupTime: "07:30 - 07:50" },
  ],
};

export const DEFAULT_ATV_PICKUP_SCHEDULE: AtvPickupScheduleConfig = {
  sessions: [
    {
      area: "Patong",
      firstPickup: "08:30 AM",
      secondPickup: "12:00 PM",
      thirdPickup: "02:30 PM",
    },
    {
      area: "Kata–Karon",
      firstPickup: "08:45 AM",
      secondPickup: "12:15 PM",
      thirdPickup: "02:45 PM",
    },
    {
      area: "Rawai–Chalong–Nai Harn",
      firstPickup: "08:30 AM",
      secondPickup: "11:00 AM",
      thirdPickup: "01:30 PM",
    },
  ],
  transferGroups: [
    {
      label: "Included transfer",
      areas: ["Patong", "Kata", "Karon", "Chalong"],
      chargeLabel: "Included",
      chargeAmount: 0,
      chargeUnit: "INCLUDED",
    },
    {
      label: "THB 300 transfer",
      areas: ["Cape Panwa", "Kathu", "Siray Bay", "Phuket Town"],
      chargeLabel: "THB 300",
      chargeAmount: 300,
      chargeUnit: "FIXED_AMOUNT",
    },
    {
      label: "THB 1,500–2,000 per van",
      areas: [
        "JW Marriott",
        "Nai Yang Beach",
        "Nai Thon",
        "Leam Hin",
        "Boat Lagoon",
        "Kamala",
        "Surin",
        "Bang Tao Beach",
      ],
      chargeLabel: "THB 1,500–2,000 per van",
      chargeMin: 1500,
      chargeMax: 2000,
      chargeUnit: "PRICE_RANGE",
    },
  ],
};

export const DEFAULT_SIREY_PICKUP_SCHEDULE: AtvPickupScheduleConfig = {
  sessions: [
    { area: "Group 1", firstPickup: "08:00–08:15", secondPickup: "12:00–12:15", thirdPickup: "" },
    { area: "Group 2", firstPickup: "08:00–08:30", secondPickup: "12:00–12:30", thirdPickup: "" },
    { area: "Group 3", firstPickup: "08:15–08:30", secondPickup: "12:15–12:30", thirdPickup: "" },
    { area: "Group 4", firstPickup: "08:30–08:45", secondPickup: "12:30–12:45", thirdPickup: "" },
    { area: "Group 5", firstPickup: "08:45–09:00", secondPickup: "12:45–13:00", thirdPickup: "" },
    { area: "Group 6", firstPickup: "09:00–09:15", secondPickup: "13:00–13:15", thirdPickup: "" },
    { area: "Extra Areas", firstPickup: "07:45–08:00", secondPickup: "11:45–12:00", thirdPickup: "" },
  ],
  transferGroups: [
    {
      label: "Private Van (Max 10 people per van)",
      areas: [],
      chargeLabel: "THB 2,000–3,000",
      chargeMin: 2000,
      chargeMax: 3000,
      chargeUnit: "PRICE_RANGE",
    },
  ],
};

export interface PickupTransfersSectionProps {
  assignments: BuilderPickupAssignment[];
  customPickupZones?: BuilderCustomPickupZone[];
  pickupAssignmentExtras?: Record<string, PickupAssignmentExtra>;
  removedGlobalZoneIds?: string[];
  transferSettings?: PackageTransferSettings;
  timeSlots?: BuilderTimeSlotItem[];
  packageType?: BuilderPackageType;
  atvPickupSchedule?: AtvPickupScheduleConfig;
  aquaThrillConfig?: AquaThrillConfig;
  tourPackagePickup?: TourPackagePickupConfig;
  showGlobalTime?: boolean;
  showValidationErrors?: boolean;
  onChange: (assignments: BuilderPickupAssignment[]) => void;
  onChangeCustomPickupZones?: (zones: BuilderCustomPickupZone[]) => void;
  onChangePickupAssignmentExtras?: (extras: Record<string, PickupAssignmentExtra>) => void;
  onChangeRemovedGlobalZoneIds?: (ids: string[]) => void;
  onChangeTransferSettings?: (settings: PackageTransferSettings) => void;
  onChangeTimeSlots?: (timeSlots: BuilderTimeSlotItem[]) => void;
  onChangeAtvPickupSchedule?: (schedule: AtvPickupScheduleConfig) => void;
  onChangeAquaThrillConfig?: (next: AquaThrillConfig) => void;
  onChangeTourPackagePickup?: (next: TourPackagePickupConfig) => void;
  onChangeShowGlobalTime?: (showGlobalTime: boolean) => void;
}

export function PickupTransfersSection({
  assignments,
  customPickupZones = [],
  pickupAssignmentExtras = {},
  removedGlobalZoneIds = [],
  transferSettings = { allowNoTransferNeeded: false, meetingPoint: null },
  timeSlots = [],
  packageType = "JETSKI",
  atvPickupSchedule,
  aquaThrillConfig,
  tourPackagePickup,
  showGlobalTime = false,
  showValidationErrors = false,
  onChange,
  onChangeCustomPickupZones,
  onChangePickupAssignmentExtras,
  onChangeRemovedGlobalZoneIds,
  onChangeTransferSettings,
  onChangeTimeSlots,
  onChangeAtvPickupSchedule,
  onChangeAquaThrillConfig,
  onChangeTourPackagePickup,
  onChangeShowGlobalTime,
}: PickupTransfersSectionProps) {
  const isAtv = packageType === "ATV";
  const isBuggy = packageType === "BUGGY";
  const isSirey = packageType === "SIREY_ELEPHANTS";
  const isAquaThrill = packageType === "AQUATHRILL";
  const isTourPackage = packageType === "TOUR_PACKAGE";
  const isCustomVehiclePickup = isAtv || isBuggy || isSirey || isAquaThrill || isTourPackage;
  const { data, isLoading, isError } = useGetGlobalPickupZonesQuery(undefined, {
    skip: isCustomVehiclePickup,
  });
  const globalZones: GlobalPickupZone[] = data?.data ?? [];

  const [showOverrides, setShowOverrides] = React.useState(false);
  const [customPeriod, setCustomPeriod] = React.useState<"Morning" | "Afternoon">("Morning");
  const [customTime, setCustomTime] = React.useState("");
  const [confirmDeleteKey, setConfirmDeleteKey] = React.useState<string | null>(null);
  const [draggedIndex, setDraggedIndex] = React.useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = React.useState<number | null>(null);
  const touchDragFromRef = React.useRef<number | null>(null);
  const pickupCardRefs = React.useRef<Map<number, HTMLDivElement>>(new Map());
  const autoAppliedRef = React.useRef(false);

  const incompleteCustomLocationNumbers = React.useMemo(
    () =>
      customPickupZones
        .map((z, idx) => (!z.zoneName || !z.zoneName.trim() ? idx + 1 : null))
        .filter((n): n is number => n !== null),
    [customPickupZones]
  );

  React.useEffect(() => {
    if (showValidationErrors && incompleteCustomLocationNumbers.length > 0) {
      setShowOverrides(true);
    }
  }, [showValidationErrors, incompleteCustomLocationNumbers.length]);

  const handleUpdateTransferSettings = (patch: Partial<PackageTransferSettings>) => {
    if (!onChangeTransferSettings) return;
    onChangeTransferSettings({
      ...transferSettings,
      ...patch,
    });
  };

  const renderNoTransferNeededCard = () =>
    onChangeTransferSettings ? (
      <div
        data-testid="no-transfer-needed-card"
        className="rounded-2xl border border-[#E5EAED] bg-white p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Navigation className="h-4 w-4 text-[#176779]" />
              <h3 className="text-sm font-bold text-[#18282A]">No Transfer Required</h3>
            </div>
            <p className="text-xs text-[#74818A]">
              Allow customers to select &ldquo;No Transfer Required — I&apos;ll arrange my own transportation&rdquo; at checkout with THB 0 transfer fee.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 rounded-xl border border-[#E5EAED] bg-[#F8FAFB] px-3 py-2 text-xs font-semibold text-[#18282A] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(transferSettings.allowNoTransferNeeded)}
              onChange={(e) =>
                handleUpdateTransferSettings({ allowNoTransferNeeded: e.target.checked })
              }
              data-testid="toggle-no-transfer-needed"
              className="h-4 w-4 rounded border-[#C9D6D8] accent-[#176779]"
            />
            <span>Enable No Transfer Required</span>
          </label>
        </div>
      </div>
    ) : null;

  if (isTourPackage && onChangeTourPackagePickup) {
    const tpPickup = tourPackagePickup ?? DEFAULT_TOUR_PACKAGE_PICKUP_CONFIG;
    const locations = tpPickup.locations?.length
      ? tpPickup.locations
      : DEFAULT_TOUR_PACKAGE_PICKUP_CONFIG.locations;

    const updateLocation = (index: number, patch: Partial<TourPackagePickupLocation>) => {
      const next = locations.map((loc, idx) => (idx === index ? { ...loc, ...patch } : loc));
      onChangeTourPackagePickup({ ...tpPickup, locations: next });
    };

    const addLocation = () => {
      onChangeTourPackagePickup({
        ...tpPickup,
        locations: [
          ...locations,
          { id: `loc-${Date.now()}`, location: "", pickupTime: "08:00 - 08:20" },
        ],
      });
    };

    const removeLocation = (id: string) => {
      if (locations.length <= 1) return;
      onChangeTourPackagePickup({
        ...tpPickup,
        locations: locations.filter((l) => l.id !== id),
      });
    };

    return (
      <section
        data-testid="section-tour-package-pickup"
        className="rounded-2xl border border-[#E5EAED] bg-white p-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#18282A]">
              Join Boat Tours Pick-up Time Schedule
            </h2>
            <p className="mt-0.5 text-xs text-[#74818A]">
              Configure pickup locations, pickup times, free transfer piers, and private van
              transfer pricing for this Tour Package.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addLocation}
            className="gap-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Location
          </Button>
        </div>

        {/* No Transfer Required Option */}
        {renderNoTransferNeededCard()}

        {/* Transfer Pricing */}
        <div className="rounded-xl border border-[#E5EAED] bg-[#FAFCFD] p-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
              Free Transfer Piers (comma-separated)
            </label>
            <Input
              value={(tpPickup.freeTransferPiers ?? []).join(", ")}
              onChange={(e) =>
                onChangeTourPackagePickup({
                  ...tpPickup,
                  locations,
                  freeTransferPiers: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
              Private Transfer (THB / van)
            </label>
            <Input
              type="number"
              min={0}
              value={tpPickup.privateTransferPrice ?? 1500}
              onChange={(e) =>
                onChangeTourPackagePickup({
                  ...tpPickup,
                  locations,
                  privateTransferPrice: Math.max(0, Number(e.target.value) || 0),
                })
              }
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
              Private Van Max Passengers
            </label>
            <Input
              type="number"
              min={1}
              value={tpPickup.privateTransferMaxPassengers ?? 8}
              onChange={(e) =>
                onChangeTourPackagePickup({
                  ...tpPickup,
                  locations,
                  privateTransferMaxPassengers: Math.max(1, Number(e.target.value) || 8),
                })
              }
            />
          </div>
        </div>

        {/* 21 Pickup Locations & Times */}
        <div className="space-y-2">
          <div className="grid grid-cols-12 gap-2 px-2 text-[11px] font-semibold uppercase tracking-wide text-[#74818A]">
            <span className="col-span-6">Location</span>
            <span className="col-span-5">Pickup Time</span>
            <span className="col-span-1 text-right">Action</span>
          </div>
          {locations.map((loc, idx) => (
            <div key={loc.id} className="grid grid-cols-12 gap-2 items-center">
              <div className="col-span-6">
                <Input
                  value={loc.location}
                  onChange={(e) => updateLocation(idx, { location: e.target.value })}
                  placeholder="Location area"
                />
              </div>
              <div className="col-span-5">
                <Input
                  value={loc.pickupTime}
                  onChange={(e) => updateLocation(idx, { pickupTime: e.target.value })}
                  placeholder="e.g., 07:40 - 08:00"
                />
              </div>
              <div className="col-span-1 flex justify-end">
                {locations.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeLocation(loc.id)}
                    className="text-red-500 hover:text-red-700 p-1"
                    title="Remove location"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (isAquaThrill && onChangeAquaThrillConfig) {
    const aqua = aquaThrillConfig ?? DEFAULT_AQUATHRILL_CONFIG;
    const rules = aqua.transferRules?.length
      ? aqua.transferRules
      : DEFAULT_AQUATHRILL_CONFIG.transferRules;

    const updateRule = (index: number, patch: Partial<AquaThrillTransferRule>) => {
      const next = rules.map((r, idx) => (idx === index ? { ...r, ...patch } : r));
      onChangeAquaThrillConfig({ ...aqua, transferRules: next });
    };

    return (
      <section
        data-testid="section-aquathrill-transfers"
        className="rounded-2xl border border-[#E5EAED] bg-white p-6 space-y-5"
      >
        <div>
          <h2 className="text-base font-bold text-[#18282A]">
            AquaThrill Pickup &amp; Transfer Rules
          </h2>
          <p className="mt-0.5 text-xs text-[#74818A]">
            1-hour and 2-hour durations default to self-transfer to the pier. Configure
            complimentary, per-person, and per-vehicle transfer areas for hotel-transfer durations.
          </p>
        </div>

        {renderNoTransferNeededCard()}

        <div className="space-y-4">
          {rules.map((rule, idx) => (
            <div
              key={rule.id}
              className="rounded-xl border border-[#E5EAED] bg-[#FAFCFD] p-4 space-y-3"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                    Rule Label
                  </label>
                  <Input
                    value={rule.label}
                    onChange={(e) => updateRule(idx, { label: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                    Charge Type
                  </label>
                  <CustomSelect<AquaThrillTransferRule["chargeType"]>
                    id={`aquathrill-charge-type-${rule.id}`}
                    data-testid={`aquathrill-charge-type-${rule.id}`}
                    aria-label="Charge Type"
                    size="sm"
                    value={rule.chargeType}
                    onChange={(val) =>
                      updateRule(idx, {
                        chargeType: val,
                        amount: val === "COMPLIMENTARY" ? 0 : rule.amount,
                      })
                    }
                    options={[
                      { value: "COMPLIMENTARY", label: "Complimentary (THB 0)" },
                      { value: "PER_PERSON", label: "Per Person (THB / person)" },
                      { value: "PER_VEHICLE", label: "Private Vehicle (THB / vehicle)" },
                    ]}
                    className="w-full"
                    triggerClassName="h-9 w-full"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                    Surcharge Amount (THB)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    disabled={rule.chargeType === "COMPLIMENTARY"}
                    value={rule.chargeType === "COMPLIMENTARY" ? 0 : rule.amount}
                    onChange={(e) =>
                      updateRule(idx, { amount: Math.max(0, Number(e.target.value) || 0) })
                    }
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                  Areas (comma-separated)
                </label>
                <Input
                  value={rule.areas.join(", ")}
                  onChange={(e) =>
                    updateRule(idx, {
                      areas: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  const assignmentMap = React.useMemo(() => {
    const map = new Map<string, BuilderPickupAssignment>();
    assignments.forEach((a) => map.set(a.pickupZoneId, a));
    return map;
  }, [assignments]);

  // Auto-apply Standard Pickup Schedule once by default for Jet Ski only (never for ATV or Buggy)
  React.useEffect(() => {
    if (!isCustomVehiclePickup && !autoAppliedRef.current && globalZones.length > 0 && assignments.length === 0) {
      autoAppliedRef.current = true;
      onChange(
        globalZones.map((zone, idx) => ({
          pickupZoneId: zone.id,
          morningPickupTimeOverride: null,
          afternoonPickupTimeOverride: null,
          surchargeOverride: null,
          privateTransferChargeOverride: null,
          isActive: true,
          sortOrder: idx,
        }))
      );
    }
  }, [isCustomVehiclePickup, globalZones, assignments.length, onChange]);

  if (isCustomVehiclePickup && onChangeAtvPickupSchedule) {
    const DEFAULT_SIREY_PICKUP_SCHEDULE: AtvPickupScheduleConfig = {
      sessions: [
        { area: "Group 1", firstPickup: "08:00–08:15", secondPickup: "12:00–12:15", thirdPickup: "" },
        { area: "Group 2", firstPickup: "08:00–08:30", secondPickup: "12:00–12:30", thirdPickup: "" },
        { area: "Group 3", firstPickup: "08:15–08:30", secondPickup: "12:15–12:30", thirdPickup: "" },
        { area: "Group 4", firstPickup: "08:30–08:45", secondPickup: "12:30–12:45", thirdPickup: "" },
        { area: "Group 5", firstPickup: "08:45–09:00", secondPickup: "12:45–13:00", thirdPickup: "" },
        { area: "Group 6", firstPickup: "09:00–09:15", secondPickup: "13:00–13:15", thirdPickup: "" },
        { area: "Extra Areas", firstPickup: "07:45–08:00", secondPickup: "11:45–12:00", thirdPickup: "" },
      ],
      transferGroups: [
        {
          label: "Private Van (Max 10 people per van)",
          areas: [],
          chargeLabel: "THB 2,000–3,000",
          chargeMin: 2000,
          chargeMax: 3000,
          chargeUnit: "PRICE_RANGE",
        },
      ],
    };
    const schedule =
      atvPickupSchedule ??
      (isAtv
        ? DEFAULT_ATV_PICKUP_SCHEDULE
        : isSirey
          ? DEFAULT_SIREY_PICKUP_SCHEDULE
          : { sessions: [], transferGroups: [] });
    const updateSession = (idx: number, patch: Partial<AtvPickupSessionItem>) => {
      onChangeAtvPickupSchedule({
        ...schedule,
        sessions: schedule.sessions.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
      });
    };
    const addSession = () => {
      onChangeAtvPickupSchedule({
        ...schedule,
        sessions: [
          ...schedule.sessions,
          { area: "", firstPickup: "", secondPickup: "", thirdPickup: "" },
        ],
      });
    };
    const removeSession = (idx: number) => {
      onChangeAtvPickupSchedule({
        ...schedule,
        sessions: schedule.sessions.filter((_, i) => i !== idx),
      });
    };
    const updateTransferGroup = (idx: number, patch: Partial<AtvTransferZoneGroup>) => {
      onChangeAtvPickupSchedule({
        ...schedule,
        transferGroups: schedule.transferGroups.map((g, i) =>
          i === idx ? { ...g, ...patch } : g
        ),
      });
    };
    const addTransferGroup = () => {
      onChangeAtvPickupSchedule({
        ...schedule,
        transferGroups: [
          ...schedule.transferGroups,
          {
            label: "",
            areas: [],
            chargeLabel: "",
            chargeAmount: null,
            chargeUnit: "FIXED_AMOUNT",
          },
        ],
      });
    };
    const removeTransferGroup = (idx: number) => {
      onChangeAtvPickupSchedule({
        ...schedule,
        transferGroups: schedule.transferGroups.filter((_, i) => i !== idx),
      });
    };
    const moveTransferGroup = (idx: number, delta: -1 | 1) => {
      const target = idx + delta;
      if (target < 0 || target >= schedule.transferGroups.length) return;
      const copy = [...schedule.transferGroups];
      const tmp = copy[idx];
      copy[idx] = copy[target];
      copy[target] = tmp;
      onChangeAtvPickupSchedule({
        ...schedule,
        transferGroups: copy,
      });
    };

    // Detect duplicate / conflicting pickup areas across transfer tiers
    const areaCounts = new Map<string, string>();
    const duplicateAreas = new Set<string>();
    for (const group of schedule.transferGroups) {
      for (const area of group.areas) {
        const key = area.trim().toLowerCase();
        if (!key) continue;
        if (areaCounts.has(key)) {
          duplicateAreas.add(area.trim());
        } else {
          areaCounts.set(key, area.trim());
        }
      }
    }
    const conflictingAreas = Array.from(duplicateAreas);

    return (
      <div className="space-y-6" data-testid="section-atv-pickup">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-[#18282A]">
              {isBuggy
                ? "Buggy Pickup Schedule & Transfers"
                : isSirey
                  ? "Sirey Elephants Pickup Schedule & Transfers"
                  : "ATV Pickup Schedule & Transfers"}
            </h2>
            <p className="text-sm text-[#74818A]">
              {isBuggy
                ? "Configure Buggy-specific pickup areas, pickup times, and dynamic transfer charge tiers."
                : isSirey
                  ? "Configure Morning & Afternoon pickup time groups and Private Van transfer (THB 2,000–3,000, max 10 people/van). Own-transfer arrival: Morning before 09:00 AM, Afternoon before 01:00 PM."
                  : "Manage ATV-specific pickup sessions (First, Second, Third Pickup) and area transfer charges."}
            </p>
          </div>
          {isAtv && (
            <Button
              type="button"
              variant="outline"
              onClick={() => onChangeAtvPickupSchedule(DEFAULT_ATV_PICKUP_SCHEDULE)}
              data-testid="apply-atv-pickup-defaults"
              className="rounded-xl text-xs font-semibold cursor-pointer"
            >
              Reset to ATV Reference Schedule
            </Button>
          )}
        </div>

        {renderNoTransferNeededCard()}

        {/* Show Global Time Toggle */}
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-[#18282A]">Show Global Time</h3>
            <p className="text-xs text-[#717171] mt-0.5">
              Display both Phuket Local Time and Global Time (UTC) for every configured pickup session on the public tour page.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(showGlobalTime)}
              onChange={(e) => onChangeShowGlobalTime?.(e.target.checked)}
              data-testid="toggle-show-global-time"
              className="h-4 w-4 accent-[#176779] rounded border-[#D5DDE2]"
            />
            <span className="text-xs font-semibold text-[#18282A]">
              {showGlobalTime ? "ON" : "OFF"}
            </span>
          </label>
        </div>

        {/* 3-Session Pickup Table */}
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#18282A]">Pickup Sessions by Area</h3>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={addSession}
              className="rounded-lg text-xs cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Add Area
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5EAED] text-[#475569]">
                  <th className="py-2 pr-3 font-semibold">Pickup Area</th>
                  <th className="py-2 pr-3 font-semibold">First Pickup</th>
                  <th className="py-2 pr-3 font-semibold">Second Pickup</th>
                  <th className="py-2 pr-3 font-semibold">Third Pickup</th>
                  <th className="py-2 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {schedule.sessions.map((row, idx) => (
                  <tr key={idx}>
                    <td className="py-2 pr-3">
                      <Input
                        value={row.area}
                        onChange={(e) => updateSession(idx, { area: e.target.value })}
                        placeholder="e.g., Patong"
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <Input
                        value={row.firstPickup}
                        onChange={(e) => updateSession(idx, { firstPickup: e.target.value })}
                        placeholder="08:30 AM"
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <Input
                        value={row.secondPickup}
                        onChange={(e) => updateSession(idx, { secondPickup: e.target.value })}
                        placeholder="12:00 PM"
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <Input
                        value={row.thirdPickup}
                        onChange={(e) => updateSession(idx, { thirdPickup: e.target.value })}
                        placeholder="02:30 PM"
                      />
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={() => removeSession(idx)}
                        aria-label="Remove pickup area"
                        className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Dynamic Transfer Charges */}
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#18282A]">Transfer Charges</h3>
              <p className="text-xs text-[#74818A]">
                Add, edit, reorder, or remove as many transfer tiers as needed.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={addTransferGroup}
              data-testid="add-transfer-tier-button"
              className="rounded-lg text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Add Transfer Tier
            </Button>
          </div>

          {conflictingAreas.length > 0 && (
            <div
              data-testid="duplicate-transfer-area-warning"
              className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <span>
                <strong>Conflicting pickup areas detected:</strong> {conflictingAreas.join(", ")}. Each pickup area should belong to only one transfer tier so it is not charged twice.
              </span>
            </div>
          )}

          {schedule.transferGroups.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] p-6 text-center text-xs text-[#74818A]">
              No transfer charge tiers configured. Click &ldquo;Add Transfer Tier&rdquo; to add one.
            </div>
          ) : (
            <div className="space-y-4">
              {schedule.transferGroups.map((group, idx) => (
                <div
                  key={group.id ?? `tier-${idx}`}
                  data-testid={`transfer-tier-${idx}`}
                  className="rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#18282A]">
                      Tier {idx + 1}: {group.label.trim() || "Untitled Transfer Tier"}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveTransferGroup(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move transfer tier up"
                        className="rounded-lg border border-[#E5EAED] bg-white p-1 text-[#475569] hover:bg-[#F1F5F9] disabled:opacity-40 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveTransferGroup(idx, 1)}
                        disabled={idx === schedule.transferGroups.length - 1}
                        aria-label="Move transfer tier down"
                        className="rounded-lg border border-[#E5EAED] bg-white p-1 text-[#475569] hover:bg-[#F1F5F9] disabled:opacity-40 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTransferGroup(idx)}
                        aria-label="Delete transfer tier"
                        data-testid={`remove-transfer-tier-${idx}`}
                        className="rounded-lg border border-red-200 bg-white p-1 text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-[#475569]">
                        Transfer Tier Name
                      </label>
                      <Input
                        value={group.label}
                        onChange={(e) => updateTransferGroup(idx, { label: e.target.value })}
                        placeholder="e.g., Included transfer, Airport Zone"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-[#475569]">
                        Charge Type
                      </label>
                      <CustomSelect
                        size="sm"
                        aria-label="Charge Type"
                        data-testid={`transfer-tier-charge-type-${idx}`}
                        value={
                          group.chargeUnit === "PER_PERSON" ? "FIXED_AMOUNT" : group.chargeUnit
                        }
                        options={[
                          { value: "INCLUDED", label: "Included / Free" },
                          { value: "FIXED_AMOUNT", label: "Fixed Amount" },
                          { value: "PER_VAN", label: "Per Van" },
                          { value: "PRICE_RANGE", label: "Price Range" },
                        ]}
                        onChange={(nextVal) =>
                          updateTransferGroup(idx, {
                            chargeUnit: nextVal as AtvTransferZoneGroup["chargeUnit"],
                            ...(nextVal === "INCLUDED"
                              ? { chargeLabel: "Included", chargeAmount: 0 }
                              : {}),
                          })
                        }
                        triggerClassName="h-9 bg-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-[#475569]">
                        Charge Amount / Display Rate
                      </label>
                      <Input
                        value={group.chargeLabel}
                        onChange={(e) => updateTransferGroup(idx, { chargeLabel: e.target.value })}
                        placeholder="e.g., Included, THB 300, or THB 1,500–2,000 per van"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-[#475569]">
                      Pickup Areas (comma-separated)
                    </label>
                    <Input
                      value={group.areas.join(", ")}
                      onChange={(e) =>
                        updateTransferGroup(idx, {
                          areas: e.target.value
                            .split(",")
                            .map((a) => a.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="e.g., Patong, Kata, Karon, or any new area name"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  const isStandardScheduleActive =
    globalZones.length > 0 &&
    globalZones.every((z) => assignmentMap.has(z.id));

  const handleToggleStandardSchedule = () => {
    if (isStandardScheduleActive) {
      onChange([]);
    } else {
      onChange(
        globalZones.map((zone, idx) => {
          const existing = assignmentMap.get(zone.id);
          return (
            existing ?? {
              pickupZoneId: zone.id,
              morningPickupTimeOverride: null,
              afternoonPickupTimeOverride: null,
              surchargeOverride: null,
              privateTransferChargeOverride: null,
              isActive: true,
              sortOrder: idx,
            }
          );
        })
      );
    }
  };

  const handleToggleZone = (zone: GlobalPickupZone) => {
    if (assignmentMap.has(zone.id)) {
      onChange(
        assignments
          .filter((a) => a.pickupZoneId !== zone.id)
          .map((a, idx) => ({ ...a, sortOrder: idx }))
      );
    } else {
      onChange([
        ...assignments,
        {
          pickupZoneId: zone.id,
          morningPickupTimeOverride: null,
          afternoonPickupTimeOverride: null,
          surchargeOverride: null,
          privateTransferChargeOverride: null,
          isActive: true,
          sortOrder: assignments.length,
        },
      ]);
    }
  };

  const handleUpdateOverride = (
    pickupZoneId: string,
    patch: Partial<BuilderPickupAssignment>
  ) => {
    onChange(
      assignments.map((a) =>
        a.pickupZoneId === pickupZoneId ? { ...a, ...patch } : a
      )
    );
  };

  const handleResetToDefaults = (pickupZoneId: string) => {
    handleUpdateOverride(pickupZoneId, {
      morningPickupTimeOverride: null,
      afternoonPickupTimeOverride: null,
      surchargeOverride: null,
      privateTransferChargeOverride: null,
    });
    if (onChangePickupAssignmentExtras && pickupAssignmentExtras[pickupZoneId]) {
      const nextExtras = { ...pickupAssignmentExtras };
      delete nextExtras[pickupZoneId];
      onChangePickupAssignmentExtras(nextExtras);
    }
  };

  const handleUpdateAssignmentExtra = (
    pickupZoneId: string,
    patch: Partial<PickupAssignmentExtra>
  ) => {
    if (!onChangePickupAssignmentExtras) return;
    const current = pickupAssignmentExtras[pickupZoneId] ?? {};
    onChangePickupAssignmentExtras({
      ...pickupAssignmentExtras,
      [pickupZoneId]: { ...current, ...patch },
    });
  };

  const getEffectiveTransferType = (
    zone: GlobalPickupZone,
    assigned?: BuilderPickupAssignment
  ): PickupTransferType => {
    const extra = pickupAssignmentExtras[zone.id];
    if (extra?.transferType) return extra.transferType;
    const effectiveSurcharge =
      assigned?.surchargeOverride !== null && assigned?.surchargeOverride !== undefined
        ? Number(assigned.surchargeOverride)
        : Number(zone.surchargeAmount ?? zone.surcharge ?? 0);
    if (effectiveSurcharge > 0) return "PAID";
    return "FREE";
  };

  const handleChangeSharedTransferType = (
    zone: GlobalPickupZone,
    nextType: PickupTransferType
  ) => {
    handleUpdateAssignmentExtra(zone.id, { transferType: nextType });
    if (nextType === "FREE") {
      handleUpdateOverride(zone.id, {
        surchargeOverride: 0,
        privateTransferChargeOverride: null,
      });
    } else if (nextType === "PAID") {
      const currentAssigned = assignmentMap.get(zone.id);
      const existing =
        currentAssigned?.surchargeOverride && currentAssigned.surchargeOverride > 0
          ? currentAssigned.surchargeOverride
          : Number(zone.surchargeAmount ?? zone.surcharge ?? 0);
      handleUpdateOverride(zone.id, {
        surchargeOverride: existing > 0 ? existing : 300,
      });
    } else if (nextType === "PRIVATE") {
      const currentAssigned = assignmentMap.get(zone.id);
      const existingPrivate =
        currentAssigned?.privateTransferChargeOverride &&
        currentAssigned.privateTransferChargeOverride > 0
          ? currentAssigned.privateTransferChargeOverride
          : Number(zone.privateTransferCharge ?? zone.privateTransferPrice ?? 0);
      handleUpdateOverride(zone.id, {
        surchargeOverride: 0,
        privateTransferChargeOverride: existingPrivate > 0 ? existingPrivate : 1600,
      });
    }
  };

  const formatEffectiveTransferLabel = (
    zone: GlobalPickupZone,
    assigned?: BuilderPickupAssignment
  ) => {
    const tType = getEffectiveTransferType(zone, assigned);
    if (tType === "FREE") return "Free";
    if (tType === "PRIVATE") {
      const priv =
        assigned?.privateTransferChargeOverride !== null &&
        assigned?.privateTransferChargeOverride !== undefined
          ? Number(assigned.privateTransferChargeOverride)
          : Number(zone.privateTransferCharge ?? zone.privateTransferPrice ?? 0);
      return priv > 0 ? `Private: ${priv.toLocaleString()} THB` : "Private (Set Price)";
    }
    const surcharge =
      assigned?.surchargeOverride !== null && assigned?.surchargeOverride !== undefined
        ? Number(assigned.surchargeOverride)
        : Number(zone.surchargeAmount ?? zone.surcharge ?? 0);
    return surcharge > 0 ? `${surcharge.toLocaleString()} THB` : "Paid (Set Price)";
  };

  const removedGlobalIdSet = React.useMemo(
    () => new Set(removedGlobalZoneIds),
    [removedGlobalZoneIds]
  );

  const visibleGlobalZones = React.useMemo(
    () => globalZones.filter((z) => !removedGlobalIdSet.has(z.id)),
    [globalZones, removedGlobalIdSet]
  );

  type UnifiedPickupItem =
    | {
        kind: "custom";
        key: string;
        customIdx: number;
        zone: BuilderCustomPickupZone;
        sortOrder: number;
        fallbackOrder: number;
      }
    | {
        kind: "standard";
        key: string;
        zone: GlobalPickupZone;
        assignment?: BuilderPickupAssignment;
        sortOrder: number;
        fallbackOrder: number;
      };

  const orderedPickupItems = React.useMemo<UnifiedPickupItem[]>(() => {
    const customItems: UnifiedPickupItem[] = customPickupZones.map((zone, idx) => ({
      kind: "custom",
      key: `custom:${zone.id ?? idx}`,
      customIdx: idx,
      zone,
      sortOrder: typeof zone.sortOrder === "number" ? zone.sortOrder : idx,
      fallbackOrder: idx,
    }));

    const standardItems: UnifiedPickupItem[] = visibleGlobalZones.map((zone, idx) => {
      const assignment = assignmentMap.get(zone.id);
      return {
        kind: "standard",
        key: `std:${zone.id}`,
        zone,
        assignment,
        sortOrder:
          assignment && typeof assignment.sortOrder === "number"
            ? assignment.sortOrder
            : 10000 + idx,
        fallbackOrder: 1000 + idx,
      };
    });

    return [...customItems, ...standardItems].sort(
      (a, b) => a.sortOrder - b.sortOrder || a.fallbackOrder - b.fallbackOrder
    );
  }, [customPickupZones, visibleGlobalZones, assignmentMap]);

  const handleReorderPickupItems = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= orderedPickupItems.length ||
      toIndex >= orderedPickupItems.length
    ) {
      return;
    }

    const nextItems = [...orderedPickupItems];
    const [moved] = nextItems.splice(fromIndex, 1);
    nextItems.splice(toIndex, 0, moved);

    const nextCustomZones: BuilderCustomPickupZone[] = [];
    const nextAssignments: BuilderPickupAssignment[] = [];
    const includedAssignmentIds = new Set<string>();

    nextItems.forEach((item, idx) => {
      if (item.kind === "custom") {
        nextCustomZones.push({
          ...item.zone,
          sortOrder: idx,
        });
      } else if (item.assignment) {
        includedAssignmentIds.add(item.assignment.pickupZoneId);
        nextAssignments.push({
          ...item.assignment,
          sortOrder: idx,
        });
      }
    });

    for (const a of assignments) {
      if (!includedAssignmentIds.has(a.pickupZoneId)) {
        nextAssignments.push({
          ...a,
          sortOrder: nextItems.length + nextAssignments.length,
        });
      }
    }

    onChange(nextAssignments);
    if (onChangeCustomPickupZones && customPickupZones.length > 0) {
      onChangeCustomPickupZones(nextCustomZones);
    }
  };

  const handleTouchDragStart = (index: number) => {
    touchDragFromRef.current = index;
    setDraggedIndex(index);
    setDragOverIndex(index);
  };

  const handleTouchDragMove = (e: React.TouchEvent) => {
    if (touchDragFromRef.current === null) return;
    const touch = e.touches[0];
    if (!touch) return;
    const clientY = touch.clientY;
    for (const [idx, el] of pickupCardRefs.current.entries()) {
      const rect = el.getBoundingClientRect();
      if (clientY >= rect.top && clientY <= rect.bottom) {
        if (dragOverIndex !== idx) {
          setDragOverIndex(idx);
        }
        break;
      }
    }
  };

  const handleTouchDragEnd = () => {
    const fromIdx = touchDragFromRef.current;
    const toIdx = dragOverIndex;
    touchDragFromRef.current = null;
    setDraggedIndex(null);
    setDragOverIndex(null);
    if (fromIdx !== null && toIdx !== null && fromIdx !== toIdx) {
      handleReorderPickupItems(fromIdx, toIdx);
    }
  };

  const handleDeleteStandardZone = (zoneId: string) => {
    onChange(
      assignments
        .filter((a) => a.pickupZoneId !== zoneId)
        .map((a, idx) => ({ ...a, sortOrder: idx }))
    );
    if (onChangeRemovedGlobalZoneIds && !removedGlobalIdSet.has(zoneId)) {
      onChangeRemovedGlobalZoneIds([...removedGlobalZoneIds, zoneId]);
    }
    setConfirmDeleteKey(null);
  };

  const handleRestoreRemovedStandardZones = () => {
    if (onChangeRemovedGlobalZoneIds) {
      onChangeRemovedGlobalZoneIds([]);
    }
  };

  const handleAddCustomPickupLocation = () => {
    if (!onChangeCustomPickupZones) return;
    setShowOverrides(true);
    const newDraft: BuilderCustomPickupZone = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      zoneName: "",
      morningPickupTime: "",
      afternoonPickupTime: "",
      transferType: "FREE",
      surchargeAmount: 0,
      hasPrivateTransfer: false,
      privateTransferCharge: null,
      surchargeUnit: "PER_BOOKING",
      currency: "THB",
      isActive: true,
      sortOrder: 0,
    };
    onChangeCustomPickupZones([
      newDraft,
      ...customPickupZones.map((z, i) => ({
        ...z,
        sortOrder: (typeof z.sortOrder === "number" ? z.sortOrder : i) + 1,
      })),
    ]);
    if (assignments.length > 0) {
      onChange(
        assignments.map((a, i) => ({
          ...a,
          sortOrder: (typeof a.sortOrder === "number" ? a.sortOrder : i) + 1,
        }))
      );
    }
  };

  const handleUpdateCustomZone = (
    idx: number,
    patch: Partial<BuilderCustomPickupZone>
  ) => {
    if (!onChangeCustomPickupZones) return;
    onChangeCustomPickupZones(
      customPickupZones.map((z, i) => (i === idx ? { ...z, ...patch } : z))
    );
  };

  const handleChangeCustomTransferType = (idx: number, nextType: PickupTransferType) => {
    const z = customPickupZones[idx];
    if (!z) return;
    if (nextType === "FREE") {
      handleUpdateCustomZone(idx, {
        transferType: "FREE",
        surchargeAmount: 0,
        hasPrivateTransfer: false,
        privateTransferCharge: null,
      });
    } else if (nextType === "PAID") {
      handleUpdateCustomZone(idx, {
        transferType: "PAID",
        surchargeAmount: z.surchargeAmount > 0 ? z.surchargeAmount : 300,
        hasPrivateTransfer: false,
      });
    } else {
      handleUpdateCustomZone(idx, {
        transferType: "PRIVATE",
        surchargeAmount: 0,
        hasPrivateTransfer: true,
        privateTransferCharge:
          z.privateTransferCharge && z.privateTransferCharge > 0
            ? z.privateTransferCharge
            : 1600,
      });
    }
  };

  const handleDeleteCustomZone = (idx: number) => {
    if (!onChangeCustomPickupZones) return;
    onChangeCustomPickupZones(
      customPickupZones
        .filter((_, i) => i !== idx)
        .map((z, i) => ({ ...z, sortOrder: i }))
    );
    setConfirmDeleteKey(null);
  };

  const formatCustomZoneTransferLabel = (zone: BuilderCustomPickupZone) => {
    if (zone.transferType === "FREE") return "Free";
    if (zone.transferType === "PRIVATE") {
      const priv = Number(zone.privateTransferCharge ?? 0);
      return priv > 0 ? `Private: ${priv.toLocaleString()} THB` : "Private (Set Price)";
    }
    const surcharge = Number(zone.surchargeAmount ?? 0);
    return surcharge > 0 ? `${surcharge.toLocaleString()} THB` : "Paid (Set Price)";
  };

  const handleAddCustomTime = () => {
    if (!onChangeTimeSlots || !customTime.trim()) return;
    onChangeTimeSlots([
      ...timeSlots,
      {
        name: `${customPeriod} Session`,
        departureTime: customTime.trim(),
        capacity: null,
        isActive: true,
        sortOrder: timeSlots.length,
      },
    ]);
    setCustomTime("");
  };

  const handleRemoveCustomTime = (idx: number) => {
    if (!onChangeTimeSlots) return;
    onChangeTimeSlots(
      timeSlots.filter((_, i) => i !== idx).map((s, i) => ({ ...s, sortOrder: i }))
    );
  };

  const formatSurcharge = (zone: GlobalPickupZone) => {
    const amount = Number(zone.surchargeAmount ?? zone.surcharge ?? 0);
    if (!amount || amount <= 0) return "Free";
    return `${amount.toLocaleString()} THB / Van`;
  };

  return (
    <div className="space-y-6" data-testid="section-pickup-transfers">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-[#18282A]">Pickup &amp; Transfers</h2>
        <p className="text-sm text-[#74818A]">
          Manage standard pickup locations, customize names, times, and transfer pricing for this package, add new locations, or enable No Transfer Required.
        </p>
      </div>

      {/* Important Pier Arrival Rules */}
      <div
        data-testid="pier-arrival-rules"
        className="rounded-2xl border border-[#176779]/25 bg-[#E8F6F8] p-4 flex items-start gap-3"
      >
        <Info className="h-4 w-4 text-[#176779] shrink-0 mt-0.5" />
        <div className="text-xs text-[#18282A] space-y-1">
          <p className="font-bold text-[#176779]">Important Pier Arrival Rules (Own Transfer)</p>
          <p>
            <strong>Morning Session:</strong> Guests arranging their own transfer must arrive at the pier before <strong>09:00 AM</strong>.
          </p>
          <p>
            <strong>Afternoon Session:</strong> Guests arranging their own transfer must arrive at the pier before <strong>01:00 PM</strong>.
          </p>
        </div>
      </div>

      {/* No Transfer Needed Option */}
      {renderNoTransferNeededCard()}

      {/* Standard Pickup Schedule (Unified Standard + Package Overrides + Custom Locations) */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-[#18282A]">Standard Pickup Schedule</h3>
              <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-semibold text-[#526069]">
                Shared Default ({visibleGlobalZones.length})
              </span>
              {customPickupZones.length > 0 && (
                <span className="rounded-full bg-[#E8F6F8] px-2 py-0.5 text-[10px] font-semibold text-[#176779]">
                  +{customPickupZones.length} Custom
                </span>
              )}
              {isStandardScheduleActive ? (
                <span
                  data-testid="standard-schedule-applied-badge"
                  className="inline-flex items-center gap-1 rounded-full bg-[#E8F6F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#176779]"
                >
                  <CheckCircle2 className="h-3 w-3" />
                  Applied
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleToggleStandardSchedule}
                  disabled={isLoading || visibleGlobalZones.length === 0}
                  data-testid="use-standard-schedule-button"
                  className="rounded-full bg-[#176779] px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-[#125261] cursor-pointer"
                >
                  Apply All ({visibleGlobalZones.length})
                </button>
              )}
            </div>
            <p className="text-xs text-[#74818A]">
              Edit any location name, pickup times, or transfer pricing for this package, or add new pickup locations directly inside Customize without affecting other packages.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {showOverrides && onChangeCustomPickupZones && (
              <Button
                type="button"
                onClick={handleAddCustomPickupLocation}
                data-testid="add-pickup-location-button"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#176779] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#125261] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Pickup Location</span>
              </Button>
            )}
            {(globalZones.length > 0 || customPickupZones.length > 0) && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowOverrides((prev) => !prev)}
                data-testid="customize-pickup-button"
                className="rounded-xl border-[#E5EAED] px-3 py-1.5 text-xs font-semibold text-[#176779] hover:bg-[#E8F6F8] cursor-pointer"
              >
                {showOverrides ? "Done" : "Customize"}
              </Button>
            )}
          </div>
        </div>

        {isLoading && (
          <p className="text-xs text-[#74818A]">Loading global pickup zones...</p>
        )}

        {isError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            Unable to load global pickup zones. Please refresh or try again.
          </div>
        )}

        {!isLoading && !isError && visibleGlobalZones.length === 0 && customPickupZones.length === 0 && (
          <div className="rounded-xl border border-dashed border-[#C9D6D8] bg-[#F8FAFB] p-6 text-center space-y-2">
            <p className="text-sm font-medium text-[#18282A]">No pickup locations configured for this package.</p>
            {removedGlobalZoneIds.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRestoreRemovedStandardZones}
                className="text-xs text-[#176779]"
              >
                Restore {removedGlobalZoneIds.length} Removed Standard Location(s)
              </Button>
            )}
          </div>
        )}

        {/* Compact Unified Timetable View (Shared Standard + Package Overrides + Custom Locations) */}
        {!isLoading && !isError && (visibleGlobalZones.length > 0 || customPickupZones.length > 0) && !showOverrides && (
          <div className="overflow-x-auto rounded-xl border border-[#E5EAED]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFB] text-[#74818A] border-b border-[#E5EAED]">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">Area</th>
                  <th className="px-3.5 py-2.5 font-semibold">Morning</th>
                  <th className="px-3.5 py-2.5 font-semibold">Afternoon</th>
                  <th className="px-3.5 py-2.5 font-semibold text-right">Transfer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {orderedPickupItems.map((item) => {
                  if (item.kind === "custom") {
                    const { zone, customIdx: idx } = item;
                    return (
                      <tr
                        key={item.key}
                        data-testid={`custom-summary-row-${idx}`}
                        className={zone.isActive ? "bg-[#F7FBFC]" : "bg-white opacity-70"}
                      >
                        <td className="px-3.5 py-2.5 font-medium text-[#18282A]">
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={zone.isActive}
                              onChange={(e) =>
                                handleUpdateCustomZone(idx, { isActive: e.target.checked })
                              }
                              className="h-3.5 w-3.5 rounded border-[#C9D6D8] accent-[#176779]"
                            />
                            <span>{zone.zoneName || "Untitled Location"}</span>
                            <span className="rounded-full bg-[#E8F6F8] px-1.5 py-0.5 text-[10px] font-semibold text-[#176779]">
                              Custom
                            </span>
                          </label>
                        </td>
                        <td className="px-3.5 py-2.5 text-[#18282A]">
                          {zone.morningPickupTime || "—"}
                        </td>
                        <td className="px-3.5 py-2.5 text-[#18282A]">
                          {zone.afternoonPickupTime || "—"}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-semibold text-[#176779]">
                          {formatCustomZoneTransferLabel(zone)}
                        </td>
                      </tr>
                    );
                  }
                  const { zone, assignment: assigned } = item;
                  const extra = pickupAssignmentExtras[zone.id];
                  const displayName = extra?.zoneNameOverride?.trim() || zone.zoneName;
                  const hasPackageOverride = Boolean(
                    assigned &&
                      (assigned.morningPickupTimeOverride ||
                        assigned.afternoonPickupTimeOverride ||
                        (assigned.surchargeOverride !== null && assigned.surchargeOverride !== undefined) ||
                        (assigned.privateTransferChargeOverride !== null && assigned.privateTransferChargeOverride !== undefined) ||
                        extra?.zoneNameOverride ||
                        extra?.transferType)
                  );
                  return (
                    <tr
                      key={item.key}
                      data-testid={`standard-summary-row-${zone.id}`}
                      className={assigned ? "bg-[#F7FBFC]" : "bg-white opacity-70"}
                    >
                      <td className="px-3.5 py-2.5 font-medium text-[#18282A]">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(assigned)}
                            onChange={() => handleToggleZone(zone)}
                            data-testid={`toggle-zone-${zone.id}`}
                            className="h-3.5 w-3.5 rounded border-[#C9D6D8] accent-[#176779]"
                          />
                          <span>{displayName}</span>
                          {hasPackageOverride && (
                            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                              Override
                            </span>
                          )}
                        </label>
                      </td>
                      <td className="px-3.5 py-2.5 text-[#18282A]">
                        {assigned?.morningPickupTimeOverride || zone.morningPickupTime || "—"}
                      </td>
                      <td className="px-3.5 py-2.5 text-[#18282A]">
                        {assigned?.afternoonPickupTimeOverride || zone.afternoonPickupTime || "—"}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-semibold text-[#176779]">
                        {formatEffectiveTransferLabel(zone, assigned)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Unified Customize Mode: Every Standard Location + Every Newly Added Custom Location */}
        {!isLoading && !isError && showOverrides && (
          <div className="space-y-3" data-testid="standard-pickup-customize-list">
            {showValidationErrors && incompleteCustomLocationNumbers.length > 0 && (
              <div
                role="alert"
                data-testid="pickup-custom-validation-banner"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    Complete or remove incomplete custom pickup location(s) before saving:
                  </p>
                  <p className="mt-0.5">
                    {incompleteCustomLocationNumbers
                      .map((num) => `Custom Location #${num} requires a Location Name`)
                      .join(" · ")}
                  </p>
                </div>
              </div>
            )}

            {removedGlobalZoneIds.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2 text-xs text-amber-900">
                <span>
                  {removedGlobalZoneIds.length} standard location(s) removed from this package (global defaults unaffected).
                </span>
                <button
                  type="button"
                  onClick={handleRestoreRemovedStandardZones}
                  data-testid="restore-removed-zones-button"
                  className="font-semibold text-[#176779] hover:underline cursor-pointer"
                >
                  Restore All
                </button>
              </div>
            )}

            {/* Drag-and-drop hint */}
            {orderedPickupItems.length > 1 && (
              <p className="text-[11px] text-[#74818A] flex items-center gap-1.5">
                <GripVertical className="h-3.5 w-3.5 text-[#176779] shrink-0" />
                <span>Drag the handle on any pickup location card (or use Up/Down arrow keys) to arrange display order for this package.</span>
              </p>
            )}

            {/* Unified Drag-and-Drop Pickup Locations (Custom + Standard) */}
            {orderedPickupItems.map((item, orderedIdx) => {
              const isDragging = draggedIndex === orderedIdx;
              const isDragTarget =
                dragOverIndex === orderedIdx &&
                draggedIndex !== null &&
                draggedIndex !== orderedIdx;

              const dndContainerProps = {
                ref: (el: HTMLDivElement | null) => {
                  if (el) pickupCardRefs.current.set(orderedIdx, el);
                  else pickupCardRefs.current.delete(orderedIdx);
                },
                draggable: true,
                onDragStart: (e: React.DragEvent<HTMLDivElement>) => {
                  setDraggedIndex(orderedIdx);
                  setDragOverIndex(orderedIdx);
                  e.dataTransfer.effectAllowed = "move";
                  try {
                    e.dataTransfer.setData("text/plain", String(orderedIdx));
                  } catch {
                    // ignore in synthetic test environments
                  }
                },
                onDragOver: (e: React.DragEvent<HTMLDivElement>) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dragOverIndex !== orderedIdx) {
                    setDragOverIndex(orderedIdx);
                  }
                },
                onDragEnter: (e: React.DragEvent<HTMLDivElement>) => {
                  e.preventDefault();
                  if (dragOverIndex !== orderedIdx) {
                    setDragOverIndex(orderedIdx);
                  }
                },
                onDrop: (e: React.DragEvent<HTMLDivElement>) => {
                  e.preventDefault();
                  const fromIdx =
                    draggedIndex !== null
                      ? draggedIndex
                      : Number.parseInt(e.dataTransfer.getData("text/plain"), 10);
                  if (Number.isFinite(fromIdx) && fromIdx !== orderedIdx) {
                    handleReorderPickupItems(fromIdx, orderedIdx);
                  }
                  setDraggedIndex(null);
                  setDragOverIndex(null);
                },
                onDragEnd: () => {
                  setDraggedIndex(null);
                  setDragOverIndex(null);
                },
              };

              const dndVisualClass = isDragging
                ? "opacity-50 ring-2 ring-[#176779]/50 scale-[0.99]"
                : isDragTarget
                  ? "ring-2 ring-[#176779] border-[#176779] bg-[#E8F6F8]/50"
                  : "";

              const renderDragHandle = (label: string, testId: string) => (
                <button
                  type="button"
                  data-testid={testId}
                  aria-label={`Drag to reorder ${label}. Use Up or Down arrow keys to move.`}
                  title="Drag to reorder"
                  onTouchStart={() => handleTouchDragStart(orderedIdx)}
                  onTouchMove={handleTouchDragMove}
                  onTouchEnd={handleTouchDragEnd}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowUp" && orderedIdx > 0) {
                      e.preventDefault();
                      handleReorderPickupItems(orderedIdx, orderedIdx - 1);
                    } else if (e.key === "ArrowDown" && orderedIdx < orderedPickupItems.length - 1) {
                      e.preventDefault();
                      handleReorderPickupItems(orderedIdx, orderedIdx + 1);
                    }
                  }}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-transparent text-[#74818A] hover:border-[#C9D6D8] hover:bg-white hover:text-[#176779] focus:outline-none focus:ring-2 focus:ring-[#176779]/40 cursor-grab active:cursor-grabbing touch-none"
                >
                  <GripVertical className="h-4 w-4" />
                </button>
              );

              if (item.kind === "custom") {
                const { zone, customIdx: idx } = item;
                const zoneKey = item.key;
                const isConfirmingDelete = confirmDeleteKey === zoneKey;
                const isMissingName = !zone.zoneName || !zone.zoneName.trim();
                const isUnsavedEmptyDraft =
                  isMissingName && (!zone.id || zone.id.startsWith("custom-"));
                const hasNameError = showValidationErrors && isMissingName;
                return (
                  <div
                    key={zoneKey}
                    {...dndContainerProps}
                    data-testid={`custom-pickup-zone-${idx}`}
                    data-pickup-item-key={zoneKey}
                    className={`rounded-xl border p-4 space-y-3 transition-all ${
                      hasNameError
                        ? "border-red-300 bg-red-50/40"
                        : zone.isActive
                          ? "border-[#176779]/40 bg-[#F7FBFC]"
                          : "border-[#E5EAED] bg-white opacity-75"
                    } ${dndVisualClass}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {renderDragHandle(
                          zone.zoneName || `New Pickup Location #${idx + 1}`,
                          `pickup-drag-handle-custom-${idx}`
                        )}
                        <label className="flex items-center gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={zone.isActive}
                            onChange={(e) =>
                              handleUpdateCustomZone(idx, { isActive: e.target.checked })
                            }
                            data-testid={`custom-zone-active-${idx}`}
                            className="h-4 w-4 rounded border-[#C9D6D8] accent-[#176779]"
                          />
                          <span className="text-sm font-semibold text-[#18282A]">
                            {zone.zoneName || `New Pickup Location #${idx + 1}`}
                          </span>
                          <span className="rounded-full bg-[#E8F6F8] px-2 py-0.5 text-[10px] font-semibold text-[#176779]">
                            {isUnsavedEmptyDraft ? "Unsaved Draft" : "Custom (This Package)"}
                          </span>
                        </label>
                      </div>

                    {isUnsavedEmptyDraft ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomZone(idx)}
                        data-testid={`delete-custom-zone-${idx}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Remove Draft</span>
                      </button>
                    ) : isConfirmingDelete ? (
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold text-red-700">Delete location?</span>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleDeleteCustomZone(idx)}
                          data-testid={`confirm-delete-custom-zone-${idx}`}
                          className="h-7 rounded-lg bg-red-600 px-2.5 text-[11px] font-semibold text-white hover:bg-red-700 cursor-pointer"
                        >
                          Confirm
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="h-7 rounded-lg px-2.5 text-[11px] cursor-pointer"
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(zoneKey)}
                        data-testid={`delete-custom-zone-${idx}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 border-t border-[#E3ECEF] pt-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-[#526069]">
                        Location Name *
                      </label>
                      <Input
                        value={zone.zoneName}
                        onChange={(e) =>
                          handleUpdateCustomZone(idx, { zoneName: e.target.value })
                        }
                        placeholder="e.g., Boat Lagoon Marina"
                        error={hasNameError}
                        data-testid={`custom-zone-name-${idx}`}
                      />
                      {hasNameError ? (
                        <p
                          data-testid={`custom-zone-name-error-${idx}`}
                          className="text-[11px] font-medium text-red-600"
                        >
                          Custom Location #{idx + 1}: Location Name is required.
                        </p>
                      ) : isMissingName ? (
                        <p className="text-[11px] text-[#74818A]">
                          Enter a location name to save this location, or click Remove Draft.
                        </p>
                      ) : null}
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-[#526069]">
                        Morning Pickup Time
                      </label>
                      <Input
                        value={zone.morningPickupTime ?? ""}
                        onChange={(e) =>
                          handleUpdateCustomZone(idx, { morningPickupTime: e.target.value })
                        }
                        placeholder="e.g., 08:15 AM"
                        data-testid={`custom-zone-am-${idx}`}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-[#526069]">
                        Afternoon Pickup Time
                      </label>
                      <Input
                        value={zone.afternoonPickupTime ?? ""}
                        onChange={(e) =>
                          handleUpdateCustomZone(idx, { afternoonPickupTime: e.target.value })
                        }
                        placeholder="e.g., 12:15 PM"
                        data-testid={`custom-zone-pm-${idx}`}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-[#526069]">
                        Transfer Type
                      </label>
                      <select
                        value={zone.transferType}
                        onChange={(e) =>
                          handleChangeCustomTransferType(idx, e.target.value as PickupTransferType)
                        }
                        data-testid={`custom-zone-transfer-type-${idx}`}
                        className="h-9 w-full rounded-md border border-[#E5EAED] bg-white px-2.5 text-xs font-medium text-[#18282A] focus:outline-none focus:ring-2 focus:ring-[#176779]/25"
                      >
                        <option value="FREE">Free Transfer</option>
                        <option value="PAID">Paid Transfer</option>
                        <option value="PRIVATE">Private Transfer</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-[#526069]">
                        Transfer Surcharge (THB)
                      </label>
                      <Input
                        type="number"
                        min={0}
                        disabled={zone.transferType === "FREE" || zone.transferType === "PRIVATE"}
                        value={
                          zone.transferType === "FREE" || zone.transferType === "PRIVATE"
                            ? 0
                            : zone.surchargeAmount
                        }
                        onChange={(e) =>
                          handleUpdateCustomZone(idx, {
                            surchargeAmount: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        data-testid={`custom-zone-surcharge-${idx}`}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-[#526069]">
                        Private Transfer Price (THB)
                      </label>
                      <Input
                        type="number"
                        min={0}
                        disabled={zone.transferType === "FREE"}
                        value={zone.transferType === "FREE" ? "" : (zone.privateTransferCharge ?? "")}
                        onChange={(e) => {
                          const val = e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0);
                          handleUpdateCustomZone(idx, {
                            privateTransferCharge: val,
                            hasPrivateTransfer:
                              zone.transferType === "PRIVATE" || Boolean(val && val > 0),
                          });
                        }}
                        placeholder={zone.transferType === "PRIVATE" ? "e.g., 1600" : "Optional upgrade"}
                        data-testid={`custom-zone-private-${idx}`}
                      />
                    </div>
                  </div>
                  </div>
                );
              }

              const { zone, assignment: assigned } = item;
              const extra = pickupAssignmentExtras[zone.id];
              const effectiveTransferType = getEffectiveTransferType(zone, assigned);
              const stdKey = item.key;
              const isConfirmingDelete = confirmDeleteKey === stdKey;
              const hasOverrides = Boolean(
                assigned &&
                  (assigned.morningPickupTimeOverride ||
                    assigned.afternoonPickupTimeOverride ||
                    (assigned.surchargeOverride !== null &&
                      assigned.surchargeOverride !== undefined) ||
                    (assigned.privateTransferChargeOverride !== null &&
                      assigned.privateTransferChargeOverride !== undefined) ||
                    extra?.zoneNameOverride ||
                    extra?.transferType)
              );

              return (
                <div
                  key={stdKey}
                  {...dndContainerProps}
                  data-testid={`pickup-zone-row-${zone.id}`}
                  data-pickup-item-key={stdKey}
                  className={`rounded-xl border p-4 transition-all ${
                    assigned
                      ? "border-[#176779]/40 bg-[#F7FBFC]"
                      : "border-[#E5EAED] bg-white"
                  } ${dndVisualClass}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      {renderDragHandle(
                        extra?.zoneNameOverride?.trim() || zone.zoneName,
                        `pickup-drag-handle-${zone.id}`
                      )}
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(assigned)}
                          onChange={() => handleToggleZone(zone)}
                          data-testid={`toggle-zone-${zone.id}`}
                          className="h-4 w-4 rounded border-[#C9D6D8] accent-[#176779]"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-[#18282A]">
                            <MapPin className="h-3.5 w-3.5 text-[#176779]" />
                            <span>{extra?.zoneNameOverride?.trim() || zone.zoneName}</span>
                            {hasOverrides ? (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                Package Override
                              </span>
                            ) : (
                              <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-semibold text-[#526069]">
                                Shared Default
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#74818A] mt-0.5">
                            Global defaults: AM {zone.morningPickupTime || "—"} · PM{" "}
                            {zone.afternoonPickupTime || "—"} · {formatSurcharge(zone)}
                          </p>
                        </div>
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {assigned && hasOverrides && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => handleResetToDefaults(zone.id)}
                          data-testid={`reset-zone-${zone.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#176779] border-[#C9D6D8] hover:bg-[#E8F6F8] cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Reset to Global Defaults</span>
                        </Button>
                      )}

                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-semibold text-red-700">Remove from package?</span>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleDeleteStandardZone(zone.id)}
                            data-testid={`confirm-delete-zone-${zone.id}`}
                            className="h-7 rounded-lg bg-red-600 px-2.5 text-[11px] font-semibold text-white hover:bg-red-700 cursor-pointer"
                          >
                            Confirm
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setConfirmDeleteKey(null)}
                            className="h-7 rounded-lg px-2.5 text-[11px] cursor-pointer"
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(stdKey)}
                          data-testid={`delete-zone-${zone.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {assigned && (
                    <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#E3ECEF] pt-3 sm:grid-cols-2 lg:grid-cols-3">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#526069]">
                          Location Name
                        </label>
                        <Input
                          value={extra?.zoneNameOverride ?? ""}
                          onChange={(e) =>
                            handleUpdateAssignmentExtra(zone.id, {
                              zoneNameOverride: e.target.value.trim() ? e.target.value : null,
                            })
                          }
                          placeholder={zone.zoneName}
                          data-testid={`override-name-${zone.id}`}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#526069]">
                          Morning Pickup Time
                        </label>
                        <Input
                          value={assigned.morningPickupTimeOverride ?? ""}
                          onChange={(e) =>
                            handleUpdateOverride(zone.id, {
                              morningPickupTimeOverride: e.target.value.trim()
                                ? e.target.value
                                : null,
                            })
                          }
                          placeholder={zone.morningPickupTime || "Use global default"}
                          data-testid={`override-am-${zone.id}`}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#526069]">
                          Afternoon Pickup Time
                        </label>
                        <Input
                          value={assigned.afternoonPickupTimeOverride ?? ""}
                          onChange={(e) =>
                            handleUpdateOverride(zone.id, {
                              afternoonPickupTimeOverride: e.target.value.trim()
                                ? e.target.value
                                : null,
                            })
                          }
                          placeholder={zone.afternoonPickupTime || "Use global default"}
                          data-testid={`override-pm-${zone.id}`}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#526069]">
                          Transfer Type
                        </label>
                        <select
                          value={effectiveTransferType}
                          onChange={(e) =>
                            handleChangeSharedTransferType(
                              zone,
                              e.target.value as PickupTransferType
                            )
                          }
                          data-testid={`override-transfer-type-${zone.id}`}
                          className="h-9 w-full rounded-md border border-[#E5EAED] bg-white px-2.5 text-xs font-medium text-[#18282A] focus:outline-none focus:ring-2 focus:ring-[#176779]/25"
                        >
                          <option value="FREE">Free Transfer</option>
                          <option value="PAID">Paid Transfer</option>
                          <option value="PRIVATE">Private Transfer</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#526069]">
                          Transfer Surcharge (THB)
                        </label>
                        <Input
                          type="number"
                          min={0}
                          disabled={effectiveTransferType === "FREE" || effectiveTransferType === "PRIVATE"}
                          value={
                            effectiveTransferType === "FREE" || effectiveTransferType === "PRIVATE"
                              ? 0
                              : (assigned.surchargeOverride ?? "")
                          }
                          onChange={(e) =>
                            handleUpdateOverride(zone.id, {
                              surchargeOverride:
                                e.target.value === "" ? null : Math.max(0, Number(e.target.value)),
                            })
                          }
                          placeholder={String(zone.surchargeAmount ?? zone.surcharge ?? 0)}
                          data-testid={`override-surcharge-${zone.id}`}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#526069]">
                          Private Transfer Price (THB)
                        </label>
                        <Input
                          type="number"
                          min={0}
                          disabled={effectiveTransferType === "FREE"}
                          value={
                            effectiveTransferType === "FREE"
                              ? ""
                              : (assigned.privateTransferChargeOverride ?? "")
                          }
                          onChange={(e) =>
                            handleUpdateOverride(zone.id, {
                              privateTransferChargeOverride:
                                e.target.value === "" ? null : Math.max(0, Number(e.target.value)),
                            })
                          }
                          placeholder={String(
                            zone.privateTransferCharge ?? zone.privateTransferPrice ?? 0
                          )}
                          data-testid={`override-private-${zone.id}`}
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Option 2 — Add Custom Pickup Times */}
      {onChangeTimeSlots && (
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-[#18282A]">
              Option 2 — Add Custom Pickup Times (Optional)
            </h3>
            <p className="text-xs text-[#74818A] mt-0.5">
              Add extra package-specific pickup/departure times without modifying the global standard schedule.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="flex rounded-xl border border-[#E5EAED] p-1 bg-[#F8FAFB] shrink-0">
              {(["Morning", "Afternoon"] as const).map((period) => (
                <button
                  key={period}
                  type="button"
                  onClick={() => setCustomPeriod(period)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    customPeriod === period
                      ? "bg-[#176779] text-white"
                      : "text-[#74818A] hover:text-[#18282A]"
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>

            <Input
              value={customTime}
              onChange={(e) => setCustomTime(e.target.value)}
              placeholder="e.g., 09:30 AM or 14:00"
              data-testid="custom-pickup-time-input"
              className="sm:max-w-xs"
            />

            <Button
              type="button"
              onClick={handleAddCustomTime}
              disabled={!customTime.trim()}
              data-testid="add-custom-pickup-time-button"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#176779] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125261] disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Custom Time</span>
            </Button>
          </div>

          {timeSlots.length > 0 && (
            <div className="space-y-2 pt-1">
              {timeSlots.map((slot, idx) => (
                <div
                  key={slot.id ?? `custom-slot-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E5EAED] bg-[#F8FAFB] px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2 text-[#18282A]">
                    <Clock className="h-3.5 w-3.5 text-[#176779]" />
                    <span className="font-semibold">{slot.name}</span>
                    <span className="text-[#74818A]">· {slot.departureTime}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveCustomTime(idx)}
                    aria-label={`Remove ${slot.name}`}
                    className="rounded-lg border border-red-200 bg-white p-1 text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
