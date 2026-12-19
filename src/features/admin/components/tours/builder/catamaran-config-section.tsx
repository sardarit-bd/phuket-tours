"use client";

import * as React from "react";
import { Plus, Trash2, AlertTriangle, Anchor, ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CustomSelect, type SelectOption } from "@/components/ui/custom-select";

const Label = ({
  children,
  className = "",
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) => (
  <label className={`block text-xs font-medium text-slate-700 mb-1 ${className}`} {...props}>
    {children}
  </label>
);
import type {
  CatamaranConfig,
  CatamaranPriceBasis,
  CatamaranProgramConfig,
  CatamaranDestinationConfig,
  CatamaranSeasonPeriodConfig,
  CatamaranFoodMenuOptionConfig,
  CatamaranOptionalServiceConfig,
} from "@/features/admin/types/product-builder";

export const DEFAULT_CATAMARAN_CONFIG: CatamaranConfig = {
  customerFacingPriceBasis: "UNCONFIRMED",
  departurePier: "Chalong Pier, Phuket",
  oneFoodSetPerTrip: true,
  foodMinPax: 10,
  vatApplicable: true,
  programs: [
    {
      id: "catamaran-morning",
      name: "Morning",
      durationLabel: "4 Hours",
      durationHours: 4,
      destinationIds: ["dest-coral-mun"],
      departureSchedules: ["08:00–12:00", "09:00–13:00"],
      includedGuests: 20,
      maxGuests: 50,
      recommendedSellingPrice: 25000,
      netSellingPrice: 20000,
      additionalGuestPrice: 1250,
      additionalGuestNetPrice: 1000,
      peakRecommendedSellingPrice: null,
      peakNetSellingPrice: null,
      peakAdditionalGuestPrice: null,
      peakAdditionalGuestNetPrice: null,
      peakAvailable: false,
      isActive: true,
      notes: "Unavailable during Peak Season (Dec 15 – Feb 28).",
    },
    {
      id: "catamaran-half-day",
      name: "Half-Day",
      durationLabel: "5 Hours",
      durationHours: 5,
      destinationIds: ["dest-coral-promthep", "dest-maiton"],
      departureSchedules: ["13:00–18:00", "14:00–19:00"],
      includedGuests: 25,
      maxGuests: 50,
      recommendedSellingPrice: 36250,
      netSellingPrice: 29000,
      additionalGuestPrice: 1000,
      additionalGuestNetPrice: 800,
      peakRecommendedSellingPrice: null,
      peakNetSellingPrice: null,
      peakAdditionalGuestPrice: null,
      peakAdditionalGuestNetPrice: null,
      peakAvailable: false,
      isActive: true,
      notes: "Unavailable during Peak Season (Dec 15 – Feb 28).",
    },
    {
      id: "catamaran-full-day",
      name: "Full-Day",
      durationLabel: "8 Hours",
      durationHours: 8,
      destinationIds: [
        "dest-coral-racha",
        "dest-coral-maiton",
        "dest-khai-maiton",
        "dest-coral-promthep",
      ],
      departureSchedules: ["10:00–18:00", "11:00–19:00"],
      includedGuests: 25,
      maxGuests: 50,
      recommendedSellingPrice: 46875,
      netSellingPrice: 37500,
      additionalGuestPrice: 1250,
      additionalGuestNetPrice: 1000,
      peakRecommendedSellingPrice: 56875,
      peakNetSellingPrice: 47500,
      peakAdditionalGuestPrice: 1250,
      peakAdditionalGuestNetPrice: 1000,
      peakAvailable: true,
      isActive: true,
    },
    {
      id: "catamaran-3-islands-phiphi",
      name: "3 Islands / Phi Phi",
      durationLabel: "10 Hours",
      durationHours: 10,
      destinationIds: ["dest-maiton-phiphi", "dest-phiphi", "dest-coral-racha-maiton"],
      departureSchedules: ["09:00–19:00"],
      includedGuests: 25,
      maxGuests: 50,
      recommendedSellingPrice: 68750,
      netSellingPrice: 55000,
      additionalGuestPrice: 1875,
      additionalGuestNetPrice: 1500,
      peakRecommendedSellingPrice: 78750,
      peakNetSellingPrice: 65000,
      peakAdditionalGuestPrice: 1875,
      peakAdditionalGuestNetPrice: 1500,
      peakAvailable: true,
      isActive: true,
    },
  ],
  destinations: [
    { id: "dest-coral-mun", name: "Coral Island / Mun Island", additionalPrice: 0, isActive: true },
    { id: "dest-coral-promthep", name: "Coral Island + Promthep Cape", additionalPrice: 0, isActive: true },
    { id: "dest-maiton", name: "Maiton Island", additionalPrice: 0, isActive: true },
    { id: "dest-coral-racha", name: "Coral + Racha", additionalPrice: 0, isActive: true },
    { id: "dest-coral-maiton", name: "Coral + Maiton", additionalPrice: 0, isActive: true },
    { id: "dest-khai-maiton", name: "Khai + Maiton", additionalPrice: 0, isActive: true },
    { id: "dest-maiton-phiphi", name: "Maiton + Phi Phi", additionalPrice: 0, isActive: true },
    { id: "dest-phiphi", name: "Phi Phi Islands", additionalPrice: 0, isActive: true },
    { id: "dest-coral-racha-maiton", name: "Coral + Racha + Maiton", additionalPrice: 0, isActive: true },
  ],
  seasonPeriods: [
    {
      id: "peak-dec-feb",
      name: "Peak Season (December 15 – February 28)",
      seasonType: "PEAK",
      startDate: "12-15",
      endDate: "02-28",
      isAvailable: true,
      notes: "Only Full-Day, 3 Islands, and Phi Phi programs are available during Peak Season.",
    },
  ],
  foodMenuOptions: [
    { id: "food-set-1", name: "Food Menu Set 1", pricingMode: "PER_GUEST", price: 250, minPax: 10, isActive: true },
    { id: "food-set-2", name: "Food Menu Set 2", pricingMode: "PER_GUEST", price: 350, minPax: 10, isActive: true },
    { id: "food-set-3", name: "Food Menu Set 3", pricingMode: "PER_GUEST", price: 550, minPax: 10, isActive: true },
    { id: "food-set-4", name: "Food Menu Set 4", pricingMode: "PER_GUEST", price: 690, minPax: 10, isActive: true },
  ],
  optionalServices: [
    {
      id: "svc-extra-cruising",
      name: "Extra cruising (return by 8 PM)",
      pricingMode: "PER_HOUR",
      price: 7000,
      isActive: true,
    },
    {
      id: "svc-marine-ac-5h",
      name: "Marine air-conditioning (5h)",
      pricingMode: "PER_BOOKING",
      price: 5000,
      isActive: true,
    },
    {
      id: "svc-marine-ac-8h",
      name: "Marine air-conditioning (8h)",
      pricingMode: "PER_BOOKING",
      price: 7500,
      isActive: true,
    },
    {
      id: "svc-marine-ac-10h",
      name: "Marine air-conditioning (10h)",
      pricingMode: "PER_BOOKING",
      price: 10000,
      isActive: true,
    },
    {
      id: "svc-dj-generator",
      name: "DJ/live music generator",
      pricingMode: "PER_BOOKING",
      price: 5000,
      isActive: true,
    },
    {
      id: "svc-tour-guide-20plus",
      name: "Tour guide (groups of 20+ from India or China)",
      pricingMode: "PER_BOOKING",
      price: 5000,
      isActive: true,
    },
  ],
  facilities: ["Departure from Chalong Pier, Phuket"],
  inclusions: [],
  exclusions: [
    "Island entry/admission fees, port fees and marina transfer tax are excluded.",
  ],
  termsAndConditions: [
    "Outside drinks and pre-cooked meals are allowed.",
    "Cooking onboard is prohibited.",
    "Island entry/admission fees, port fees and marina transfer tax are excluded.",
    "Intoxicated passengers may be refused boarding.",
    "Food menu minimum order: 10 pax, one set per trip, order at least 24 hours before departure, full payment after ordering.",
  ],
};

interface CatamaranConfigSectionProps {
  config?: CatamaranConfig;
  onChange: (next: CatamaranConfig) => void;
}

const parseLines = (text: string): string[] =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

type AccordionKey =
  | "programs"
  | "destinations"
  | "seasons"
  | "food"
  | "services"
  | "facilities";

function CollapsibleSection({
  sectionKey,
  title,
  subtitle,
  isOpen,
  onToggle,
  action,
  children,
}: {
  sectionKey: AccordionKey;
  title: string;
  subtitle?: string;
  isOpen: boolean;
  onToggle: () => void;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs"
      data-testid={`catamaran-accordion-${sectionKey}`}
    >
      <div className="flex items-center justify-between gap-2 bg-slate-50/80 px-4 py-3 border-b border-slate-100">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          className="flex flex-1 items-center gap-2 text-left"
        >
          {isOpen ? (
            <ChevronDown className="h-4 w-4 text-cyan-700 shrink-0" />
          ) : (
            <ChevronRight className="h-4 w-4 text-slate-500 shrink-0" />
          )}
          <div>
            <div className="text-sm font-semibold text-slate-900">{title}</div>
            {subtitle && <div className="text-xs text-slate-500">{subtitle}</div>}
          </div>
        </button>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {isOpen && <div className="p-4 space-y-4">{children}</div>}
    </div>
  );
}

export function CatamaranConfigSection({ config, onChange }: CatamaranConfigSectionProps) {
  const value: CatamaranConfig = config ?? DEFAULT_CATAMARAN_CONFIG;
  const [openSections, setOpenSections] = React.useState<Record<AccordionKey, boolean>>({
    programs: true,
    destinations: false,
    seasons: false,
    food: false,
    services: false,
    facilities: false,
  });

  const toggleSection = (key: AccordionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };
  const programs = value.programs ?? [];
  const destinations = value.destinations ?? [];
  const seasonPeriods = value.seasonPeriods ?? [];
  const foodMenuOptions = value.foodMenuOptions ?? [];
  const optionalServices = value.optionalServices ?? [];

  const update = (patch: Partial<CatamaranConfig>) => {
    onChange({ ...value, ...patch });
  };

  const updateProgram = (index: number, patch: Partial<CatamaranProgramConfig>) => {
    const next = programs.map((p, i) => (i === index ? { ...p, ...patch } : p));
    update({ programs: next });
  };

  const addProgram = () => {
    const id = `catamaran-program-${Date.now()}`;
    update({
      programs: [
        ...programs,
        {
          id,
          name: `Program ${programs.length + 1}`,
          durationLabel: "Full Day (8 Hours)",
          durationHours: 8,
          destinationIds: [],
          departureSchedules: ["08:30 - 16:30"],
          includedGuests: 8,
          maxGuests: 20,
          recommendedSellingPrice: null,
          netSellingPrice: null,
          additionalGuestPrice: 0,
          peakRecommendedSellingPrice: null,
          peakNetSellingPrice: null,
          peakAdditionalGuestPrice: null,
          isActive: true,
        },
      ],
    });
  };

  const removeProgram = (index: number) => {
    update({ programs: programs.filter((_, i) => i !== index) });
  };

  const addDestination = () => {
    const next: CatamaranDestinationConfig = {
      id: `catamaran-dest-${Date.now()}`,
      name: "",
      description: "",
      additionalPrice: 0,
      isActive: true,
    };
    update({ destinations: [...destinations, next] });
  };

  const addSeasonPeriod = () => {
    const next: CatamaranSeasonPeriodConfig = {
      id: `catamaran-season-${Date.now()}`,
      name: "Peak Season",
      seasonType: "PEAK",
      startDate: "12-15",
      endDate: "01-15",
      isAvailable: true,
    };
    update({ seasonPeriods: [...seasonPeriods, next] });
  };

  const addFoodOption = () => {
    const next: CatamaranFoodMenuOptionConfig = {
      id: `catamaran-food-${Date.now()}`,
      name: "",
      pricingMode: "INCLUDED",
      price: 0,
      isActive: true,
    };
    update({ foodMenuOptions: [...foodMenuOptions, next] });
  };

  const addOptionalService = () => {
    const next: CatamaranOptionalServiceConfig = {
      id: `catamaran-svc-${Date.now()}`,
      name: "",
      pricingMode: "PER_BOOKING",
      price: 0,
      isActive: true,
    };
    update({ optionalServices: [...optionalServices, next] });
  };

  const parseNullableNumber = (raw: string): number | null => {
    if (raw.trim() === "") return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  };

  return (
    <div className="space-y-6" data-testid="catamaran-config-section">
      {/* Header & Price Basis */}
      <div className="rounded-xl border border-cyan-200 bg-cyan-50/40 p-4 space-y-3">
        <div className="flex items-center gap-2 text-cyan-900 font-semibold">
          <Anchor className="h-5 w-5 text-cyan-700" />
          <span>Catamaran Charter &amp; Tour Configuration</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="catamaran-price-basis">Customer-Facing Price Basis</Label>
            <CustomSelect<CatamaranPriceBasis>
              id="catamaran-price-basis"
              value={value.customerFacingPriceBasis ?? "UNCONFIRMED"}
              onChange={(val) => update({ customerFacingPriceBasis: val })}
              options={
                [
                  { value: "UNCONFIRMED", label: "Unconfirmed (Pending Client Confirmation)" },
                  { value: "RECOMMENDED", label: "Recommended Selling Price" },
                  { value: "NET", label: "Net Selling Price" },
                ] as SelectOption<CatamaranPriceBasis>[]
              }
              usePortal
              aria-label="Customer-Facing Price Basis"
              data-testid="catamaran-price-basis-select"
            />
          </div>
          <div className="flex items-center gap-2 pt-6">
            <input
              id="catamaran-vat"
              type="checkbox"
              checked={value.vatApplicable !== false}
              onChange={(e) => update({ vatApplicable: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300"
            />
            <Label htmlFor="catamaran-vat">Apply VAT / Service Tax to Catamaran subtotal</Label>
          </div>
        </div>
        {(value.customerFacingPriceBasis ?? "UNCONFIRMED") === "UNCONFIRMED" && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            <span>
              Customer-facing price basis is currently <strong>UNCONFIRMED</strong>. Confirm whether
              Recommended Selling Price or Net Selling Price should be charged to customers before
              publishing.
            </span>
          </div>
        )}
      </div>

      {/* A. Tour Programs & Pricing (Expanded by default) */}
      <CollapsibleSection
        sectionKey="programs"
        title={`A. Tour Programs & Pricing (${programs.length})`}
        subtitle="Morning, Half-Day, Full-Day, 3 Islands / Phi Phi · Recommended, Net & Peak pricing"
        isOpen={openSections.programs}
        onToggle={() => toggleSection("programs")}
        action={
          <Button type="button" variant="outline" size="sm" onClick={addProgram}>
            <Plus className="h-4 w-4 mr-1" /> Add Program
          </Button>
        }
      >

        {programs.map((prog, idx) => (
          <div
            key={prog.id}
            className="rounded-xl border border-slate-200 bg-white p-4 space-y-4 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-cyan-700">
                Program #{idx + 1}
              </span>
              {programs.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeProgram(idx)}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <Label>Program Name</Label>
                <Input
                  value={prog.name}
                  onChange={(e) => updateProgram(idx, { name: e.target.value })}
                  placeholder="e.g. Half Day Coral Island"
                />
              </div>
              <div>
                <Label>Duration Label</Label>
                <Input
                  value={prog.durationLabel}
                  onChange={(e) => updateProgram(idx, { durationLabel: e.target.value })}
                  placeholder="e.g. 4 Hours / Full Day"
                />
              </div>
              <div>
                <Label>Departure Schedules (comma-separated)</Label>
                <Input
                  value={(prog.departureSchedules ?? []).join(", ")}
                  onChange={(e) =>
                    updateProgram(idx, {
                      departureSchedules: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="09:00 - 13:00, 14:00 - 18:00"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div>
                <Label>Included Guests</Label>
                <Input
                  type="number"
                  min={1}
                  value={prog.includedGuests}
                  onChange={(e) =>
                    updateProgram(idx, { includedGuests: Math.max(1, Number(e.target.value) || 1) })
                  }
                />
              </div>
              <div>
                <Label>Max Guests</Label>
                <Input
                  type="number"
                  min={prog.includedGuests}
                  value={prog.maxGuests}
                  onChange={(e) =>
                    updateProgram(idx, { maxGuests: Math.max(1, Number(e.target.value) || 1) })
                  }
                />
              </div>
              <div>
                <Label>Recommended Price (THB)</Label>
                <Input
                  type="number"
                  min={0}
                  value={prog.recommendedSellingPrice ?? ""}
                  onChange={(e) =>
                    updateProgram(idx, {
                      recommendedSellingPrice: parseNullableNumber(e.target.value),
                    })
                  }
                  placeholder="Unconfirmed"
                />
              </div>
              <div>
                <Label>Net Price (THB)</Label>
                <Input
                  type="number"
                  min={0}
                  value={prog.netSellingPrice ?? ""}
                  onChange={(e) =>
                    updateProgram(idx, {
                      netSellingPrice: parseNullableNumber(e.target.value),
                    })
                  }
                  placeholder="Unconfirmed"
                />
              </div>
              <div>
                <Label>Extra Guest Price (THB)</Label>
                <Input
                  type="number"
                  min={0}
                  value={prog.additionalGuestPrice}
                  onChange={(e) =>
                    updateProgram(idx, { additionalGuestPrice: Math.max(0, Number(e.target.value) || 0) })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 border-t border-slate-100 pt-3">
              <div>
                <Label className="text-xs text-slate-600">Peak Recommended Price (THB)</Label>
                <Input
                  type="number"
                  min={0}
                  value={prog.peakRecommendedSellingPrice ?? ""}
                  onChange={(e) =>
                    updateProgram(idx, {
                      peakRecommendedSellingPrice: parseNullableNumber(e.target.value),
                    })
                  }
                  placeholder="Same as Standard"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-600">Peak Net Price (THB)</Label>
                <Input
                  type="number"
                  min={0}
                  value={prog.peakNetSellingPrice ?? ""}
                  onChange={(e) =>
                    updateProgram(idx, {
                      peakNetSellingPrice: parseNullableNumber(e.target.value),
                    })
                  }
                  placeholder="Same as Standard"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-600">Peak Extra Guest Price (THB)</Label>
                <Input
                  type="number"
                  min={0}
                  value={prog.peakAdditionalGuestPrice ?? ""}
                  onChange={(e) =>
                    updateProgram(idx, {
                      peakAdditionalGuestPrice: parseNullableNumber(e.target.value),
                    })
                  }
                  placeholder="Same as Standard"
                />
              </div>
            </div>
          </div>
        ))}
      </CollapsibleSection>

      {/* B. Destinations & Departure Schedules */}
      <CollapsibleSection
        sectionKey="destinations"
        title={`B. Destinations & Departure Schedules (${destinations.length})`}
        subtitle={`Departure Point: ${value.departurePier || "Chalong Pier, Phuket"}`}
        isOpen={openSections.destinations}
        onToggle={() => toggleSection("destinations")}
        action={
          <Button type="button" variant="outline" size="sm" onClick={addDestination}>
            <Plus className="h-4 w-4 mr-1" /> Add Destination
          </Button>
        }
      >
        <div>
          <Label>Departure Pier / Location</Label>
          <Input
            value={value.departurePier ?? "Chalong Pier, Phuket"}
            onChange={(e) => update({ departurePier: e.target.value })}
            placeholder="Chalong Pier, Phuket"
          />
        </div>
        {destinations.map((dest, idx) => (
          <div key={dest.id} className="grid grid-cols-1 md:grid-cols-4 gap-2 items-end rounded-lg border p-3">
            <div className="md:col-span-2">
              <Label>Destination Name</Label>
              <Input
                value={dest.name}
                onChange={(e) =>
                  update({
                    destinations: destinations.map((d, i) =>
                      i === idx ? { ...d, name: e.target.value } : d
                    ),
                  })
                }
                placeholder="e.g. Coral Island / Phi Phi Islands"
              />
            </div>
            <div>
              <Label>Surcharge (THB)</Label>
              <Input
                type="number"
                min={0}
                value={dest.additionalPrice ?? 0}
                onChange={(e) =>
                  update({
                    destinations: destinations.map((d, i) =>
                      i === idx ? { ...d, additionalPrice: Math.max(0, Number(e.target.value) || 0) } : d
                    ),
                  })
                }
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-red-600"
              onClick={() => update({ destinations: destinations.filter((_, i) => i !== idx) })}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </CollapsibleSection>

      {/* C. Seasonal Pricing */}
      <CollapsibleSection
        sectionKey="seasons"
        title={`C. Seasonal Pricing (${seasonPeriods.length})`}
        subtitle="Peak Season: December 15 – February 28 (cross-year supported)"
        isOpen={openSections.seasons}
        onToggle={() => toggleSection("seasons")}
        action={
          <Button type="button" variant="outline" size="sm" onClick={addSeasonPeriod}>
            <Plus className="h-4 w-4 mr-1" /> Add Season Period
          </Button>
        }
      >
        {seasonPeriods.map((period, idx) => (
          <div key={period.id} className="grid grid-cols-2 md:grid-cols-5 gap-2 items-end rounded-lg border p-3">
            <div>
              <Label>Period Name</Label>
              <Input
                value={period.name}
                onChange={(e) =>
                  update({
                    seasonPeriods: seasonPeriods.map((p, i) =>
                      i === idx ? { ...p, name: e.target.value } : p
                    ),
                  })
                }
              />
            </div>
            <div>
              <Label>Season Type</Label>
              <CustomSelect<"STANDARD" | "PEAK">
                value={period.seasonType}
                onChange={(val) =>
                  update({
                    seasonPeriods: seasonPeriods.map((p, i) =>
                      i === idx ? { ...p, seasonType: val } : p
                    ),
                  })
                }
                options={[
                  { value: "STANDARD", label: "Standard" },
                  { value: "PEAK", label: "Peak Season" },
                ]}
                usePortal
                aria-label="Season Type"
              />
            </div>
            <div>
              <Label>Start (MM-DD or YYYY-MM-DD)</Label>
              <Input
                value={period.startDate}
                onChange={(e) =>
                  update({
                    seasonPeriods: seasonPeriods.map((p, i) =>
                      i === idx ? { ...p, startDate: e.target.value } : p
                    ),
                  })
                }
              />
            </div>
            <div>
              <Label>End (MM-DD or YYYY-MM-DD)</Label>
              <Input
                value={period.endDate}
                onChange={(e) =>
                  update({
                    seasonPeriods: seasonPeriods.map((p, i) =>
                      i === idx ? { ...p, endDate: e.target.value } : p
                    ),
                  })
                }
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-1 text-xs">
                <input
                  type="checkbox"
                  checked={period.isAvailable !== false}
                  onChange={(e) =>
                    update({
                      seasonPeriods: seasonPeriods.map((p, i) =>
                        i === idx ? { ...p, isAvailable: e.target.checked } : p
                      ),
                    })
                  }
                />
                Available
              </label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-red-600"
                onClick={() => update({ seasonPeriods: seasonPeriods.filter((_, i) => i !== idx) })}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </CollapsibleSection>

      {/* D. Food Menu */}
      <CollapsibleSection
        sectionKey="food"
        title={`D. Food Menu (${foodMenuOptions.length})`}
        subtitle="Min 10 pax · One set per trip · Order at least 24 hours before departure"
        isOpen={openSections.food}
        onToggle={() => toggleSection("food")}
        action={
          <Button type="button" variant="outline" size="sm" onClick={addFoodOption}>
            <Plus className="h-4 w-4 mr-1" /> Add Food Option
          </Button>
        }
      >
        {foodMenuOptions.map((food, idx) => (
          <div key={food.id} className="grid grid-cols-1 md:grid-cols-4 gap-2 items-end rounded-lg border p-3">
            <div>
              <Label>Menu Name</Label>
              <Input
                value={food.name}
                onChange={(e) =>
                  update({
                    foodMenuOptions: foodMenuOptions.map((f, i) =>
                      i === idx ? { ...f, name: e.target.value } : f
                    ),
                  })
                }
                placeholder="e.g. Thai Set Lunch / Seafood BBQ"
              />
            </div>
            <div>
              <Label>Pricing Mode</Label>
              <CustomSelect<"INCLUDED" | "PER_GUEST" | "PER_BOOKING">
                value={food.pricingMode}
                onChange={(val) =>
                  update({
                    foodMenuOptions: foodMenuOptions.map((f, i) =>
                      i === idx ? { ...f, pricingMode: val } : f
                    ),
                  })
                }
                options={[
                  { value: "INCLUDED", label: "Included" },
                  { value: "PER_GUEST", label: "Per Guest" },
                  { value: "PER_BOOKING", label: "Per Booking" },
                ]}
                usePortal
                aria-label="Food Pricing Mode"
              />
            </div>
            <div>
              <Label>Price (THB)</Label>
              <Input
                type="number"
                min={0}
                disabled={food.pricingMode === "INCLUDED"}
                value={food.pricingMode === "INCLUDED" ? 0 : food.price}
                onChange={(e) =>
                  update({
                    foodMenuOptions: foodMenuOptions.map((f, i) =>
                      i === idx ? { ...f, price: Math.max(0, Number(e.target.value) || 0) } : f
                    ),
                  })
                }
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-red-600"
              onClick={() => update({ foodMenuOptions: foodMenuOptions.filter((_, i) => i !== idx) })}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </CollapsibleSection>

      {/* E. Optional Services */}
      <CollapsibleSection
        sectionKey="services"
        title={`E. Optional Services (${optionalServices.length})`}
        subtitle="Extra cruising, Marine air-conditioning, DJ/live music generator, Tour guide"
        isOpen={openSections.services}
        onToggle={() => toggleSection("services")}
        action={
          <Button type="button" variant="outline" size="sm" onClick={addOptionalService}>
            <Plus className="h-4 w-4 mr-1" /> Add Onboard Service
          </Button>
        }
      >
        {optionalServices.map((svc, idx) => (
          <div key={svc.id} className="grid grid-cols-1 md:grid-cols-4 gap-2 items-end rounded-lg border p-3">
            <div>
              <Label>Service Name</Label>
              <Input
                value={svc.name}
                onChange={(e) =>
                  update({
                    optionalServices: optionalServices.map((s, i) =>
                      i === idx ? { ...s, name: e.target.value } : s
                    ),
                  })
                }
                placeholder="e.g. Seabob / Photographer / DJ"
              />
            </div>
            <div>
              <Label>Pricing Mode</Label>
              <CustomSelect<"PER_BOOKING" | "PER_GUEST" | "PER_HOUR">
                value={svc.pricingMode}
                onChange={(val) =>
                  update({
                    optionalServices: optionalServices.map((s, i) =>
                      i === idx ? { ...s, pricingMode: val } : s
                    ),
                  })
                }
                options={[
                  { value: "PER_BOOKING", label: "Per Booking" },
                  { value: "PER_GUEST", label: "Per Guest" },
                  { value: "PER_HOUR", label: "Per Hour" },
                ]}
                usePortal
                aria-label="Optional Service Pricing Mode"
              />
            </div>
            <div>
              <Label>Price (THB)</Label>
              <Input
                type="number"
                min={0}
                value={svc.price}
                onChange={(e) =>
                  update({
                    optionalServices: optionalServices.map((s, i) =>
                      i === idx ? { ...s, price: Math.max(0, Number(e.target.value) || 0) } : s
                    ),
                  })
                }
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-red-600"
              onClick={() => update({ optionalServices: optionalServices.filter((_, i) => i !== idx) })}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </CollapsibleSection>

      {/* F. Facilities & Terms */}
      <CollapsibleSection
        sectionKey="facilities"
        title="F. Facilities & Terms"
        subtitle="Onboard facilities, inclusions, exclusions, and terms & conditions"
        isOpen={openSections.facilities}
        onToggle={() => toggleSection("facilities")}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Onboard Facilities (one per line)</Label>
          <Textarea
            rows={4}
            value={(value.facilities ?? []).join("\n")}
            onChange={(e) => update({ facilities: parseLines(e.target.value) })}
            placeholder="Air-conditioned saloon&#10;Snorkeling gear&#10;Bluetooth sound system"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Inclusions (one per line)</Label>
          <Textarea
            rows={4}
            value={(value.inclusions ?? []).join("\n")}
            onChange={(e) => update({ inclusions: parseLines(e.target.value) })}
            placeholder="Captain &amp; Crew&#10;Drinking water &amp; soft drinks"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Exclusions (one per line)</Label>
          <Textarea
            rows={4}
            value={(value.exclusions ?? []).join("\n")}
            onChange={(e) => update({ exclusions: parseLines(e.target.value) })}
            placeholder="National park fees&#10;Gratuities"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Terms &amp; Conditions (one per line)</Label>
          <Textarea
            rows={4}
            value={(value.termsAndConditions ?? []).join("\n")}
            onChange={(e) => update({ termsAndConditions: parseLines(e.target.value) })}
            placeholder="Cancellation policy&#10;Weather rescheduling policy"
          />
        </div>
        </div>
      </CollapsibleSection>
    </div>
  );
}
