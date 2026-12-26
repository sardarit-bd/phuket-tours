"use client";

import * as React from "react";
import { useIsAdminRole } from "@/features/auth/hooks/use-is-admin";
import { Plus, Trash2, Ship, Clock, Users, DollarSign, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { CustomSelect } from "@/components/ui/custom-select";
import { Dialog } from "@/components/ui/dialog";
import { formatPrice } from "@/lib/utils";
import type { AquaThrillBoatOptionItem } from "./aquathrill-live-preview";

export interface AquaThrillBoatSectionProps {
  boats: AquaThrillBoatOptionItem[];
  onChange: (boats: AquaThrillBoatOptionItem[]) => void;
  currency: string;
}

const DEFAULT_BOAT_PRESETS: Omit<AquaThrillBoatOptionItem, "id">[] = [
  {
    name: "12 Ft Speedboat Charter (60 Min)",
    boatSize: "12 Ft",
    durationMinutes: 60,
    minPax: 1,
    maxCapacity: 2,
    sellingPrice: 3500,
    netPrice: 2800,
    currency: "THB",
    isActive: true,
    sortOrder: 0,
    description: "Self-drive or captained 12-foot private speedboat charter for 1 hour.",
  },
  {
    name: "12 Ft Speedboat Charter (120 Min)",
    boatSize: "12 Ft",
    durationMinutes: 120,
    minPax: 1,
    maxCapacity: 2,
    sellingPrice: 5500,
    netPrice: 4400,
    currency: "THB",
    isActive: true,
    sortOrder: 1,
    description: "Self-drive or captained 12-foot private speedboat charter for 2 hours.",
  },
  {
    name: "14 Ft Speedboat Charter (120 Min)",
    boatSize: "14 Ft",
    durationMinutes: 120,
    minPax: 1,
    maxCapacity: 4,
    sellingPrice: 7500,
    netPrice: 6000,
    currency: "THB",
    isActive: true,
    sortOrder: 2,
    description: "Medium 14-foot private speedboat charter accommodating up to 4 travelers.",
  },
  {
    name: "17 Ft Speedboat Charter (240 Min)",
    boatSize: "17 Ft",
    durationMinutes: 240,
    minPax: 1,
    maxCapacity: 6,
    sellingPrice: 12500,
    netPrice: 10000,
    currency: "THB",
    isActive: true,
    sortOrder: 3,
    description: "Full half-day 17-foot private speedboat charter accommodating up to 6 travelers.",
  },
];

export function AquaThrillBoatSection({
  boats,
  onChange,
  currency,
}: AquaThrillBoatSectionProps) {
  const isAdmin = useIsAdminRole();
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);

  const [formData, setFormData] = React.useState<{
    name: string;
    boatSize: string;
    durationMinutes: number;
    minPax: number;
    maxCapacity: number;
    sellingPrice: number;
    netPrice: number;
    description: string;
    isActive: boolean;
  }>({
    name: "",
    boatSize: "12 Ft",
    durationMinutes: 60,
    minPax: 1,
    maxCapacity: 2,
    sellingPrice: 3500,
    netPrice: 2800,
    description: "",
    isActive: true,
  });

  const handleOpenAdd = () => {
    setEditingId(null);
    setFormData({
      name: "12 Ft Speedboat Charter",
      boatSize: "12 Ft",
      durationMinutes: 60,
      minPax: 1,
      maxCapacity: 2,
      sellingPrice: 3500,
      netPrice: 2800,
      description: "",
      isActive: true,
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (boat: AquaThrillBoatOptionItem) => {
    setEditingId(boat.id);
    setFormData({
      name: boat.name,
      boatSize: boat.boatSize,
      durationMinutes: boat.durationMinutes,
      minPax: boat.minPax,
      maxCapacity: boat.maxCapacity,
      sellingPrice: boat.sellingPrice,
      netPrice: boat.netPrice,
      description: boat.description || "",
      isActive: boat.isActive,
    });
    setModalOpen(true);
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    if (editingId) {
      onChange(
        boats.map((b) =>
          b.id === editingId
            ? {
                ...b,
                name: formData.name.trim(),
                boatSize: formData.boatSize,
                durationMinutes: Number(formData.durationMinutes),
                minPax: Number(formData.minPax),
                maxCapacity: Number(formData.maxCapacity),
                sellingPrice: Number(formData.sellingPrice),
                netPrice: Number(formData.netPrice),
                description: formData.description.trim() || undefined,
                isActive: formData.isActive,
              }
            : b
        )
      );
    } else {
      const newBoat: AquaThrillBoatOptionItem = {
        id: `boat-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        name: formData.name.trim(),
        boatSize: formData.boatSize,
        durationMinutes: Number(formData.durationMinutes),
        minPax: Number(formData.minPax),
        maxCapacity: Number(formData.maxCapacity),
        sellingPrice: Number(formData.sellingPrice),
        netPrice: Number(formData.netPrice),
        currency: currency || "THB",
        description: formData.description.trim() || undefined,
        isActive: formData.isActive,
        sortOrder: boats.length,
      };
      onChange([...boats, newBoat]);
    }

    setModalOpen(false);
  };

  const handleRemove = (id: string) => {
    onChange(boats.filter((b) => b.id !== id));
  };

  const handleToggleActive = (id: string) => {
    onChange(boats.map((b) => (b.id === id ? { ...b, isActive: !b.isActive } : b)));
  };

  const handleLoadDefaults = () => {
    const loaded: AquaThrillBoatOptionItem[] = DEFAULT_BOAT_PRESETS.map((preset, idx) => ({
      ...preset,
      id: `boat-preset-${idx}-${Date.now()}`,
    }));
    onChange(loaded);
  };

  return (
    <div className="space-y-4" data-testid="aquathrill-boat-section">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#18282A] flex items-center gap-2">
            <Ship className="h-4 w-4 text-[#176779]" />
            <span>Speedboat Options &amp; Variants</span>
          </h3>
          <p className="text-xs text-[#74818A] mt-0.5">
            Configure speedboat sizes (12 Ft, 14 Ft, 17 Ft), charter duration, selling prices, and net costs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {boats.length === 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleLoadDefaults}
              className="text-xs border-[#E5EAED] text-[#176779]"
            >
              Load Client Reference Boats
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            onClick={handleOpenAdd}
            className="bg-[#176779] text-white hover:bg-[#135564] text-xs font-semibold gap-1.5"
            data-testid="add-boat-option-btn"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Boat Option
          </Button>
        </div>
      </div>

      {boats.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#DDE3E6] p-8 text-center bg-[#FAFCFC]">
          <Ship className="h-8 w-8 text-[#A0ACB2] mx-auto mb-2 opacity-50" />
          <p className="text-xs font-semibold text-[#18282A]">No speedboat options configured</p>
          <p className="text-[11px] text-[#74818A] mt-1">
            Add at least one speedboat variant (e.g., 12 Ft for 60 min at 3,500 THB) so travelers can select and book.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E5EAED]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E5EAED] bg-[#FAFCFC] text-[11px] font-semibold text-[#74818A]">
                <th className="py-2.5 px-3">Boat Option / Size</th>
                <th className="py-2.5 px-3">Duration</th>
                <th className="py-2.5 px-3">Max Capacity</th>
                <th className="py-2.5 px-3">Selling Price (THB)</th>
                <th className="py-2.5 px-3">Net Cost (Internal)</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EAED]">
              {boats.map((boat) => (
                <tr key={boat.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-[#18282A]">{boat.name}</div>
                    <span className="inline-flex rounded bg-[#176779]/10 text-[#176779] px-1.5 py-0.2 text-[10px] font-bold">
                      {boat.boatSize}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-[#74818A]">
                    {boat.durationMinutes} minutes ({Math.round(boat.durationMinutes / 60)}h)
                  </td>
                  <td className="py-2.5 px-3 font-medium text-[#18282A]">
                    Max {boat.maxCapacity} Pax
                  </td>
                  <td className="py-2.5 px-3 font-bold text-[#176779]">
                    {formatPrice(boat.sellingPrice, boat.currency || currency)}
                  </td>
                  <td className="py-2.5 px-3 text-slate-500 font-mono">
                    {boat.netPrice ? formatPrice(boat.netPrice, boat.currency || currency) : "—"}
                  </td>
                  <td className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(boat.id)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold transition-all ${
                        boat.isActive
                          ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                          : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                      }`}
                    >
                      {boat.isActive ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenEdit(boat)}
                        className="h-7 px-2 text-xs text-[#74818A] hover:text-[#176779]"
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemove(boat.id)}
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

      {/* MODAL: Add/Edit Speedboat Option */}
      <Dialog
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Speedboat Option" : "Add Speedboat Option"}
        description="Configure boat size variant, duration, capacity, selling price, and internal net price."
        size="md"
      >
        <form onSubmit={handleSaveModal} className="space-y-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-[#18282A] mb-1">
              Option Title *
            </label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. 12 Ft Speedboat Charter (60 Min)"
              required
              className="h-9 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#18282A] mb-1">
                Boat Size
              </label>
              <CustomSelect<string>
                value={formData.boatSize}
                onChange={(val) => setFormData((prev) => ({ ...prev, boatSize: val }))}
                options={[
                  { value: "12 Ft", label: "12 Ft Speedboat" },
                  { value: "14 Ft", label: "14 Ft Speedboat" },
                  { value: "17 Ft", label: "17 Ft Speedboat" },
                  { value: "Custom", label: "Other / Custom" },
                ]}
                data-testid="select-boat-size"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#18282A] mb-1">
                Duration (Minutes) *
              </label>
              <Input
                type="number"
                min={15}
                step={15}
                value={formData.durationMinutes}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, durationMinutes: Number(e.target.value) }))
                }
                required
                className="h-9 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#18282A] mb-1">
                Max Capacity (Pax) *
              </label>
              <Input
                type="number"
                min={1}
                max={50}
                value={formData.maxCapacity}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, maxCapacity: Number(e.target.value) }))
                }
                required
                className="h-9 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#18282A] mb-1">
                Min Travelers
              </label>
              <Input
                type="number"
                min={1}
                value={formData.minPax}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, minPax: Number(e.target.value) }))
                }
                className="h-9 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#18282A] mb-1">
                Customer Selling Price (THB) *
              </label>
              <Input
                type="number"
                min={0}
                step={50}
                value={formData.sellingPrice}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, sellingPrice: Number(e.target.value) }))
                }
                required
                className="h-9 text-xs font-bold text-[#176779]"
              />
            </div>

            {isAdmin && (
              <div>
                <label className="block text-xs font-semibold text-[#18282A] mb-1">
                  Net Cost Price (THB)
                </label>
                <Input
                  type="number"
                  min={0}
                  step={50}
                  value={formData.netPrice}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, netPrice: Number(e.target.value) }))
                  }
                  className="h-9 text-xs"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 pt-2">
            <Checkbox
              id="boatIsActive"
              checked={formData.isActive}
              onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, isActive: Boolean(checked) }))}
            />
            <label htmlFor="boatIsActive" className="text-xs font-medium text-[#18282A] cursor-pointer">
              Active and bookable by customers
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF2F3]">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalOpen(false)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              className="bg-[#176779] text-white hover:bg-[#135564] text-xs font-semibold"
            >
              {editingId ? "Update Option" : "Add Option"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
