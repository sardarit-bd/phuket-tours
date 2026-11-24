"use client";

import * as React from "react";
import { Plus, Trash2, Clock, MapPin, Car, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { formatPrice } from "@/lib/utils";
import type { AquaThrillDepartureSessionItem, AquaThrillPickupZoneItem } from "./aquathrill-live-preview";

export interface AquaThrillSessionZoneSectionProps {
  sessions: AquaThrillDepartureSessionItem[];
  onSessionsChange: (sessions: AquaThrillDepartureSessionItem[]) => void;
  zones: AquaThrillPickupZoneItem[];
  onZonesChange: (zones: AquaThrillPickupZoneItem[]) => void;
  currency: string;
}

const DEFAULT_SCHEDULE_PRESETS: Omit<AquaThrillPickupZoneItem, "id">[] = [
  {
    zoneName: "Maikhao, Nai Yang, Nai Thon",
    morningPickupTime: "07:00",
    afternoonPickupTime: "12:00",
    morningPierArrival: "08:30 AM",
    afternoonPierArrival: "12:30 PM",
    surchargeAmount: 2000,
    surchargeUnit: "PER_BOOKING",
    hasPrivateTransfer: true,
    privateTransferCharge: 1600,
    currency: "THB",
    isActive: true,
    sortOrder: 0,
    description: "Standard Van 2,000 THB; Private Car 1,600 THB",
  },
  {
    zoneName: "Ao Por, Layan, Airport",
    morningPickupTime: "07:15",
    afternoonPickupTime: "12:15",
    morningPierArrival: "08:30 AM",
    afternoonPierArrival: "12:30 PM",
    surchargeAmount: 2000,
    surchargeUnit: "PER_BOOKING",
    hasPrivateTransfer: true,
    privateTransferCharge: 1600,
    currency: "THB",
    isActive: true,
    sortOrder: 1,
    description: "Standard Van 2,000 THB; Private Car 1,600 THB",
  },
  {
    zoneName: "Laguna, Bangtao, Surin Beach",
    morningPickupTime: "07:30",
    afternoonPickupTime: "12:00",
    morningPierArrival: "08:30 AM",
    afternoonPierArrival: "12:30 PM",
    surchargeAmount: 250,
    surchargeUnit: "PER_PERSON",
    hasPrivateTransfer: true,
    privateTransferCharge: 1600,
    currency: "THB",
    isActive: true,
    sortOrder: 2,
    description: "250 THB / Person; Private Car 1,600 THB",
  },
  {
    zoneName: "Kamala, Naka Lay",
    morningPickupTime: "07:15",
    afternoonPickupTime: "12:15",
    morningPierArrival: "08:30 AM",
    afternoonPierArrival: "12:30 PM",
    surchargeAmount: 250,
    surchargeUnit: "PER_PERSON",
    hasPrivateTransfer: true,
    privateTransferCharge: 1600,
    currency: "THB",
    isActive: true,
    sortOrder: 3,
    description: "250 THB / Person; Private Car 1,600 THB",
  },
  {
    zoneName: "Cape Panwa, Ao Yon",
    morningPickupTime: "07:30",
    afternoonPickupTime: "12:30",
    morningPierArrival: "08:30 AM",
    afternoonPierArrival: "12:30 PM",
    surchargeAmount: 250,
    surchargeUnit: "PER_PERSON",
    hasPrivateTransfer: true,
    privateTransferCharge: 1600,
    currency: "THB",
    isActive: true,
    sortOrder: 4,
    description: "250 THB / Person; Private Car 1,600 THB",
  },
  {
    zoneName: "Rawai, Nai Harn, Sai Yuan",
    morningPickupTime: "07:30",
    afternoonPickupTime: "12:30",
    morningPierArrival: "08:30 AM",
    afternoonPierArrival: "12:30 PM",
    surchargeAmount: 250,
    surchargeUnit: "PER_PERSON",
    hasPrivateTransfer: true,
    privateTransferCharge: 1600,
    currency: "THB",
    isActive: true,
    sortOrder: 5,
    description: "250 THB / Person; Private Car 1,600 THB",
  },
  {
    zoneName: "Boat Lagoon, Leam Hin, Koh Kaew",
    morningPickupTime: "08:30",
    afternoonPickupTime: "13:30",
    morningPierArrival: "08:30 AM",
    afternoonPierArrival: "12:30 PM",
    surchargeAmount: 0,
    surchargeUnit: "PER_BOOKING",
    hasPrivateTransfer: true,
    privateTransferCharge: 1600,
    currency: "THB",
    isActive: true,
    sortOrder: 6,
    description: "Free Included Transfer; Private Car 1,600 THB",
  },
  {
    zoneName: "Patong, Kalim, Tri Trang",
    morningPickupTime: "07:30",
    afternoonPickupTime: "12:30",
    morningPierArrival: "08:30 AM",
    afternoonPierArrival: "12:30 PM",
    surchargeAmount: 0,
    surchargeUnit: "PER_BOOKING",
    hasPrivateTransfer: true,
    privateTransferCharge: 1600,
    currency: "THB",
    isActive: true,
    sortOrder: 7,
    description: "Free Included Transfer; Private Car 1,600 THB",
  },
  {
    zoneName: "Kata, Karon",
    morningPickupTime: "07:15",
    afternoonPickupTime: "12:15",
    morningPierArrival: "08:30 AM",
    afternoonPierArrival: "12:30 PM",
    surchargeAmount: 0,
    surchargeUnit: "PER_BOOKING",
    hasPrivateTransfer: true,
    privateTransferCharge: 1600,
    currency: "THB",
    isActive: true,
    sortOrder: 8,
    description: "Free Included Transfer; Private Car 1,600 THB",
  },
  {
    zoneName: "Chalong",
    morningPickupTime: "07:45",
    afternoonPickupTime: "12:45",
    morningPierArrival: "08:30 AM",
    afternoonPierArrival: "12:30 PM",
    surchargeAmount: 0,
    surchargeUnit: "PER_BOOKING",
    hasPrivateTransfer: true,
    privateTransferCharge: 1600,
    currency: "THB",
    isActive: true,
    sortOrder: 9,
    description: "Free Included Transfer; Private Car 1,600 THB",
  },
  {
    zoneName: "Phuket Town, Rassada",
    morningPickupTime: "08:00",
    afternoonPickupTime: "13:00",
    morningPierArrival: "08:30 AM",
    afternoonPierArrival: "12:30 PM",
    surchargeAmount: 0,
    surchargeUnit: "PER_BOOKING",
    hasPrivateTransfer: true,
    privateTransferCharge: 1600,
    currency: "THB",
    isActive: true,
    sortOrder: 10,
    description: "Free Included Transfer; Private Car 1,600 THB",
  },
  {
    zoneName: "Siray Bay",
    morningPickupTime: "08:00",
    afternoonPickupTime: "13:00",
    morningPierArrival: "08:30 AM",
    afternoonPierArrival: "12:30 PM",
    surchargeAmount: 0,
    surchargeUnit: "PER_BOOKING",
    hasPrivateTransfer: true,
    privateTransferCharge: 1600,
    currency: "THB",
    isActive: true,
    sortOrder: 11,
    description: "Free Included Transfer; Private Car 1,600 THB",
  },
];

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
    setZoneForm({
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
    setZoneModalOpen(true);
  };

  const handleOpenEditZone = (zone: AquaThrillPickupZoneItem) => {
    setEditingZoneId(zone.id);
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

  const handleSaveZone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneForm.zoneName.trim()) return;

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
    const loaded: AquaThrillPickupZoneItem[] = DEFAULT_SCHEDULE_PRESETS.map((preset, idx) => ({
      ...preset,
      id: `zone-preset-${idx}-${Date.now()}`,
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
                Load Official Client Schedule (12 Zones)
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
            No pickup zones configured. Click &quot;Load Official Client Schedule&quot; to auto-populate the client-verified reference schedule.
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
        title={editingZoneId ? "Edit Pickup Zone" : "Add Pickup Zone"}
        size="md"
      >
        <form onSubmit={handleSaveZone} className="space-y-3 pt-2">
          <div>
            <label className="block text-xs font-semibold text-[#18282A] mb-1">Area / Zone Name *</label>
            <Input
              value={zoneForm.zoneName}
              onChange={(e) => setZoneForm((prev) => ({ ...prev, zoneName: e.target.value }))}
              placeholder="e.g. Patong, Kata, Rawai"
              required
              className="h-9 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#18282A] mb-1">Morning Pickup Time</label>
              <Input
                value={zoneForm.morningPickupTime}
                onChange={(e) => setZoneForm((prev) => ({ ...prev, morningPickupTime: e.target.value }))}
                placeholder="07:30"
                className="h-9 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#18282A] mb-1">Afternoon Pickup Time</label>
              <Input
                value={zoneForm.afternoonPickupTime}
                onChange={(e) => setZoneForm((prev) => ({ ...prev, afternoonPickupTime: e.target.value }))}
                placeholder="12:30"
                className="h-9 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#18282A] mb-1">Standard Surcharge (THB)</label>
              <Input
                type="number"
                min={0}
                value={zoneForm.surchargeAmount}
                onChange={(e) => setZoneForm((prev) => ({ ...prev, surchargeAmount: Number(e.target.value) }))}
                className="h-9 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#18282A] mb-1">Charge Unit</label>
              <select
                value={zoneForm.surchargeUnit}
                onChange={(e) => setZoneForm((prev) => ({ ...prev, surchargeUnit: e.target.value as any }))}
                className="w-full h-9 px-3 text-xs border border-[#E5EAED] rounded-xl bg-white focus:ring-1 focus:ring-[#176779]"
              >
                <option value="PER_BOOKING">Per Booking / Van</option>
                <option value="PER_PERSON">Per Person</option>
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-[#EEF2F3]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={zoneForm.hasPrivateTransfer}
                onChange={(e) => setZoneForm((prev) => ({ ...prev, hasPrivateTransfer: e.target.checked }))}
                className="rounded text-[#176779] focus:ring-[#176779]"
              />
              <span className="text-xs font-semibold text-[#18282A]">Private Car Transfer Option Available</span>
            </label>
            {zoneForm.hasPrivateTransfer && (
              <div className="mt-2 pl-6">
                <label className="block text-[11px] text-[#74818A] mb-1">Private Transfer Fee (THB)</label>
                <Input
                  type="number"
                  min={0}
                  value={zoneForm.privateTransferCharge}
                  onChange={(e) => setZoneForm((prev) => ({ ...prev, privateTransferCharge: Number(e.target.value) }))}
                  className="h-8 text-xs w-48"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF2F3]">
            <Button type="button" variant="outline" size="sm" onClick={() => setZoneModalOpen(false)} className="text-xs">
              Cancel
            </Button>
            <Button type="submit" size="sm" className="bg-[#176779] text-white hover:bg-[#135564] text-xs font-semibold">
              Save Zone
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
