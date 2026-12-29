"use client";

import * as React from "react";
import {
  Package,
  Clock,
  MapPin,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  AlertCircle,
  Loader2,
  Info,
  DollarSign,
  Users,
  Anchor,
  HelpCircle,
  Car,
  Image as ImageIcon,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ErrorAlert } from "@/components/ui/alert";
import { formatDurationFromMinutes } from "@/features/tours/utils/duration-converter";
import {
  useGetAdminServicePackagesQuery,
  useCreateAdminServicePackageMutation,
  useUpdateAdminServicePackageMutation,
  useDeleteAdminServicePackageMutation,
  useGetAdminServiceTimeSlotsQuery,
  useCreateAdminServiceTimeSlotMutation,
  useUpdateAdminServiceTimeSlotMutation,
  useDeleteAdminServiceTimeSlotMutation,
  useGetAdminPickupZonesQuery,
  useCreateAdminPickupZoneMutation,
  useUpdateAdminPickupZoneMutation,
  useDeleteAdminPickupZoneMutation,
} from "../../../api/admin-api";
import type {
  PricingModelType,
  AdminServicePackage,
  CreateAdminServicePackageInput,
  AdminServiceTimeSlot,
  CreateAdminServiceTimeSlotInput,
  AdminPickupZone,
  CreateAdminPickupZoneInput,
  SurchargeUnit,
} from "../../../types/admin";

interface PackagesConfigTabProps {
  serviceId?: string | null;
  pricingType: PricingModelType;
  onPricingTypeChange: (type: PricingModelType) => void;
  operatorName?: string;
  onSaveDraft?: () => Promise<string | void>;
  isSavingDraft?: boolean;
}

/**
 * Structured schedule metadata serialized within description
 * for non-destructive backward compatibility with existing backend schema
 */
export interface StructuredZoneSchedule {
  morningPickupTime?: string;
  afternoonPickupTime?: string;
  hasPrivateTransfer?: boolean;
  privateTransferCharge?: number;
  morningPierArrival?: string;
  afternoonPierArrival?: string;
  notes?: string;
}

export function parseZoneDescription(rawDescription: string | null | undefined): {
  notes: string;
  schedule: StructuredZoneSchedule;
} {
  if (!rawDescription) {
    return {
      notes: "",
      schedule: {
        morningPickupTime: "",
        afternoonPickupTime: "",
        hasPrivateTransfer: false,
        privateTransferCharge: 0,
        morningPierArrival: "08:30 AM",
        afternoonPierArrival: "12:30 PM",
        notes: "",
      },
    };
  }

  try {
    const parsed = JSON.parse(rawDescription);
    if (parsed && typeof parsed === "object" && ("morningPickupTime" in parsed || "hasPrivateTransfer" in parsed || "notes" in parsed)) {
      return {
        notes: parsed.notes || "",
        schedule: {
          morningPickupTime: parsed.morningPickupTime || "",
          afternoonPickupTime: parsed.afternoonPickupTime || "",
          hasPrivateTransfer: Boolean(parsed.hasPrivateTransfer),
          privateTransferCharge: Number(parsed.privateTransferCharge || 0),
          morningPierArrival: parsed.morningPierArrival || "08:30 AM",
          afternoonPierArrival: parsed.afternoonPierArrival || "12:30 PM",
          notes: parsed.notes || "",
        },
      };
    }
  } catch {
    // If not JSON, it is a plain text description
  }

  return {
    notes: rawDescription,
    schedule: {
      morningPickupTime: "",
      afternoonPickupTime: "",
      hasPrivateTransfer: false,
      privateTransferCharge: 0,
      morningPierArrival: "08:30 AM",
      afternoonPierArrival: "12:30 PM",
      notes: rawDescription,
    },
  };
}

export function serializeZoneDescription(notes: string, schedule: StructuredZoneSchedule): string {
  return JSON.stringify({
    ...schedule,
    notes: notes.trim(),
  });
}

