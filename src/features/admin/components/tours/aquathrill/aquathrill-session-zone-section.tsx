"use client";

import * as React from "react";
import { Plus, Trash2, Clock, MapPin, Car, HelpCircle, Search, Check, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { CustomSelect } from "@/components/ui/custom-select";
import { Dialog } from "@/components/ui/dialog";
import { formatPrice } from "@/lib/utils";
import type { AquaThrillDepartureSessionItem, AquaThrillPickupZoneItem } from "./aquathrill-live-preview";
import {
  AQUATHRILL_PREDEFINED_ZONES,
  type AquaThrillPredefinedZoneDef,
} from "./aquathrill-predefined-zones";

export interface AquaThrillSessionZoneSectionProps {
  sessions: AquaThrillDepartureSessionItem[];
  onSessionsChange: (sessions: AquaThrillDepartureSessionItem[]) => void;
  zones: AquaThrillPickupZoneItem[];
  onZonesChange: (zones: AquaThrillPickupZoneItem[]) => void;
  currency: string;
}

export function AquaThrillSessionZoneSection({
  sessions,
  onSessionsChange,
  zones,
  onZonesChange,
  currency,
}: AquaThrillSessionZoneSectionProps) {
  // Session Modal State
  const [sessionModalOpen, setSessionModalOpen] = React.useState(false);
  const [editingSessionId, setEditingSessionId] = React.useState<string | null>(null);
  const [sessionForm, setSessionForm] = React.useState({
    name: "Morning Session",
    departureTime: "09:00",
    capacity: "",
    isActive: true,
  });

  // Zone Modal State
  const [zoneModalOpen, setZoneModalOpen] = React.useState(false);
  const [editingZoneId, setEditingZoneId] = React.useState<string | null>(null);
  const [zoneSearchQuery, setZoneSearchQuery] = React.useState("");
  const [zoneForm, setZoneForm] = React.useState<{
    zoneName: string;
    morningPickupTime: string;
    afternoonPickupTime: string;
    morningPierArrival: string;
    afternoonPierArrival: string;
    surchargeAmount: number;
    surchargeUnit: "PER_BOOKING" | "PER_VEHICLE" | "PER_PERSON";
    hasPrivateTransfer: boolean;
    privateTransferCharge: number;
    description: string;
    isActive: boolean;
  }>({
    zoneName: "",
    morningPickupTime: "07:30",
    afternoonPickupTime: "12:30",
    morningPierArrival: "08:30 AM",
    afternoonPierArrival: "12:30 PM",
    surchargeAmount: 0,
    surchargeUnit: "PER_BOOKING",
    hasPrivateTransfer: true,
    privateTransferCharge: 1600,
    description: "",
    isActive: true,
  });

  // --- Session Handlers ---
  const handleOpenAddSession = () => {
    setEditingSessionId(null);
    setSessionForm({
      name: sessions.length === 0 ? "Morning Session" : "Afternoon Session",
      departureTime: sessions.length === 0 ? "09:00" : "13:30",
      capacity: "",
      isActive: true,
    });
    setSessionModalOpen(true);
  };

  const handleOpenEditSession = (session: AquaThrillDepartureSessionItem) => {
    setEditingSessionId(session.id);
    setSessionForm({
      name: session.name,
      departureTime: session.departureTime,
      capacity: session.capacity ? String(session.capacity) : "",
      isActive: session.isActive,
    });
    setSessionModalOpen(true);
  };

  const handleSaveSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionForm.name.trim() || !sessionForm.departureTime.trim()) return;

    if (editingSessionId) {
      onSessionsChange(
        sessions.map((s) =>
          s.id === editingSessionId
            ? {
                ...s,
                name: sessionForm.name.trim(),
                departureTime: sessionForm.departureTime.trim(),
                capacity: sessionForm.capacity ? Number(sessionForm.capacity) : undefined,
                isActive: sessionForm.isActive,
              }
            : s
        )
      );
    } else {
      const newSession: AquaThrillDepartureSessionItem = {
        id: `slot-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        name: sessionForm.name.trim(),
        departureTime: sessionForm.departureTime.trim(),
        capacity: sessionForm.capacity ? Number(sessionForm.capacity) : undefined,
        isActive: sessionForm.isActive,
        sortOrder: sessions.length,
      };
      onSessionsChange([...sessions, newSession]);
    }

    setSessionModalOpen(false);
  };

  const handleRemoveSession = (id: string) => {
    onSessionsChange(sessions.filter((s) => s.id !== id));
  };

  // --- Zone Handlers ---
  const handleOpenAddZone = () => {
    setEditingZoneId(null);
    setZoneSearchQuery("");

    // Find first zone from predefined list that is not yet added
    const alreadyAddedNames = new Set(zones.map((z) => z.zoneName.toLowerCase().trim()));
    const firstAvailable = AQUATHRILL_PREDEFINED_ZONES.find(
      (pz) => !alreadyAddedNames.has(pz.zoneName.toLowerCase().trim())
    ) || AQUATHRILL_PREDEFINED_ZONES[0];

    setZoneForm({
      zoneName: firstAvailable.zoneName,
      morningPickupTime: firstAvailable.morningPickupTime,
      afternoonPickupTime: firstAvailable.afternoonPickupTime,
      morningPierArrival: firstAvailable.morningPierArrival,
      afternoonPierArrival: firstAvailable.afternoonPierArrival,
      surchargeAmount: firstAvailable.surchargeAmount,
      surchargeUnit: firstAvailable.surchargeUnit,
      hasPrivateTransfer: firstAvailable.hasPrivateTransfer,
      privateTransferCharge: firstAvailable.privateTransferCharge,
      description: firstAvailable.description,
      isActive: true,
    });
    setZoneModalOpen(true);
  };

  const handleOpenEditZone = (zone: AquaThrillPickupZoneItem) => {
    setEditingZoneId(zone.id);
    setZoneSearchQuery("");
    setZoneForm({
      zoneName: zone.zoneName,
      morningPickupTime: zone.morningPickupTime || "07:30",
      afternoonPickupTime: zone.afternoonPickupTime || "12:30",
      morningPierArrival: zone.morningPierArrival || "08:30 AM",
      afternoonPierArrival: zone.afternoonPierArrival || "12:30 PM",
      surchargeAmount: zone.surchargeAmount,
      surchargeUnit: zone.surchargeUnit,
      hasPrivateTransfer: zone.hasPrivateTransfer ?? false,
      privateTransferCharge: zone.privateTransferCharge ?? 1600,
      description: zone.description || "",
      isActive: zone.isActive,
    });
    setZoneModalOpen(true);
  };

  const handleSelectPredefinedZone = (selectedName: string) => {
    const predefined = AQUATHRILL_PREDEFINED_ZONES.find((pz) => pz.zoneName === selectedName);
    if (!predefined) return;

    setZoneForm((prev) => ({
      ...prev,
      zoneName: predefined.zoneName,
      morningPickupTime: predefined.morningPickupTime,
      afternoonPickupTime: predefined.afternoonPickupTime,
      morningPierArrival: predefined.morningPierArrival,
      afternoonPierArrival: predefined.afternoonPierArrival,
      surchargeAmount: predefined.surchargeAmount,
      surchargeUnit: predefined.surchargeUnit,
      hasPrivateTransfer: predefined.hasPrivateTransfer,
      privateTransferCharge: predefined.privateTransferCharge,
      description: predefined.description,
    }));
  };

  const handleSaveZone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneForm.zoneName.trim()) return;

    // Check duplicate zone if adding new zone, or changing name in edit mode
    const isDuplicate = zones.some(
      (z) =>
        z.id !== editingZoneId &&
        z.zoneName.toLowerCase().trim() === zoneForm.zoneName.toLowerCase().trim()
    );

    if (isDuplicate) {
      alert(`The zone "${zoneForm.zoneName}" is already added to this tour.`);
      return;
    }

    if (editingZoneId) {
      onZonesChange(
        zones.map((z) =>
          z.id === editingZoneId
            ? {
                ...z,
                zoneName: zoneForm.zoneName.trim(),
                morningPickupTime: zoneForm.morningPickupTime,
                afternoonPickupTime: zoneForm.afternoonPickupTime,
                morningPierArrival: zoneForm.morningPierArrival,
                afternoonPierArrival: zoneForm.afternoonPierArrival,
                surchargeAmount: Number(zoneForm.surchargeAmount),
                surchargeUnit: zoneForm.surchargeUnit,
                hasPrivateTransfer: zoneForm.hasPrivateTransfer,
                privateTransferCharge: Number(zoneForm.privateTransferCharge),
                description: zoneForm.description.trim() || undefined,
                isActive: zoneForm.isActive,
              }
            : z
        )
      );
    } else {
      const newZone: AquaThrillPickupZoneItem = {
        id: `zone-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        zoneName: zoneForm.zoneName.trim(),
        morningPickupTime: zoneForm.morningPickupTime,
        afternoonPickupTime: zoneForm.afternoonPickupTime,
        morningPierArrival: zoneForm.morningPierArrival,
        afternoonPierArrival: zoneForm.afternoonPierArrival,
        surchargeAmount: Number(zoneForm.surchargeAmount),
        surchargeUnit: zoneForm.surchargeUnit,
        hasPrivateTransfer: zoneForm.hasPrivateTransfer,
        privateTransferCharge: Number(zoneForm.privateTransferCharge),
        currency: currency || "THB",
        description: zoneForm.description.trim() || undefined,
        isActive: zoneForm.isActive,
        sortOrder: zones.length,
      };
      onZonesChange([...zones, newZone]);
    }

    setZoneModalOpen(false);
  };

  const handleRemoveZone = (id: string) => {
    onZonesChange(zones.filter((z) => z.id !== id));
  };

  const handleLoadScheduleDefaults = () => {
    const loaded: AquaThrillPickupZoneItem[] = AQUATHRILL_PREDEFINED_ZONES.map((preset, idx) => ({
      id: `zone-preset-${idx}-${Date.now()}`,
      zoneName: preset.zoneName,
      morningPickupTime: preset.morningPickupTime,
      afternoonPickupTime: preset.afternoonPickupTime,
      morningPierArrival: preset.morningPierArrival,
      afternoonPierArrival: preset.afternoonPierArrival,
      surchargeAmount: preset.surchargeAmount,
      surchargeUnit: preset.surchargeUnit,
      hasPrivateTransfer: preset.hasPrivateTransfer,
      privateTransferCharge: preset.privateTransferCharge,
      currency: currency || "THB",
      isActive: true,
      sortOrder: idx,
      description: preset.description,
    }));
    onZonesChange(loaded);
  };

  return (
    <div className="space-y-6" data-testid="aquathrill-session-zone-section">
      {/* 1. Departure Sessions */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#176779] flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              <span>Departure Sessions</span>
            </h4>
            <p className="text-xs text-[#74818A] mt-0.5">
              Define daily morning and afternoon departure time slots.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={handleOpenAddSession}
            className="bg-[#176779] text-white hover:bg-[#135564] text-xs font-semibold gap-1.5 self-start sm:self-center"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Session
          </Button>
        </div>

        {sessions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#DDE3E6] p-4 text-center text-xs text-[#74818A]">
            No departure sessions added yet. Click &quot;Add Session&quot; to configure.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="flex items-center justify-between p-3 rounded-xl border border-[#EEF2F3] bg-white shadow-3xs"
              >
                <div>
                  <div className="font-semibold text-xs text-[#18282A]">{session.name}</div>
                  <div className="text-[11px] font-mono font-bold text-[#176779] mt-0.5">
                    {session.departureTime}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenEditSession(session)}
                    className="h-7 px-2 text-xs text-[#74818A]"
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveSession(session.id)}
                    className="h-7 px-2 text-xs text-[#74818A] hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Pickup Zones & Transfer Charges */}
      <div className="space-y-3 pt-4 border-t border-[#EEF2F3]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#176779] flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              <span>Pickup Zones &amp; Transfer Schedule</span>
            </h4>
            <p className="text-xs text-[#74818A] mt-0.5">
              Manage morning/afternoon pickup times, standard transfer charges, and private car options (+1,600 THB).
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-center">
            {zones.length === 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleLoadScheduleDefaults}
                className="text-xs border-[#E5EAED] text-[#176779]"
              >
                Load Official Client Schedule (11 Zones)
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              onClick={handleOpenAddZone}
              className="bg-[#176779] text-white hover:bg-[#135564] text-xs font-semibold gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Zone
            </Button>
          </div>
        </div>

        {zones.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#DDE3E6] p-4 text-center text-xs text-[#74818A]">
            No pickup zones configured. Click &quot;Load Official Client Schedule&quot; or &quot;Add Zone&quot; to configure zones.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#E5EAED]">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E5EAED] bg-[#FAFCFC] text-[11px] font-semibold text-[#74818A]">
                  <th className="py-2.5 px-3">Pickup Area</th>
                  <th className="py-2.5 px-3">Morning Pickup</th>
                  <th className="py-2.5 px-3">Afternoon Pickup</th>
                  <th className="py-2.5 px-3">Standard Transfer</th>
                  <th className="py-2.5 px-3">Private Transfer</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAED]">
                {zones.map((zone) => (
                  <tr key={zone.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-3 font-semibold text-[#18282A]">
                      {zone.zoneName}
                    </td>
                    <td className="py-2.5 px-3">
                      {zone.morningPickupTime ? (
                        <span className="font-mono text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                          {zone.morningPickupTime}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      {zone.afternoonPickupTime ? (
                        <span className="font-mono text-sky-800 bg-sky-50 px-1.5 py-0.5 rounded border border-sky-200">
                          {zone.afternoonPickupTime}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      {zone.surchargeAmount === 0 ? (
                        <span className="inline-flex rounded bg-emerald-100 text-emerald-800 px-1.5 py-0.5 text-[10px] font-bold">
                          FREE
                        </span>
                      ) : (
                        <span className="font-semibold text-[#18282A]">
                          +{formatPrice(zone.surchargeAmount, zone.currency || currency)}{" "}
                          <span className="text-[10px] text-[#74818A]">
                            {zone.surchargeUnit === "PER_PERSON" ? "/ Pax" : "/ Van"}
                          </span>
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      {zone.hasPrivateTransfer ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#176779] font-medium">
                          <Car className="h-3 w-3" />
                          <span>+{zone.privateTransferCharge || 1600} THB</span>
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400">N/A</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenEditZone(zone)}
                          className="h-7 px-2 text-xs text-[#74818A]"
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveZone(zone.id)}
                          className="h-7 px-2 text-xs text-[#74818A] hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Session Modal */}
      <Dialog
        isOpen={sessionModalOpen}
        onClose={() => setSessionModalOpen(false)}
        title={editingSessionId ? "Edit Departure Session" : "Add Departure Session"}
        size="sm"
      >
        <form onSubmit={handleSaveSession} className="space-y-3 pt-2">
          <div>
            <label className="block text-xs font-semibold text-[#18282A] mb-1">Session Name *</label>
            <Input
              value={sessionForm.name}
              onChange={(e) => setSessionForm((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. Morning Session"
              required
              className="h-9 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#18282A] mb-1">Departure Time (24h) *</label>
            <Input
              value={sessionForm.departureTime}
              onChange={(e) => setSessionForm((prev) => ({ ...prev, departureTime: e.target.value }))}
              placeholder="09:00"
              required
              className="h-9 text-xs font-mono"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-[#EEF2F3]">
            <Button type="button" variant="outline" size="sm" onClick={() => setSessionModalOpen(false)} className="text-xs">
              Cancel
            </Button>
            <Button type="submit" size="sm" className="bg-[#176779] text-white hover:bg-[#135564] text-xs font-semibold">
              Save Session
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Zone Modal */}
      <Dialog
        isOpen={zoneModalOpen}
        onClose={() => setZoneModalOpen(false)}
        title={editingZoneId ? "Edit Pickup Zone" : "Select Pickup Area / Zone"}
        size="md"
      >
        <form onSubmit={handleSaveZone} className="space-y-4 pt-2">
          {/* Predefined Zone Selection Dropdown */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#18282A]">
              Select Pickup Area / Zone *
            </label>

            {/* Search filter for predefined zones */}
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#74818A]" />
              <input
                type="text"
                value={zoneSearchQuery}
                onChange={(e) => setZoneSearchQuery(e.target.value)}
                placeholder="Search area (e.g. Patong, Kata, Maikhao)..."
                className="w-full h-8 pl-8 pr-3 text-xs border border-[#E5EAED] rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#176779]"
              />
            </div>

            {/* Dropdown select */}
            <CustomSelect<string>
              value={zoneForm.zoneName}
              onChange={(val) => handleSelectPredefinedZone(val)}
              searchable={true}
              searchPlaceholder="Search pickup zone (Patong, Kata, Laguna...)"
              options={AQUATHRILL_PREDEFINED_ZONES.map((pz) => {
                const isAlreadyAdded = zones.some(
                  (z) =>
                    z.id !== editingZoneId &&
                    z.zoneName.toLowerCase().trim() === pz.zoneName.toLowerCase().trim()
                );
                return {
                  value: pz.zoneName,
                  label: `${pz.zoneName} (${pz.chargeDisplay})${isAlreadyAdded ? " — [Added]" : ""}`,
                  disabled: isAlreadyAdded,
                };
              })}
              data-testid="select-pickup-zone-dropdown"
            />
            <p className="text-[11px] text-[#74818A]">
              Selecting a predefined zone automatically fills pickup times, standard transfer charges, and private transfer rules.
            </p>
          </div>

          {/* Auto-populated details card */}
          <div className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-3.5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E5EAED]">
              <span className="text-xs font-bold text-[#18282A] flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#176779]" />
                <span>{zoneForm.zoneName}</span>
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  zoneForm.surchargeAmount === 0
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {zoneForm.surchargeAmount === 0
                  ? "Standard: FREE"
                  : `Standard: +${formatPrice(zoneForm.surchargeAmount, currency)} ${
                      zoneForm.surchargeUnit === "PER_PERSON" ? "/ Pax" : "/ Van"
                    }`}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-medium text-[#74818A] mb-1">
                  Morning Pickup Time
                </label>
                <Input
                  value={zoneForm.morningPickupTime}
                  onChange={(e) =>
                    setZoneForm((prev) => ({ ...prev, morningPickupTime: e.target.value }))
                  }
                  placeholder="07:30"
                  className="h-8 text-xs font-mono bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#74818A] mb-1">
                  Afternoon Pickup Time
                </label>
                <Input
                  value={zoneForm.afternoonPickupTime}
                  onChange={(e) =>
                    setZoneForm((prev) => ({ ...prev, afternoonPickupTime: e.target.value }))
                  }
                  placeholder="12:30"
                  className="h-8 text-xs font-mono bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-medium text-[#74818A] mb-1">
                  Standard Surcharge (THB)
                </label>
                <Input
                  type="number"
                  min={0}
                  value={zoneForm.surchargeAmount}
                  onChange={(e) =>
                    setZoneForm((prev) => ({ ...prev, surchargeAmount: Number(e.target.value) }))
                  }
                  className="h-8 text-xs bg-white font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#74818A] mb-1">
                  Charge Unit
                </label>
                <CustomSelect<"PER_BOOKING" | "PER_PERSON" | "PER_VEHICLE">
                  value={zoneForm.surchargeUnit}
                  onChange={(val) =>
                    setZoneForm((prev) => ({ ...prev, surchargeUnit: val }))
                  }
                  options={[
                    { value: "PER_BOOKING", label: "FREE / Per Booking" },
                    { value: "PER_PERSON", label: "Per Person" },
                    { value: "PER_VEHICLE", label: "Per Van" },
                  ]}
                  data-testid="select-surcharge-unit"
                />
              </div>
            </div>

            {/* Private Transfer Settings */}
            <div className="pt-2 border-t border-[#E5EAED] space-y-2">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="hasPrivateTransfer"
                  checked={zoneForm.hasPrivateTransfer}
                  onCheckedChange={(checked) =>
                    setZoneForm((prev) => ({ ...prev, hasPrivateTransfer: Boolean(checked) }))
                  }
                />
                <label
                  htmlFor="hasPrivateTransfer"
                  className="text-xs font-semibold text-[#18282A] cursor-pointer"
                >
                  Private Transfer Option Available
                </label>
              </div>

              {zoneForm.hasPrivateTransfer && (
                <div className="flex items-center gap-3 pl-6">
                  <div className="flex-1">
                    <label className="block text-[10px] text-[#74818A] mb-0.5">
                      Private Transfer Fee (THB)
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={zoneForm.privateTransferCharge}
                      onChange={(e) =>
                        setZoneForm((prev) => ({
                          ...prev,
                          privateTransferCharge: Number(e.target.value),
                        }))
                      }
                      className="h-8 text-xs bg-white"
                    />
                  </div>
                  <div className="flex-1 pt-3 text-[11px] text-[#176779] font-medium">
                    {zoneForm.privateTransferCharge === 2000
                      ? "THB 2,000 / Van (Maikhao / Ao Por / Airport)"
                      : "THB 1,600 / Car (Standard Areas)"}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#EEF2F3]">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setZoneModalOpen(false)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              data-testid="save-pickup-zone-modal-btn"
              className="bg-[#176779] text-white hover:bg-[#135564] text-xs font-semibold"
            >
              {editingZoneId ? "Update Zone" : "Add Zone"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
