"use client";

import * as React from "react";
import { Plus, Trash2, Clock, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { CustomSelect } from "@/components/ui/custom-select";

export interface VehicleSessionItem {
  id: string;
  name: string;
  departureTime: string;
  capacity?: number;
  isActive: boolean;
  sortOrder: number;
}

export interface VehiclePickupZoneItem {
  id: string;
  zoneName: string;
  pickupTimes: string; // comma-separated, e.g. "08:30, 12:00, 14:30"
  surchargeAmount: number;
  surchargeUnit: "PER_BOOKING" | "PER_VEHICLE" | "PER_PERSON";
  minPax: number;
  payableOnDay: boolean;
  hasPrivateTransfer: boolean;
  privateTransferCharge: number;
  description: string;
  isActive: boolean;
}

export interface VehicleZoneSectionProps {
  sessions: VehicleSessionItem[];
  onSessionsChange: (sessions: VehicleSessionItem[]) => void;
  zones: VehiclePickupZoneItem[];
  onZonesChange: (zones: VehiclePickupZoneItem[]) => void;
  currency: string;
}

const SURCHARGE_UNIT_OPTIONS = [
  { value: "PER_BOOKING", label: "Per Booking" },
  { value: "PER_VEHICLE", label: "Per Vehicle / Van" },
  { value: "PER_PERSON", label: "Per Person" },
];

export function VehicleZoneSection({
  sessions,
  onSessionsChange,
  zones,
  onZonesChange,
  currency,
}: VehicleZoneSectionProps) {
  const handleAddSession = () => {
    onSessionsChange([
      ...sessions,
      {
        id: `slot-${Date.now()}`,
        name: `Session ${sessions.length + 1}`,
        departureTime: "08:30",
        isActive: true,
        sortOrder: sessions.length,
      },
    ]);
  };

  const handleAddZone = () => {
    onZonesChange([
      ...zones,
      {
        id: `zone-${Date.now()}`,
        zoneName: "",
        pickupTimes: "08:30, 12:00, 14:30",
        surchargeAmount: 0,
        surchargeUnit: "PER_BOOKING",
        minPax: 1,
        payableOnDay: false,
        hasPrivateTransfer: false,
        privateTransferCharge: 1500,
        description: "",
        isActive: true,
      },
    ]);
  };

  return (
    <div className="space-y-8" data-testid="vehicle-zone-section">
      {/* Departure / Pickup Time Slots */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#176779]" />
            <h3 className="text-sm font-bold text-[#18282A]">Pickup / Departure Time Slots</h3>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={handleAddSession} className="text-xs h-9">
            <Plus className="h-3.5 w-3.5 mr-1" /> Add Time Slot
          </Button>
        </div>

        <div className="space-y-2.5">
          {sessions.map((s) => (
            <div key={s.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-3">
              <div className="sm:col-span-5">
                <Input
                  value={s.name}
                  onChange={(e) =>
                    onSessionsChange(sessions.map((x) => (x.id === s.id ? { ...x, name: e.target.value } : x)))
                  }
                  placeholder="Session Label (e.g. Morning 08:30)"
                />
              </div>
              <div className="sm:col-span-4">
                <Input
                  value={s.departureTime}
                  onChange={(e) =>
                    onSessionsChange(sessions.map((x) => (x.id === s.id ? { ...x, departureTime: e.target.value } : x)))
                  }
                  placeholder="08:30"
                />
              </div>
              <div className="sm:col-span-3 flex items-center justify-between sm:justify-end gap-2">
                <Switch
                  checked={s.isActive}
                  onCheckedChange={(checked) =>
                    onSessionsChange(sessions.map((x) => (x.id === s.id ? { ...x, isActive: checked } : x)))
                  }
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onSessionsChange(sessions.filter((x) => x.id !== s.id))}
                  className="text-rose-600 hover:bg-rose-50 h-8 px-2"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pickup Zones & Transfer Policies */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#176779]" />
            <h3 className="text-sm font-bold text-[#18282A]">Pickup Zones &amp; Transfer Charges</h3>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={handleAddZone} className="text-xs h-9">
            <Plus className="h-3.5 w-3.5 mr-1" /> Add Pickup Zone
          </Button>
        </div>

        <div className="space-y-3">
          {zones.map((z) => (
            <div key={z.id} className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-[#18282A] block mb-1">Zone / Area Name *</label>
                  <Input
                    value={z.zoneName}
                    onChange={(e) =>
                      onZonesChange(zones.map((x) => (x.id === z.id ? { ...x, zoneName: e.target.value } : x)))
                    }
                    placeholder="e.g. Patong, Kata, Karon, Phuket Town"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                    Zone Pickup Times (comma-separated)
                  </label>
                  <Input
                    value={z.pickupTimes}
                    onChange={(e) =>
                      onZonesChange(zones.map((x) => (x.id === z.id ? { ...x, pickupTimes: e.target.value } : x)))
                    }
                    placeholder="08:30, 12:00, 14:30"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                    Transfer Charge ({currency})
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={z.surchargeAmount}
                    onChange={(e) =>
                      onZonesChange(
                        zones.map((x) =>
                          x.id === z.id ? { ...x, surchargeAmount: Math.max(0, Number(e.target.value) || 0) } : x
                        )
                      )
                    }
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#18282A] block mb-1">Surcharge Unit</label>
                  <CustomSelect
                    value={z.surchargeUnit}
                    onChange={(val) =>
                      onZonesChange(
                        zones.map((x) =>
                          x.id === z.id ? { ...x, surchargeUnit: val as VehiclePickupZoneItem["surchargeUnit"] } : x
                        )
                      )
                    }
                    options={SURCHARGE_UNIT_OPTIONS}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#18282A] block mb-1">Min Pax (for Per Person)</label>
                  <Input
                    type="number"
                    min={1}
                    value={z.minPax}
                    onChange={(e) =>
                      onZonesChange(
                        zones.map((x) => (x.id === z.id ? { ...x, minPax: Math.max(1, Number(e.target.value) || 1) } : x))
                      )
                    }
                  />
                </div>
                <div className="flex flex-col justify-end gap-1.5 pb-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#18282A]">Payable on the Day</span>
                    <Switch
                      checked={z.payableOnDay}
                      onCheckedChange={(checked) =>
                        onZonesChange(zones.map((x) => (x.id === z.id ? { ...x, payableOnDay: checked } : x)))
                      }
                    />
                  </div>
                  <span className="text-[10px] text-[#74818A]">
                    {z.payableOnDay ? "Excluded from online Omise payment" : "Collected online at checkout"}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EEF2F3]">
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-xs font-medium text-[#18282A] cursor-pointer">
                    <Switch
                      checked={z.hasPrivateTransfer}
                      onCheckedChange={(checked) =>
                        onZonesChange(zones.map((x) => (x.id === z.id ? { ...x, hasPrivateTransfer: checked } : x)))
                      }
                    />
                    Private Transfer Option
                  </label>
                  {z.hasPrivateTransfer && (
                    <Input
                      type="number"
                      min={0}
                      className="w-32 h-8 text-xs"
                      value={z.privateTransferCharge}
                      onChange={(e) =>
                        onZonesChange(
                          zones.map((x) =>
                            x.id === z.id
                              ? { ...x, privateTransferCharge: Math.max(0, Number(e.target.value) || 0) }
                              : x
                          )
                        )
                      }
                      placeholder="Private fee"
                    />
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onZonesChange(zones.filter((x) => x.id !== z.id))}
                  className="text-xs text-rose-600 hover:bg-rose-50 h-8 px-2"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" /> Remove Zone
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