export function PackagesConfigTab({
  serviceId,
  pricingType,
  onPricingTypeChange,
  operatorName = "AquaThrill",
  onSaveDraft,
  isSavingDraft = false,
}: PackagesConfigTabProps) {
  // If serviceId is not present yet (newly creating tour before initial save)
  const isDraftNew = !serviceId;

  // Schedule Reference Lightbox state
  const [scheduleModalOpen, setScheduleModalOpen] = React.useState(false);

  // Packages API hooks
  const {
    data: packagesData,
    isLoading: isLoadingPackages,
    refetch: refetchPackages,
  } = useGetAdminServicePackagesQuery(serviceId || "", {
    skip: !serviceId,
  });
  const [createPackage, { isLoading: isCreatingPackage }] = useCreateAdminServicePackageMutation();
  const [updatePackage, { isLoading: isUpdatingPackage }] = useUpdateAdminServicePackageMutation();
  const [deletePackage, { isLoading: isDeletingPackage }] = useDeleteAdminServicePackageMutation();

  // Time Slots API hooks
  const {
    data: timeSlotsData,
    isLoading: isLoadingTimeSlots,
    refetch: refetchTimeSlots,
  } = useGetAdminServiceTimeSlotsQuery(serviceId || "", {
    skip: !serviceId,
  });
  const [createTimeSlot, { isLoading: isCreatingTimeSlot }] = useCreateAdminServiceTimeSlotMutation();
  const [updateTimeSlot, { isLoading: isUpdatingTimeSlot }] = useUpdateAdminServiceTimeSlotMutation();
  const [deleteTimeSlot, { isLoading: isDeletingTimeSlot }] = useDeleteAdminServiceTimeSlotMutation();

  // Pickup Zones API hooks
  const {
    data: pickupZonesData,
    isLoading: isLoadingPickupZones,
    refetch: refetchPickupZones,
  } = useGetAdminPickupZonesQuery(
    serviceId ? { serviceId } : undefined,
    { skip: !serviceId }
  );
  const [createPickupZone, { isLoading: isCreatingPickupZone }] = useCreateAdminPickupZoneMutation();
  const [updatePickupZone, { isLoading: isUpdatingPickupZone }] = useUpdateAdminPickupZoneMutation();
  const [deletePickupZone, { isLoading: isDeletingPickupZone }] = useDeleteAdminPickupZoneMutation();

  // Modals & form state: Packages
  const [packageModalOpen, setPackageModalOpen] = React.useState(false);
  const [editingPackage, setEditingPackage] = React.useState<AdminServicePackage | null>(null);
  const [packageFormData, setPackageFormData] = React.useState<{
    name: string;
    description: string;
    durationMinutes: number;
    boatSize: string;
    minPax: number;
    maxCapacity: number;
    sellingPrice: number;
    netPrice: number;
    netPriceChild: number | null;
    currency: string;
    isActive: boolean;
    sortOrder: number;
  }>({
    name: "",
    description: "",
    durationMinutes: 60,
    boatSize: "12 Ft",
    minPax: 1,
    maxCapacity: 2,
    sellingPrice: 3500,
    netPrice: 2800,
    netPriceChild: null,
    currency: "THB",
    isActive: true,
    sortOrder: 0,
  });
  const [packageFormError, setPackageFormError] = React.useState<string | null>(null);

  // Modals & form state: Time Slots
  const [slotModalOpen, setSlotModalOpen] = React.useState(false);
  const [editingSlot, setEditingSlot] = React.useState<AdminServiceTimeSlot | null>(null);
  const [slotFormData, setSlotFormData] = React.useState<{
    name: string;
    departureTime: string;
    capacity: number | "";
    isActive: boolean;
    sortOrder: number;
  }>({
    name: "Morning Session",
    departureTime: "09:00",
    capacity: "",
    isActive: true,
    sortOrder: 0,
  });
  const [slotFormError, setSlotFormError] = React.useState<string | null>(null);

  // Modals & form state: Pickup Zones (Enhanced for Official Schedule)
  const [zoneModalOpen, setZoneModalOpen] = React.useState(false);
  const [editingZone, setEditingZone] = React.useState<AdminPickupZone | null>(null);
  const [zoneFormData, setZoneFormData] = React.useState<{
    zoneName: string;
    notes: string;
    morningPickupTime: string;
    afternoonPickupTime: string;
    morningPierArrival: string;
    afternoonPierArrival: string;
    surchargeAmount: number;
    surchargeUnit: SurchargeUnit;
    hasPrivateTransfer: boolean;
    privateTransferCharge: number;
    currency: string;
    isActive: boolean;
    sortOrder: number;
  }>({
    zoneName: "",
    notes: "",
    morningPickupTime: "07:30",
    afternoonPickupTime: "12:30",
    morningPierArrival: "08:30 AM",
    afternoonPierArrival: "12:30 PM",
    surchargeAmount: 0,
    surchargeUnit: "PER_BOOKING",
    hasPrivateTransfer: false,
    privateTransferCharge: 1600,
    currency: "THB",
    isActive: true,
    sortOrder: 0,
  });
  const [zoneFormError, setZoneFormError] = React.useState<string | null>(null);

  // Delete confirmations
  const [deleteConfirmItem, setDeleteConfirmItem] = React.useState<{
    type: "package" | "slot" | "zone";
    id: string;
    title: string;
  } | null>(null);

  // Package Handlers
  const handleOpenAddPackage = () => {
    setEditingPackage(null);
    setPackageFormData({
      name: "",
      description: "",
      durationMinutes: 60,
      boatSize: "12 Ft",
      minPax: 1,
      maxCapacity: 2,
      sellingPrice: 3500,
      netPrice: 2800,
      netPriceChild: null,
      currency: "THB",
      isActive: true,
      sortOrder: (packagesData?.data?.length || 0),
    });
    setPackageFormError(null);
    setPackageModalOpen(true);
  };

  const handleOpenEditPackage = (pkg: AdminServicePackage) => {
    setEditingPackage(pkg);
    setPackageFormData({
      name: pkg.name,
      description: pkg.description || "",
      durationMinutes: pkg.durationMinutes,
      boatSize: pkg.boatSize,
      minPax: pkg.minPax,
      maxCapacity: pkg.maxCapacity,
      sellingPrice: pkg.sellingPrice,
      netPrice: pkg.netPrice,
      netPriceChild: pkg.netPriceChild ?? null,
      currency: pkg.currency,
      isActive: pkg.isActive,
      sortOrder: pkg.sortOrder,
    });
    setPackageFormError(null);
    setPackageModalOpen(true);
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceId) return;

    if (!packageFormData.name.trim()) {
      setPackageFormError("Package name is required.");
      return;
    }
    if (packageFormData.durationMinutes <= 0) {
      setPackageFormError("Duration must be greater than 0 minutes.");
      return;
    }
    if (!packageFormData.boatSize.trim()) {
      setPackageFormError("Boat size / variant name is required.");
      return;
    }
    if (packageFormData.minPax < 1) {
      setPackageFormError("Minimum passengers must be at least 1.");
      return;
    }
    if (packageFormData.maxCapacity < packageFormData.minPax) {
      setPackageFormError("Maximum capacity cannot be less than minimum passengers.");
      return;
    }
    if (
      packageFormData.sellingPrice < 0 ||
      packageFormData.netPrice < 0 ||
      (packageFormData.netPriceChild != null && packageFormData.netPriceChild < 0)
    ) {
      setPackageFormError("Prices cannot be negative.");
      return;
    }

    try {
      if (editingPackage) {
        await updatePackage({
          serviceId,
          packageId: editingPackage.id,
          name: packageFormData.name.trim(),
          description: packageFormData.description.trim() || undefined,
          durationMinutes: packageFormData.durationMinutes,
          boatSize: packageFormData.boatSize.trim(),
          minPax: packageFormData.minPax,
          maxCapacity: packageFormData.maxCapacity,
          sellingPrice: packageFormData.sellingPrice,
          netPrice: packageFormData.netPrice,
          netPriceChild: packageFormData.netPriceChild,
          currency: packageFormData.currency,
          isActive: packageFormData.isActive,
          sortOrder: packageFormData.sortOrder,
        }).unwrap();
      } else {
        await createPackage({
          serviceId,
          name: packageFormData.name.trim(),
          description: packageFormData.description.trim() || undefined,
          durationMinutes: packageFormData.durationMinutes,
          boatSize: packageFormData.boatSize.trim(),
          minPax: packageFormData.minPax,
          maxCapacity: packageFormData.maxCapacity,
          sellingPrice: packageFormData.sellingPrice,
          netPrice: packageFormData.netPrice,
          netPriceChild: packageFormData.netPriceChild,
          currency: packageFormData.currency,
          isActive: packageFormData.isActive,
          sortOrder: packageFormData.sortOrder,
        }).unwrap();
      }
      setPackageModalOpen(false);
    } catch (err: any) {
      setPackageFormError(err?.data?.message || err?.message || "Failed to save package.");
    }
  };

  const handleTogglePackageActive = async (pkg: AdminServicePackage) => {
    if (!serviceId) return;
    try {
      await updatePackage({
        serviceId,
        packageId: pkg.id,
        isActive: !pkg.isActive,
      }).unwrap();
    } catch (err) {
      console.error("Failed to toggle package active status", err);
    }
  };

  // Time Slot Handlers
  const handleOpenAddSlot = () => {
    setEditingSlot(null);
    setSlotFormData({
      name: "Morning Departure",
      departureTime: "09:00",
      capacity: "",
      isActive: true,
      sortOrder: (timeSlotsData?.data?.length || 0),
    });
    setSlotFormError(null);
    setSlotModalOpen(true);
  };

  const handleOpenEditSlot = (slot: AdminServiceTimeSlot) => {
    setEditingSlot(slot);
    setSlotFormData({
      name: slot.name,
      departureTime: slot.departureTime,
      capacity: slot.capacity ?? "",
      isActive: slot.isActive,
      sortOrder: slot.sortOrder,
    });
    setSlotFormError(null);
    setSlotModalOpen(true);
  };

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceId) return;

    if (!slotFormData.name.trim()) {
      setSlotFormError("Session name is required.");
      return;
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(slotFormData.departureTime)) {
      setSlotFormError("Departure time must be in HH:mm format (24-hour).");
      return;
    }

    try {
      if (editingSlot) {
        await updateTimeSlot({
          serviceId,
          slotId: editingSlot.id,
          name: slotFormData.name.trim(),
          departureTime: slotFormData.departureTime,
          capacity: slotFormData.capacity !== "" ? Number(slotFormData.capacity) : undefined,
          isActive: slotFormData.isActive,
          sortOrder: slotFormData.sortOrder,
        }).unwrap();
      } else {
        await createTimeSlot({
          serviceId,
          name: slotFormData.name.trim(),
          departureTime: slotFormData.departureTime,
          capacity: slotFormData.capacity !== "" ? Number(slotFormData.capacity) : undefined,
          isActive: slotFormData.isActive,
          sortOrder: slotFormData.sortOrder,
        }).unwrap();
      }
      setSlotModalOpen(false);
    } catch (err: any) {
      setSlotFormError(err?.data?.message || err?.message || "Failed to save departure time slot.");
    }
  };

  const handleToggleSlotActive = async (slot: AdminServiceTimeSlot) => {
    if (!serviceId) return;
    try {
      await updateTimeSlot({
        serviceId,
        slotId: slot.id,
        isActive: !slot.isActive,
      }).unwrap();
    } catch (err) {
      console.error("Failed to toggle time slot active status", err);
    }
  };

  // Pickup Zone Handlers
  const handleOpenAddZone = () => {
    setEditingZone(null);
    setZoneFormData({
      zoneName: "",
      notes: "",
      morningPickupTime: "07:30",
      afternoonPickupTime: "12:30",
      morningPierArrival: "08:30 AM",
      afternoonPierArrival: "12:30 PM",
      surchargeAmount: 0,
      surchargeUnit: "PER_BOOKING",
      hasPrivateTransfer: false,
      privateTransferCharge: 1600,
      currency: "THB",
      isActive: true,
      sortOrder: (pickupZonesData?.data?.length || 0),
    });
    setZoneFormError(null);
    setZoneModalOpen(true);
  };

  const handleOpenEditZone = (zone: AdminPickupZone) => {
    setEditingZone(zone);
    const { notes, schedule } = parseZoneDescription(zone.description);

    setZoneFormData({
      zoneName: zone.zoneName,
      notes: notes,
      morningPickupTime: zone.morningPickupTime || schedule.morningPickupTime || "07:30",
      afternoonPickupTime: zone.afternoonPickupTime || schedule.afternoonPickupTime || "12:30",
      morningPierArrival: zone.morningPierArrival || schedule.morningPierArrival || "08:30 AM",
      afternoonPierArrival: zone.afternoonPierArrival || schedule.afternoonPierArrival || "12:30 PM",
      surchargeAmount: zone.surchargeAmount,
      surchargeUnit: zone.surchargeUnit,
      hasPrivateTransfer: zone.hasPrivateTransfer !== undefined ? zone.hasPrivateTransfer : (schedule.hasPrivateTransfer ?? false),
      privateTransferCharge: zone.privateTransferCharge != null ? Number(zone.privateTransferCharge) : (schedule.privateTransferCharge ?? 1600),
      currency: zone.currency,
      isActive: zone.isActive,
      sortOrder: zone.sortOrder,
    });
    setZoneFormError(null);
    setZoneModalOpen(true);
  };

  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneFormData.zoneName.trim()) {
      setZoneFormError("Zone name is required (e.g. Patong, Kata, Rawai).");
      return;
    }
    if (zoneFormData.surchargeAmount < 0) {
      setZoneFormError("Surcharge amount cannot be negative.");
      return;
    }

    // Map UI surchargeUnit to schema enum if needed
    let backendUnit: SurchargeUnit = zoneFormData.surchargeUnit;
    if (backendUnit === "FREE" || backendUnit === "PER_VAN" || backendUnit === "PER_CAR") {
      backendUnit = "PER_BOOKING";
    }

    try {
      if (editingZone) {
        await updatePickupZone({
          zoneId: editingZone.id,
          serviceId: serviceId || undefined,
          zoneName: zoneFormData.zoneName.trim(),
          description: zoneFormData.notes.trim() || undefined,
          morningPickupTime: zoneFormData.morningPickupTime || undefined,
          afternoonPickupTime: zoneFormData.afternoonPickupTime || undefined,
          morningPierArrival: zoneFormData.morningPierArrival || undefined,
          afternoonPierArrival: zoneFormData.afternoonPierArrival || undefined,
          hasPrivateTransfer: zoneFormData.hasPrivateTransfer,
          privateTransferCharge: zoneFormData.hasPrivateTransfer ? zoneFormData.privateTransferCharge : undefined,
          surchargeAmount: zoneFormData.surchargeAmount,
          surchargeUnit: backendUnit,
          currency: zoneFormData.currency,
          isActive: zoneFormData.isActive,
          sortOrder: zoneFormData.sortOrder,
        }).unwrap();
      } else {
        await createPickupZone({
          serviceId: serviceId || undefined,
          operatorName: operatorName || undefined,
          zoneName: zoneFormData.zoneName.trim(),
          description: zoneFormData.notes.trim() || undefined,
          morningPickupTime: zoneFormData.morningPickupTime || undefined,
          afternoonPickupTime: zoneFormData.afternoonPickupTime || undefined,
          morningPierArrival: zoneFormData.morningPierArrival || undefined,
          afternoonPierArrival: zoneFormData.afternoonPierArrival || undefined,
          hasPrivateTransfer: zoneFormData.hasPrivateTransfer,
          privateTransferCharge: zoneFormData.hasPrivateTransfer ? zoneFormData.privateTransferCharge : undefined,
          surchargeAmount: zoneFormData.surchargeAmount,
          surchargeUnit: backendUnit,
          currency: zoneFormData.currency,
          isActive: zoneFormData.isActive,
          sortOrder: zoneFormData.sortOrder,
        }).unwrap();
      }
      setZoneModalOpen(false);
    } catch (err: any) {
      setZoneFormError(err?.data?.message || err?.message || "Failed to save pickup zone.");
    }
  };

  const handleToggleZoneActive = async (zone: AdminPickupZone) => {
    try {
      await updatePickupZone({
        zoneId: zone.id,
        serviceId: serviceId || undefined,
        isActive: !zone.isActive,
      }).unwrap();
    } catch (err) {
      console.error("Failed to toggle pickup zone status", err);
    }
  };

  // Delete Action Confirm
  const handleConfirmDelete = async () => {
    if (!deleteConfirmItem) return;

    try {
      if (deleteConfirmItem.type === "package" && serviceId) {
        await deletePackage({ serviceId, packageId: deleteConfirmItem.id }).unwrap();
      } else if (deleteConfirmItem.type === "slot" && serviceId) {
        await deleteTimeSlot({ serviceId, slotId: deleteConfirmItem.id }).unwrap();
      } else if (deleteConfirmItem.type === "zone") {
        await deletePickupZone({ zoneId: deleteConfirmItem.id, serviceId: serviceId || undefined }).unwrap();
      }
      setDeleteConfirmItem(null);
    } catch (err: any) {
      console.error("Delete failed", err);
    }
  };

  const packagesList = packagesData?.data || [];
  const timeSlotsList = timeSlotsData?.data || [];
  const pickupZonesList = pickupZonesData?.data || [];

  return (
    <div className="space-y-8" data-testid="packages-config-tab">
      {/* Draft Notification if tour not yet persisted */}
      {isDraftNew && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Info className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <p className="font-semibold text-amber-900">Initial Tour Save Required</p>
                <p className="mt-0.5 text-amber-700">
                  Save this tour as a draft first to enable configuring individual packages, departure sessions, and pickup surcharge zones.
                </p>
              </div>
            </div>
            {onSaveDraft && (
              <Button
                type="button"
                onClick={onSaveDraft}
                disabled={isSavingDraft}
                size="sm"
                className="bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shrink-0 self-start sm:self-center"
              >
                {isSavingDraft ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                ) : (
                  <Check className="h-3.5 w-3.5 mr-1.5" />
                )}
                Save Draft to Enable Packages
              </Button>
            )}
          </div>
        </div>
      )}

      {/* SECTION A: Pricing Model Selector */}
      <section className="rounded-2xl border border-[#E5EAED] bg-white p-5 shadow-2xs">
        <div className="flex items-center gap-2 mb-3">
          <DollarSign className="h-5 w-5 text-[#176779]" />
          <h3 className="text-sm font-bold text-[#18282A]">Pricing Model Architecture</h3>
        </div>
        <p className="text-xs text-[#74818A] mb-4">
          Choose whether this tour charges per person (individual passenger tiers) or per package (fixed vehicle/charter boat pricing regardless of group size within capacity).
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label
            className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
              pricingType === "PER_PACKAGE"
                ? "border-[#176779] bg-[#E8F8F5]/30 ring-1 ring-[#176779]"
                : "border-[#E5EAED] hover:border-slate-300 bg-white"
            }`}
          >
            <input
              type="radio"
              name="pricingType"
              value="PER_PACKAGE"
              checked={pricingType === "PER_PACKAGE"}
              onChange={() => onPricingTypeChange("PER_PACKAGE")}
              className="mt-0.5 text-[#176779] focus:ring-[#176779]"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#18282A]">Per Package (Charter / Boat Size)</span>
                <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium bg-[#176779]/10 text-[#176779]">
                  AquaThrill Default
                </span>
              </div>
              <p className="text-[11px] text-[#74818A] mt-1 leading-relaxed">
                Flat price for the entire package/boat regardless of individual passenger count (up to boat max capacity). Example: 12 Ft boat for 60 min at 3,500 THB.
              </p>
            </div>
          </label>

          <label
            className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
              pricingType === "PER_PERSON"
                ? "border-[#176779] bg-[#E8F8F5]/30 ring-1 ring-[#176779]"
                : "border-[#E5EAED] hover:border-slate-300 bg-white"
            }`}
          >
            <input
              type="radio"
              name="pricingType"
              value="PER_PERSON"
              checked={pricingType === "PER_PERSON"}
              onChange={() => onPricingTypeChange("PER_PERSON")}
              className="mt-0.5 text-[#176779] focus:ring-[#176779]"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#18282A]">Per Person (Standard Seat)</span>
                <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium bg-slate-100 text-slate-700">
                  Standard Tours
                </span>
              </div>
              <p className="text-[11px] text-[#74818A] mt-1 leading-relaxed">
                Price is charged per person based on Adult, Child, and Infant age tiers configured in the Pricing & Options tab.
              </p>
            </div>
          </label>
        </div>
      </section>

      {/* SECTION B: Bookable Tour Packages */}
      <section className="rounded-2xl border border-[#E5EAED] bg-white p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-[#176779]" />
              <h3 className="text-sm font-bold text-[#18282A]">Tour Packages & Boat Variants</h3>
            </div>
            <p className="text-xs text-[#74818A] mt-1">
              Configure bookable durations, boat sizes (12 Ft, 14 Ft, 17 Ft), selling prices, and net costs.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={handleOpenAddPackage}
            disabled={isDraftNew}
            className="bg-[#176779] text-white hover:bg-[#135564] text-xs font-semibold gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Package
          </Button>
        </div>

        {/* Packages Table */}
        {isLoadingPackages ? (
          <div className="flex items-center justify-center p-8 text-xs text-[#74818A]">
            <Loader2 className="h-4 w-4 animate-spin text-[#176779] mr-2" />
            Loading packages...
          </div>
        ) : packagesList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#DDE3E6] p-8 text-center bg-[#FAFCFC]">
            <Anchor className="h-8 w-8 text-[#A0ACB2] mx-auto mb-2 opacity-60" />
            <p className="text-xs font-semibold text-[#18282A]">No tour packages configured</p>
            <p className="text-[11px] text-[#74818A] mt-1">
              {isDraftNew
                ? "Save this tour first to start adding packages."
                : "Add duration and boat size variants (e.g., 60 min 12 Ft, 240 min 17 Ft) for customers to select."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#E5EAED]">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E5EAED] bg-[#FAFCFC] text-[11px] font-semibold text-[#74818A]">
                  <th className="py-2.5 px-3">Variant / Boat</th>
                  <th className="py-2.5 px-3">Duration</th>
                  <th className="py-2.5 px-3">Capacity</th>
                  <th className="py-2.5 px-3">Customer Price</th>
                  <th className="py-2.5 px-3">
                    <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                      Net Cost (Admin Only)
                    </span>
                  </th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAED]">
                {packagesList.map((pkg) => {
                  const profit = pkg.sellingPrice - pkg.netPrice;
                  return (
                    <tr key={pkg.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-[#18282A]">{pkg.name}</div>
                        <div className="text-[11px] text-[#74818A]">Boat: {pkg.boatSize}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="font-medium text-[#18282A]">
                          {formatDurationFromMinutes(pkg.durationMinutes)}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-[#18282A]">
                        {pkg.minPax}–{pkg.maxCapacity} pax
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-[#18282A]">
                        {pkg.sellingPrice.toLocaleString()} {pkg.currency}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-amber-900">
                          {pkg.netPrice.toLocaleString()} {pkg.currency}
                        </div>
                        <div className="text-[10px] text-emerald-600 font-medium">
                          Margin: +{profit.toLocaleString()} {pkg.currency}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => handleTogglePackageActive(pkg)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold transition-all ${
                            pkg.isActive
                              ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                              : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                          }`}
                        >
                          {pkg.isActive ? "Active" : "Inactive"}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditPackage(pkg)}
                            className="p-1 text-[#74818A] hover:text-[#176779] hover:bg-slate-100 rounded"
                            title="Edit Package"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirmItem({
                                type: "package",
                                id: pkg.id,
                                title: `${pkg.name} (${pkg.boatSize})`,
                              })
                            }
                            className="p-1 text-[#74818A] hover:text-red-600 hover:bg-red-50 rounded"
                            title="Delete Package"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION C: Departure Time Slots */}
      <section className="rounded-2xl border border-[#E5EAED] bg-white p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-[#176779]" />
              <h3 className="text-sm font-bold text-[#18282A]">Departure Schedules & Sessions</h3>
            </div>
            <p className="text-xs text-[#74818A] mt-1">
              Configure daily departure times (e.g. 09:00, 11:00, 13:00, 15:00) available for customer booking.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={handleOpenAddSlot}
            disabled={isDraftNew}
            className="bg-[#176779] text-white hover:bg-[#135564] text-xs font-semibold gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Time Slot
          </Button>
        </div>

        {/* Time Slots Table */}
        {isLoadingTimeSlots ? (
          <div className="flex items-center justify-center p-8 text-xs text-[#74818A]">
            <Loader2 className="h-4 w-4 animate-spin text-[#176779] mr-2" />
            Loading departure sessions...
          </div>
        ) : timeSlotsList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#DDE3E6] p-8 text-center bg-[#FAFCFC]">
            <Clock className="h-8 w-8 text-[#A0ACB2] mx-auto mb-2 opacity-60" />
            <p className="text-xs font-semibold text-[#18282A]">No departure time slots configured</p>
            <p className="text-[11px] text-[#74818A] mt-1">
              {isDraftNew
                ? "Save this tour first to configure departure sessions."
                : "Add departure sessions (e.g., Morning 09:00, Afternoon 14:00) so guests can select their departure time."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#E5EAED]">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E5EAED] bg-[#FAFCFC] text-[11px] font-semibold text-[#74818A]">
                  <th className="py-2.5 px-3">Session Name</th>
                  <th className="py-2.5 px-3">Departure Time</th>
                  <th className="py-2.5 px-3">Slot Capacity</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAED]">
                {timeSlotsList.map((slot) => (
                  <tr key={slot.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-3 font-semibold text-[#18282A]">{slot.name}</td>
                    <td className="py-2.5 px-3 font-mono font-medium text-[#176779]">{slot.departureTime}</td>
                    <td className="py-2.5 px-3 text-[#74818A]">
                      {slot.capacity ? `${slot.capacity} boats / guests` : "Default package capacity"}
                    </td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => handleToggleSlotActive(slot)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold transition-all ${
                          slot.isActive
                            ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                            : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                        }`}
                      >
                        {slot.isActive ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEditSlot(slot)}
                          className="p-1 text-[#74818A] hover:text-[#176779] hover:bg-slate-100 rounded"
                          title="Edit Time Slot"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirmItem({
                              type: "slot",
                              id: slot.id,
                              title: `${slot.name} (${slot.departureTime})`,
                            })
                          }
                          className="p-1 text-[#74818A] hover:text-red-600 hover:bg-red-50 rounded"
                          title="Delete Time Slot"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION D: Pickup Zones & Transfer Surcharges (Enhanced for Official Schedule) */}
      <section className="rounded-2xl border border-[#E5EAED] bg-white p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-[#176779]" />
              <h3 className="text-sm font-bold text-[#18282A]">Pickup Zones, Transfer Times & Surcharges</h3>
            </div>
            <p className="text-xs text-[#74818A] mt-1">
              Configure hotel pickup areas with morning & afternoon departure times, transfer charges (Free / Per Person / Per Van), private car options, and pier arrival deadlines.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setScheduleModalOpen(true)}
              className="text-xs font-semibold text-[#176779] border-[#176779]/30 hover:bg-[#E8F8F5] gap-1.5"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              View Schedule Guide
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleOpenAddZone}
              disabled={isDraftNew}
              className="bg-[#176779] text-white hover:bg-[#135564] text-xs font-semibold gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Pickup Zone
            </Button>
          </div>
        </div>

        {/* Pier arrival deadline badges */}
        <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-[#FAFCFC] border border-[#E5EAED] mb-4 text-xs">
          <span className="font-semibold text-[#18282A] flex items-center gap-1.5">
            <Anchor className="h-4 w-4 text-[#176779]" /> Pier Arrival Deadlines:
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 font-medium border border-amber-200">
            ☀️ Morning Tour: Arrival by <strong>08:30 AM</strong>
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-50 text-sky-800 font-medium border border-sky-200">
            🌤️ Afternoon Tour: Arrival by <strong>12:30 PM</strong>
          </span>
        </div>

        {/* Pickup Zones Table */}
        {isLoadingPickupZones ? (
          <div className="flex items-center justify-center p-8 text-xs text-[#74818A]">
            <Loader2 className="h-4 w-4 animate-spin text-[#176779] mr-2" />
            Loading pickup zones...
          </div>
        ) : pickupZonesList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#DDE3E6] p-8 text-center bg-[#FAFCFC]">
            <MapPin className="h-8 w-8 text-[#A0ACB2] mx-auto mb-2 opacity-60" />
            <p className="text-xs font-semibold text-[#18282A]">No pickup zones configured</p>
            <p className="text-[11px] text-[#74818A] mt-1">
              {isDraftNew
                ? "Save this tour first to configure pickup zones."
                : "Add hotel pickup areas and their morning/afternoon schedules and roundtrip transfer charges."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#E5EAED]">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E5EAED] bg-[#FAFCFC] text-[11px] font-semibold text-[#74818A]">
                  <th className="py-2.5 px-3">Area / Zone</th>
                  <th className="py-2.5 px-3">Morning Pickup</th>
                  <th className="py-2.5 px-3">Afternoon Pickup</th>
                  <th className="py-2.5 px-3">Standard Transfer</th>
                  <th className="py-2.5 px-3">Private Transfer Option</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAED]">
                {pickupZonesList.map((zone) => {
                  const { schedule, notes } = parseZoneDescription(zone.description);
                  const morningTime = zone.morningPickupTime || schedule.morningPickupTime;
                  const afternoonTime = zone.afternoonPickupTime || schedule.afternoonPickupTime;
                  const hasPrivate = zone.hasPrivateTransfer !== undefined ? zone.hasPrivateTransfer : schedule.hasPrivateTransfer;
                  const privateCharge = zone.privateTransferCharge != null ? Number(zone.privateTransferCharge) : schedule.privateTransferCharge;
                  const displayNotes = zone.description && !zone.description.startsWith("{") ? zone.description : notes;
                  const isFree = zone.surchargeAmount === 0;

                  return (
                    <tr key={zone.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-[#18282A]">{zone.zoneName}</div>
                        {displayNotes && <div className="text-[10px] text-[#74818A] line-clamp-1">{displayNotes}</div>}
                      </td>
                      <td className="py-2.5 px-3">
                        {morningTime ? (
                          <span className="font-mono font-medium text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                            {morningTime}
                          </span>
                        ) : (
                          <span className="text-[#A0ACB2]">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        {afternoonTime ? (
                          <span className="font-mono font-medium text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded border border-sky-200">
                            {afternoonTime}
                          </span>
                        ) : (
                          <span className="text-[#A0ACB2]">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        {isFree ? (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            FREE INCLUDED
                          </span>
                        ) : (
                          <div>
                            <span className="font-semibold text-[#18282A]">
                              +{zone.surchargeAmount.toLocaleString()} {zone.currency}
                            </span>
                            <span className="text-[10px] text-[#74818A] ml-1">
                              {zone.surchargeUnit === "PER_PERSON" ? "/ Person" : "/ Van"}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        {hasPrivate ? (
                          <div className="flex items-center gap-1 text-[11px] text-[#176779] font-medium">
                            <Car className="h-3 w-3" />
                            <span>+{privateCharge?.toLocaleString()} THB / Car</span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-[#A0ACB2]">Not available</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => handleToggleZoneActive(zone)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold transition-all ${
                            zone.isActive
                              ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                              : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                          }`}
                        >
                          {zone.isActive ? "Active" : "Inactive"}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditZone(zone)}
                            className="p-1 text-[#74818A] hover:text-[#176779] hover:bg-slate-100 rounded"
                            title="Edit Pickup Zone"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirmItem({
                                type: "zone",
                                id: zone.id,
                                title: zone.zoneName,
                              })
                            }
                            className="p-1 text-[#74818A] hover:text-red-600 hover:bg-red-50 rounded"
                            title="Delete Pickup Zone"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* DIALOG: View Schedule Guide Lightbox */}
      {scheduleModalOpen && (
        <Dialog
          isOpen={scheduleModalOpen}
          onClose={() => setScheduleModalOpen(false)}
          title="AquaThrill Official Pickup & Transfer Schedule"
          size="lg"
        >
          <div className="space-y-4 text-xs">
            <p className="text-[#74818A]">
              Official client reference timetable for hotel pickups across Phuket Island zones, transfer charges, and pier arrival cutoffs.
            </p>

            <div className="overflow-x-auto rounded-xl border border-[#E5EAED]">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#FAFCFC] border-b border-[#E5EAED] font-semibold text-[#18282A]">
                    <th className="py-2 px-3">Area / Zone</th>
                    <th className="py-2 px-3">Morning Pickup</th>
                    <th className="py-2 px-3">Afternoon Pickup</th>
                    <th className="py-2 px-3">Standard Transfer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAED] text-[#18282A]">
                  <tr>
                    <td className="py-1.5 px-3 font-medium">Maikhao, Nai Yang, Nai Thon</td>
                    <td className="py-1.5 px-3">07:00</td>
                    <td className="py-1.5 px-3">12:00</td>
                    <td className="py-1.5 px-3 font-semibold text-amber-900">THB 2,000 / Van</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 font-medium">Ao Por, Layan, Airport</td>
                    <td className="py-1.5 px-3">07:15</td>
                    <td className="py-1.5 px-3">12:15</td>
                    <td className="py-1.5 px-3 font-semibold text-amber-900">THB 2,000 / Van</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 font-medium">Laguna, Bangtao, Surin Beach</td>
                    <td className="py-1.5 px-3">07:30</td>
                    <td className="py-1.5 px-3">12:00</td>
                    <td className="py-1.5 px-3 font-semibold">THB 250 / Person</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 font-medium">Kamala, Naka Lay</td>
                    <td className="py-1.5 px-3">07:15</td>
                    <td className="py-1.5 px-3">12:15</td>
                    <td className="py-1.5 px-3 font-semibold">THB 250 / Person</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 font-medium">Cape Panwa, Ao Yon</td>
                    <td className="py-1.5 px-3">07:30</td>
                    <td className="py-1.5 px-3">12:30</td>
                    <td className="py-1.5 px-3 font-semibold">THB 250 / Person</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 font-medium">Rawai, Nai Harn, Sai Yuan</td>
                    <td className="py-1.5 px-3">07:30</td>
                    <td className="py-1.5 px-3">12:30</td>
                    <td className="py-1.5 px-3 font-semibold">THB 250 / Person</td>
                  </tr>
                  <tr className="bg-emerald-50/50">
                    <td className="py-1.5 px-3 font-medium">Boat Lagoon, Leam Hin, Koh Kaew</td>
                    <td className="py-1.5 px-3">08:30</td>
                    <td className="py-1.5 px-3">13:30</td>
                    <td className="py-1.5 px-3 font-bold text-emerald-700">Free</td>
                  </tr>
                  <tr className="bg-emerald-50/50">
                    <td className="py-1.5 px-3 font-medium">Kalim Beach, Tritrang</td>
                    <td className="py-1.5 px-3">07:15</td>
                    <td className="py-1.5 px-3">12:15</td>
                    <td className="py-1.5 px-3 font-bold text-emerald-700">Free</td>
                  </tr>
                  <tr className="bg-emerald-50/50">
                    <td className="py-1.5 px-3 font-medium">Patong Beach, Nanai</td>
                    <td className="py-1.5 px-3">07:45</td>
                    <td className="py-1.5 px-3">12:30</td>
                    <td className="py-1.5 px-3 font-bold text-emerald-700">Free</td>
                  </tr>
                  <tr className="bg-emerald-50/50">
                    <td className="py-1.5 px-3 font-medium">Kata Beach, Karon Beach</td>
                    <td className="py-1.5 px-3">07:15</td>
                    <td className="py-1.5 px-3">12:00</td>
                    <td className="py-1.5 px-3 font-bold text-emerald-700">Free</td>
                  </tr>
                  <tr className="bg-emerald-50/50">
                    <td className="py-1.5 px-3 font-medium">Phuket Town, Sirey</td>
                    <td className="py-1.5 px-3">08:15</td>
                    <td className="py-1.5 px-3">13:15</td>
                    <td className="py-1.5 px-3 font-bold text-emerald-700">Free</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-sky-900">
              <div className="flex items-center gap-2 font-semibold">
                <Car className="h-4 w-4 text-sky-700" />
                <span>Private Transfer Option:</span>
              </div>
              <p className="mt-1 text-[11px] text-sky-800">
                Private transfer within the standard free service areas is available at <strong>THB 1,600 per car</strong> (distinct from the THB 2,000 per van rate for remote zones).
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                className="bg-[#176779] text-white hover:bg-[#135564] text-xs font-semibold"
              >
                Close Schedule Guide
              </Button>
            </div>
          </div>
        </Dialog>
      )}

      {/* DIALOG: Add / Edit Package */}
      {packageModalOpen && (
        <Dialog
          isOpen={packageModalOpen}
          onClose={() => setPackageModalOpen(false)}
          title={editingPackage ? "Edit Tour Package / Boat Variant" : "Add Tour Package / Boat Variant"}
          size="md"
        >
          <form onSubmit={handleSavePackage} className="space-y-4 text-xs">
            {packageFormError && (
              <ErrorAlert title="Validation Error" description={packageFormError} />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1 sm:col-span-2">
                <label className="font-semibold text-[#18282A]">Package Name *</label>
                <input
                  type="text"
                  value={packageFormData.name}
                  onChange={(e) => setPackageFormData((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. 60 Min Self-Drive Boat Tour"
                  className="w-full rounded-xl border border-[#DDE3E6] px-3 py-2 text-xs focus:border-[#176779] focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#18282A]">Boat Size / Model *</label>
                <input
                  type="text"
                  value={packageFormData.boatSize}
                  onChange={(e) => setPackageFormData((p) => ({ ...p, boatSize: e.target.value }))}
                  placeholder="e.g. 12 Ft, 14 Ft, 17 Ft"
                  className="w-full rounded-xl border border-[#DDE3E6] px-3 py-2 text-xs focus:border-[#176779] focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#18282A]">Duration (Minutes) *</label>
                <input
                  type="number"
                  value={packageFormData.durationMinutes}
                  onChange={(e) =>
                    setPackageFormData((p) => ({ ...p, durationMinutes: Number(e.target.value) }))
                  }
                  min={15}
                  step={15}
                  className="w-full rounded-xl border border-[#DDE3E6] px-3 py-2 text-xs focus:border-[#176779] focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#18282A]">Min Passengers</label>
                <input
                  type="number"
                  value={packageFormData.minPax}
                  onChange={(e) =>
                    setPackageFormData((p) => ({ ...p, minPax: Number(e.target.value) }))
                  }
                  min={1}
                  className="w-full rounded-xl border border-[#DDE3E6] px-3 py-2 text-xs focus:border-[#176779] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#18282A]">Max Boat Capacity *</label>
                <input
                  type="number"
                  value={packageFormData.maxCapacity}
                  onChange={(e) =>
                    setPackageFormData((p) => ({ ...p, maxCapacity: Number(e.target.value) }))
                  }
                  min={1}
                  className="w-full rounded-xl border border-[#DDE3E6] px-3 py-2 text-xs focus:border-[#176779] focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#18282A]">Selling Price (THB) *</label>
                <input
                  type="number"
                  value={packageFormData.sellingPrice}
                  onChange={(e) =>
                    setPackageFormData((p) => ({ ...p, sellingPrice: Number(e.target.value) }))
                  }
                  min={0}
                  className="w-full rounded-xl border border-[#DDE3E6] px-3 py-2 text-xs focus:border-[#176779] focus:outline-none"
                  required
                />
                <p className="text-[10px] text-[#74818A]">Customer visible price</p>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-amber-900 flex items-center gap-1">
                  <span>Adult Net Price / Cost (THB) *</span>
                  <span className="text-[10px] bg-amber-100 text-amber-800 px-1 rounded font-normal">
                    Admin Only
                  </span>
                </label>
                <input
                  type="number"
                  value={packageFormData.netPrice}
                  onChange={(e) =>
                    setPackageFormData((p) => ({ ...p, netPrice: Number(e.target.value) }))
                  }
                  min={0}
                  className="w-full rounded-xl border border-amber-300 bg-amber-50/30 px-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
                  required
                />
                <p className="text-[10px] text-amber-700">Operator adult cost (strictly private)</p>
              </div>

              {pricingType === "PER_PERSON" && (
                <div className="space-y-1">
                  <label className="font-semibold text-amber-900 flex items-center gap-1">
                    <span>Child Net Price / Cost (THB)</span>
                    <span className="text-[10px] bg-amber-100 text-amber-800 px-1 rounded font-normal">
                      Admin Only
                    </span>
                  </label>
                  <input
                    type="number"
                    data-testid="input-package-net-price-child"
                    value={packageFormData.netPriceChild ?? ""}
                    onChange={(e) =>
                      setPackageFormData((p) => ({
                        ...p,
                        netPriceChild:
                          e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    min={0}
                    placeholder="Optional child operator cost"
                    className="w-full rounded-xl border border-amber-300 bg-amber-50/30 px-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
                  />
                  <p className="text-[10px] text-amber-700">Operator child cost (strictly private)</p>
                </div>
              )}

              <div className="space-y-1 sm:col-span-2">
                <label className="font-semibold text-[#18282A]">Optional Description</label>
                <textarea
                  value={packageFormData.description}
                  onChange={(e) =>
                    setPackageFormData((p) => ({ ...p, description: e.target.value }))
                  }
                  rows={2}
                  placeholder="Special features for this boat size (e.g. ideal for couples, includes cooler box)"
                  className="w-full rounded-xl border border-[#DDE3E6] px-3 py-2 text-xs focus:border-[#176779] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 sm:col-span-2 pt-1">
                <input
                  type="checkbox"
                  id="pkg-active"
                  checked={packageFormData.isActive}
                  onChange={(e) =>
                    setPackageFormData((p) => ({ ...p, isActive: e.target.checked }))
                  }
                  className="rounded text-[#176779] focus:ring-[#176779]"
                />
                <label htmlFor="pkg-active" className="font-medium text-[#18282A] cursor-pointer">
                  Package is active and available for customer bookings
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#E5EAED]">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPackageModalOpen(false)}
                disabled={isCreatingPackage || isUpdatingPackage}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isCreatingPackage || isUpdatingPackage}
                className="bg-[#176779] text-white hover:bg-[#135564] text-xs font-semibold"
              >
                {(isCreatingPackage || isUpdatingPackage) && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                )}
                {editingPackage ? "Update Package" : "Create Package"}
              </Button>
            </div>
          </form>
        </Dialog>
      )}

      {/* DIALOG: Add / Edit Time Slot */}
      {slotModalOpen && (
        <Dialog
          isOpen={slotModalOpen}
          onClose={() => setSlotModalOpen(false)}
          title={editingSlot ? "Edit Departure Time Slot" : "Add Departure Time Slot"}
          size="sm"
        >
          <form onSubmit={handleSaveSlot} className="space-y-4 text-xs">
            {slotFormError && (
              <ErrorAlert title="Validation Error" description={slotFormError} />
            )}

            <div className="space-y-1">
              <label className="font-semibold text-[#18282A]">Session / Slot Name *</label>
              <input
                type="text"
                value={slotFormData.name}
                onChange={(e) => setSlotFormData((s) => ({ ...s, name: e.target.value }))}
                placeholder="e.g. Morning Session, Afternoon Cruise"
                className="w-full rounded-xl border border-[#DDE3E6] px-3 py-2 text-xs focus:border-[#176779] focus:outline-none"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#18282A]">Departure Time (HH:mm) *</label>
              <input
                type="text"
                value={slotFormData.departureTime}
                onChange={(e) => setSlotFormData((s) => ({ ...s, departureTime: e.target.value }))}
                placeholder="09:00"
                pattern="^([01]\d|2[0-3]):[0-5]\d$"
                className="w-full rounded-xl border border-[#DDE3E6] px-3 py-2 text-xs font-mono focus:border-[#176779] focus:outline-none"
                required
              />
              <p className="text-[10px] text-[#74818A]">24-hour format (e.g. 09:30, 14:00)</p>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#18282A]">Slot Capacity Override (Optional)</label>
              <input
                type="number"
                value={slotFormData.capacity}
                onChange={(e) =>
                  setSlotFormData((s) => ({
                    ...s,
                    capacity: e.target.value === "" ? "" : Number(e.target.value),
                  }))
                }
                min={1}
                placeholder="Leave blank to use default tour capacity"
                className="w-full rounded-xl border border-[#DDE3E6] px-3 py-2 text-xs focus:border-[#176779] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="slot-active"
                checked={slotFormData.isActive}
                onChange={(e) => setSlotFormData((s) => ({ ...s, isActive: e.target.checked }))}
                className="rounded text-[#176779] focus:ring-[#176779]"
              />
              <label htmlFor="slot-active" className="font-medium text-[#18282A] cursor-pointer">
                Departure slot is active
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#E5EAED]">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSlotModalOpen(false)}
                disabled={isCreatingTimeSlot || isUpdatingTimeSlot}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isCreatingTimeSlot || isUpdatingTimeSlot}
                className="bg-[#176779] text-white hover:bg-[#135564] text-xs font-semibold"
              >
                {(isCreatingTimeSlot || isUpdatingTimeSlot) && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                )}
                {editingSlot ? "Update Time Slot" : "Create Time Slot"}
              </Button>
            </div>
          </form>
        </Dialog>
      )}

      {/* DIALOG: Add / Edit Pickup Zone (Enhanced with Morning/Afternoon & Private Car) */}
      {zoneModalOpen && (
        <Dialog
          isOpen={zoneModalOpen}
          onClose={() => setZoneModalOpen(false)}
          title={editingZone ? "Edit Pickup Zone & Transfer Times" : "Add Pickup Zone & Transfer Times"}
          size="md"
        >
          <form onSubmit={handleSaveZone} className="space-y-4 text-xs">
            {zoneFormError && (
              <ErrorAlert title="Validation Error" description={zoneFormError} />
            )}

            <div className="space-y-1">
              <label className="font-semibold text-[#18282A]">Zone / Area Name *</label>
              <input
                type="text"
                value={zoneFormData.zoneName}
                onChange={(e) => setZoneFormData((z) => ({ ...z, zoneName: e.target.value }))}
                placeholder="e.g. Kata Beach, Karon Beach or Laguna, Bangtao"
                className="w-full rounded-xl border border-[#DDE3E6] px-3 py-2 text-xs focus:border-[#176779] focus:outline-none"
                required
              />
            </div>

            {/* Per-session pickup times */}
            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-[#E5EAED]">
              <div className="space-y-1">
                <label className="font-semibold text-[#18282A] flex items-center gap-1">
                  <span>☀️ Morning Pickup Time</span>
                </label>
                <input
                  type="text"
                  value={zoneFormData.morningPickupTime}
                  onChange={(e) =>
                    setZoneFormData((z) => ({ ...z, morningPickupTime: e.target.value }))
                  }
                  placeholder="07:15"
                  className="w-full rounded-xl border border-[#DDE3E6] px-3 py-2 text-xs font-mono focus:border-[#176779] focus:outline-none bg-white"
                />
                <p className="text-[10px] text-[#74818A]">Pier arrival deadline: 08:30 AM</p>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#18282A] flex items-center gap-1">
                  <span>🌤️ Afternoon Pickup Time</span>
                </label>
                <input
                  type="text"
                  value={zoneFormData.afternoonPickupTime}
                  onChange={(e) =>
                    setZoneFormData((z) => ({ ...z, afternoonPickupTime: e.target.value }))
                  }
                  placeholder="12:00"
                  className="w-full rounded-xl border border-[#DDE3E6] px-3 py-2 text-xs font-mono focus:border-[#176779] focus:outline-none bg-white"
                />
                <p className="text-[10px] text-[#74818A]">Pier arrival deadline: 12:30 PM</p>
              </div>
            </div>

            {/* Standard Transfer Charges */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-[#18282A]">Standard Surcharge (THB) *</label>
                <input
                  type="number"
                  value={zoneFormData.surchargeAmount}
                  onChange={(e) =>
                    setZoneFormData((z) => ({ ...z, surchargeAmount: Number(e.target.value) }))
                  }
                  min={0}
                  className="w-full rounded-xl border border-[#DDE3E6] px-3 py-2 text-xs focus:border-[#176779] focus:outline-none"
                  required
                />
                <p className="text-[10px] text-[#74818A]">0 for Free Zones; 250 for Per Person; 2000 for Van</p>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#18282A]">Standard Charge Unit</label>
                <select
                  value={zoneFormData.surchargeUnit}
                  onChange={(e) =>
                    setZoneFormData((z) => ({
                      ...z,
                      surchargeUnit: e.target.value as SurchargeUnit,
                    }))
                  }
                  className="w-full rounded-xl border border-[#DDE3E6] px-3 py-2 text-xs focus:border-[#176779] focus:outline-none"
                >
                  <option value="PER_BOOKING">Free Included / Flat per booking</option>
                  <option value="PER_PERSON">THB / Person (e.g. 250 / pax)</option>
                  <option value="PER_VEHICLE">THB / Van (e.g. 2,000 / van)</option>
                </select>
              </div>
            </div>

            {/* Private Transfer Option (Car 1,600 THB) */}
            <div className="p-3 rounded-xl bg-sky-50/50 border border-sky-200 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="has-private"
                  checked={zoneFormData.hasPrivateTransfer}
                  onChange={(e) =>
                    setZoneFormData((z) => ({ ...z, hasPrivateTransfer: e.target.checked }))
                  }
                  className="rounded text-[#176779] focus:ring-[#176779]"
                />
                <label htmlFor="has-private" className="font-semibold text-[#18282A] cursor-pointer">
                  Enable Private Transfer Option for this zone
                </label>
              </div>

              {zoneFormData.hasPrivateTransfer && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <label className="font-medium text-[#18282A]">Private Car Surcharge (THB)</label>
                    <input
                      type="number"
                      value={zoneFormData.privateTransferCharge}
                      onChange={(e) =>
                        setZoneFormData((z) => ({
                          ...z,
                          privateTransferCharge: Number(e.target.value),
                        }))
                      }
                      min={0}
                      className="w-full rounded-xl border border-[#DDE3E6] px-3 py-2 text-xs focus:border-[#176779] focus:outline-none bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-medium text-[#18282A]">Private Unit</label>
                    <input
                      type="text"
                      disabled
                      value="Per Car (THB 1,600 Client Standard)"
                      className="w-full rounded-xl border border-[#DDE3E6] px-3 py-2 text-xs bg-slate-100 text-[#74818A]"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#18282A]">Coverage Details / Hotels / Remarks</label>
              <textarea
                value={zoneFormData.notes}
                onChange={(e) => setZoneFormData((z) => ({ ...z, notes: e.target.value }))}
                rows={2}
                placeholder="e.g. Complimentary hotel pickup included for all beachfront resorts in Kata and Karon"
                className="w-full rounded-xl border border-[#DDE3E6] px-3 py-2 text-xs focus:border-[#176779] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="zone-active"
                checked={zoneFormData.isActive}
                onChange={(e) => setZoneFormData((z) => ({ ...z, isActive: e.target.checked }))}
                className="rounded text-[#176779] focus:ring-[#176779]"
              />
              <label htmlFor="zone-active" className="font-medium text-[#18282A] cursor-pointer">
                Zone is active and selectable during customer booking
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#E5EAED]">
              <Button
                type="button"
                variant="outline"
                onClick={() => setZoneModalOpen(false)}
                disabled={isCreatingPickupZone || isUpdatingPickupZone}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isCreatingPickupZone || isUpdatingPickupZone}
                className="bg-[#176779] text-white hover:bg-[#135564] text-xs font-semibold"
              >
                {(isCreatingPickupZone || isUpdatingPickupZone) && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                )}
                {editingZone ? "Update Zone" : "Create Zone"}
              </Button>
            </div>
          </form>
        </Dialog>
      )}

      {/* DIALOG: Confirmation Delete */}
      {deleteConfirmItem && (
        <Dialog
          isOpen={Boolean(deleteConfirmItem)}
          onClose={() => setDeleteConfirmItem(null)}
          title="Confirm Deletion"
          size="sm"
        >
          <div className="space-y-4 text-xs">
            <p className="text-[#74818A] leading-relaxed">
              Are you sure you want to delete <span className="font-semibold text-[#18282A]">{deleteConfirmItem.title}</span>? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5EAED]">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeleteConfirmItem(null)}
                disabled={isDeletingPackage || isDeletingTimeSlot || isDeletingPickupZone}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeletingPackage || isDeletingTimeSlot || isDeletingPickupZone}
                className="bg-red-600 text-white hover:bg-red-700 text-xs font-semibold"
              >
                {(isDeletingPackage || isDeletingTimeSlot || isDeletingPickupZone) && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                )}
                Delete Permanently
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
