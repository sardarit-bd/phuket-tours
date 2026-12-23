"use client";

import * as React from "react";
import { GripVertical, MapPin, Plus, RotateCcw, Save, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useGetGlobalPickupZonesQuery,
  useCreateGlobalPickupZoneMutation,
  useUpdateGlobalPickupZoneMutation,
  useReorderGlobalPickupZonesMutation,
  useRestoreDefaultGlobalPickupZonesMutation,
} from "../../api/admin-api";
import type { GlobalPickupZone, PickupTransferType } from "../../types/product-builder";

interface PickupLocationsSettingsTabProps {
  onSuccess?: (message: string) => void;
  onError?: (message: string) => void;
}

interface ZoneDraftForm {
  zoneName: string;
  morningPickupTime: string;
  afternoonPickupTime: string;
  transferType: PickupTransferType;
  surchargeAmount: number;
  privateTransferCharge: number | null;
  isActive: boolean;
}

const EMPTY_FORM: ZoneDraftForm = {
  zoneName: "",
  morningPickupTime: "",
  afternoonPickupTime: "",
  transferType: "FREE",
  surchargeAmount: 0,
  privateTransferCharge: null,
  isActive: true,
};

function inferTransferType(zone: GlobalPickupZone): PickupTransferType {
  const surcharge = Number(zone.surchargeAmount ?? zone.surcharge ?? 0);
  const priv = Number(zone.privateTransferCharge ?? zone.privateTransferPrice ?? 0);
  if (surcharge > 0) return "PAID";
  if (priv > 0) return "PRIVATE";
  return "FREE";
}

function toDraftForm(zone: GlobalPickupZone): ZoneDraftForm {
  return {
    zoneName: zone.zoneName,
    morningPickupTime: zone.morningPickupTime ?? "",
    afternoonPickupTime: zone.afternoonPickupTime ?? "",
    transferType: inferTransferType(zone),
    surchargeAmount: Number(zone.surchargeAmount ?? zone.surcharge ?? 0),
    privateTransferCharge:
      zone.privateTransferCharge !== null && zone.privateTransferCharge !== undefined
        ? Number(zone.privateTransferCharge)
        : null,
    isActive: zone.isActive !== false,
  };
}

function toApiPayload(form: ZoneDraftForm) {
  return {
    zoneName: form.zoneName.trim(),
    morningPickupTime: form.morningPickupTime.trim() || null,
    afternoonPickupTime: form.afternoonPickupTime.trim() || null,
    surchargeAmount: form.transferType === "PAID" ? Math.max(0, Number(form.surchargeAmount) || 0) : 0,
    hasPrivateTransfer:
      form.transferType === "PRIVATE" ||
      Boolean(form.privateTransferCharge && form.privateTransferCharge > 0),
    privateTransferCharge:
      form.transferType === "FREE"
        ? null
        : form.privateTransferCharge !== null && form.privateTransferCharge > 0
          ? Number(form.privateTransferCharge)
          : null,
    isActive: form.isActive,
  };
}

export function PickupLocationsSettingsTab({
  onSuccess,
  onError,
}: PickupLocationsSettingsTabProps) {
  const { data, isLoading, isError, refetch } = useGetGlobalPickupZonesQuery({
    includeInactive: true,
  });
  const [createZone, { isLoading: isCreating }] = useCreateGlobalPickupZoneMutation();
  const [updateZone, { isLoading: isUpdating }] = useUpdateGlobalPickupZoneMutation();
  const [reorderZones, { isLoading: isReordering }] = useReorderGlobalPickupZonesMutation();
  const [restoreDefaults, { isLoading: isRestoring }] =
    useRestoreDefaultGlobalPickupZonesMutation();

  const zones: GlobalPickupZone[] = data?.data ?? [];

  const [showAddForm, setShowAddForm] = React.useState(false);
  const [newForm, setNewForm] = React.useState<ZoneDraftForm>(EMPTY_FORM);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editForm, setEditForm] = React.useState<ZoneDraftForm>(EMPTY_FORM);
  const [draggedIndex, setDraggedIndex] = React.useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = React.useState<number | null>(null);
  const touchDragFromRef = React.useRef<number | null>(null);
  const cardRefs = React.useRef<Map<number, HTMLDivElement>>(new Map());

  const handleRestoreDefaults = async () => {
    try {
      const res = await restoreDefaults().unwrap();
      const created = res.summary?.created ?? 0;
      onSuccess?.(
        created > 0
          ? `Restored ${created} standard global pickup location(s).`
          : "All standard global pickup locations are already present."
      );
    } catch {
      onError?.("Failed to restore default global pickup locations.");
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.zoneName.trim()) {
      onError?.("Location name is required.");
      return;
    }
    try {
      await createZone(toApiPayload(newForm)).unwrap();
      setNewForm(EMPTY_FORM);
      setShowAddForm(false);
      onSuccess?.("Global pickup location created for future packages.");
    } catch {
      onError?.("Failed to create global pickup location.");
    }
  };

  const handleStartEdit = (zone: GlobalPickupZone) => {
    setEditingId(zone.id);
    setEditForm(toDraftForm(zone));
  };

  const handleSaveEdit = async (zoneId: string) => {
    if (!editForm.zoneName.trim()) {
      onError?.("Location name is required.");
      return;
    }
    try {
      await updateZone({ zoneId, ...toApiPayload(editForm) }).unwrap();
      setEditingId(null);
      onSuccess?.("Global pickup location updated.");
    } catch {
      onError?.("Failed to update global pickup location.");
    }
  };

  const handleToggleActive = async (zone: GlobalPickupZone) => {
    try {
      await updateZone({ zoneId: zone.id, isActive: !zone.isActive }).unwrap();
      onSuccess?.(
        !zone.isActive
          ? `${zone.zoneName} activated for future packages.`
          : `${zone.zoneName} deactivated.`
      );
    } catch {
      onError?.("Failed to update location status.");
    }
  };

  const handleReorder = async (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= zones.length ||
      toIndex >= zones.length
    ) {
      return;
    }
    const next = [...zones];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);

    try {
      await reorderZones({ orderedIds: next.map((z) => z.id) }).unwrap();
      onSuccess?.("Global pickup location order saved.");
    } catch {
      onError?.("Failed to save global pickup location order.");
    }
  };

  const handleTouchStart = (idx: number) => {
    touchDragFromRef.current = idx;
    setDraggedIndex(idx);
    setDragOverIndex(idx);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchDragFromRef.current === null) return;
    const touch = e.touches[0];
    if (!touch) return;
    for (const [idx, el] of cardRefs.current.entries()) {
      const rect = el.getBoundingClientRect();
      if (touch.clientY >= rect.top && touch.clientY <= rect.bottom) {
        if (dragOverIndex !== idx) setDragOverIndex(idx);
        break;
      }
    }
  };

  const handleTouchEnd = () => {
    const fromIdx = touchDragFromRef.current;
    const toIdx = dragOverIndex;
    touchDragFromRef.current = null;
    setDraggedIndex(null);
    setDragOverIndex(null);
    if (fromIdx !== null && toIdx !== null && fromIdx !== toIdx) {
      void handleReorder(fromIdx, toIdx);
    }
  };

  const activeCount = zones.filter((z) => z.isActive !== false).length;

  return (
    <div className="space-y-6" data-testid="pickup-locations-settings-tab">
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#176779]" />
              <h2 className="text-base font-bold text-[#18282A]">
                Global Default Pickup Locations
              </h2>
              <span className="rounded-full bg-[#E8F6F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#176779]">
                {activeCount} Active / {zones.length} Total
              </span>
            </div>
            <p className="text-xs text-[#74818A]">
              Manage shared pickup locations loaded by default in the Product Builder. Package-specific overrides remain independent.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleRestoreDefaults}
              disabled={isRestoring}
              data-testid="restore-default-global-pickup-button"
              className="inline-flex items-center gap-1.5 rounded-xl border-[#C9D6D8] px-3 py-1.5 text-xs font-semibold text-[#176779] hover:bg-[#E8F6F8] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isRestoring ? "Restoring..." : "Restore Defaults"}</span>
            </Button>
            <Button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              data-testid="add-global-pickup-button"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#176779] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#125261] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Location</span>
            </Button>
          </div>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleCreate}
            data-testid="add-global-pickup-form"
            className="rounded-xl border border-[#176779]/30 bg-[#F7FBFC] p-4 space-y-3"
          >
            <h3 className="text-xs font-bold text-[#18282A]">New Global Pickup Location</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#526069]">
                  Location Name *
                </label>
                <Input
                  value={newForm.zoneName}
                  onChange={(e) => setNewForm({ ...newForm, zoneName: e.target.value })}
                  placeholder="e.g., Patong"
                  data-testid="new-global-pickup-name"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#526069]">
                  Morning Pickup Time
                </label>
                <Input
                  value={newForm.morningPickupTime}
                  onChange={(e) => setNewForm({ ...newForm, morningPickupTime: e.target.value })}
                  placeholder="e.g., 08:00 AM"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#526069]">
                  Afternoon Pickup Time
                </label>
                <Input
                  value={newForm.afternoonPickupTime}
                  onChange={(e) => setNewForm({ ...newForm, afternoonPickupTime: e.target.value })}
                  placeholder="e.g., 12:00 PM"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#526069]">
                  Transfer Type
                </label>
                <select
                  value={newForm.transferType}
                  onChange={(e) =>
                    setNewForm({ ...newForm, transferType: e.target.value as PickupTransferType })
                  }
                  className="h-9 w-full rounded-md border border-[#E5EAED] bg-white px-2.5 text-xs font-medium text-[#18282A]"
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
                  disabled={newForm.transferType !== "PAID"}
                  value={newForm.transferType === "PAID" ? newForm.surchargeAmount : 0}
                  onChange={(e) =>
                    setNewForm({ ...newForm, surchargeAmount: Math.max(0, Number(e.target.value) || 0) })
                  }
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#526069]">
                  Private Transfer Price (THB)
                </label>
                <Input
                  type="number"
                  min={0}
                  disabled={newForm.transferType === "FREE"}
                  value={newForm.transferType === "FREE" ? "" : (newForm.privateTransferCharge ?? "")}
                  onChange={(e) =>
                    setNewForm({
                      ...newForm,
                      privateTransferCharge:
                        e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  placeholder="Optional"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowAddForm(false);
                  setNewForm(EMPTY_FORM);
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isCreating}
                data-testid="save-new-global-pickup-button"
                className="bg-[#176779] text-white hover:bg-[#125261]"
              >
                <Save className="h-3.5 w-3.5 mr-1" />
                {isCreating ? "Saving..." : "Save Location"}
              </Button>
            </div>
          </form>
        )}

        {isLoading && <p className="text-xs text-[#74818A]">Loading global pickup locations...</p>}

        {isError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 flex items-center justify-between text-xs text-red-700">
            <span>Failed to load global pickup locations.</span>
            <Button type="button" size="sm" variant="outline" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        )}

        {!isLoading && !isError && zones.length === 0 && (
          <div className="rounded-xl border border-dashed border-[#C9D6D8] bg-[#F8FAFB] p-6 text-center space-y-2">
            <p className="text-sm font-medium text-[#18282A]">
              No global pickup locations configured yet.
            </p>
            <p className="text-xs text-[#74818A]">
              Click &ldquo;Restore Defaults&rdquo; to populate the standard Phuket pickup areas, or add locations manually.
            </p>
          </div>
        )}

        {!isLoading && !isError && zones.length > 0 && (
          <div className="space-y-2.5" data-testid="global-pickup-list">
            {zones.map((zone, idx) => {
              const isEditing = editingId === zone.id;
              const isDragging = draggedIndex === idx;
              const isDragTarget =
                dragOverIndex === idx && draggedIndex !== null && draggedIndex !== idx;

              return (
                <div
                  key={zone.id}
                  ref={(el) => {
                    if (el) cardRefs.current.set(idx, el);
                    else cardRefs.current.delete(idx);
                  }}
                  draggable={!isEditing && !isReordering}
                  onDragStart={(e) => {
                    setDraggedIndex(idx);
                    setDragOverIndex(idx);
                    e.dataTransfer.effectAllowed = "move";
                    try {
                      e.dataTransfer.setData("text/plain", String(idx));
                    } catch {
                      // ignore
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverIndex !== idx) setDragOverIndex(idx);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const fromIdx =
                      draggedIndex !== null
                        ? draggedIndex
                        : Number.parseInt(e.dataTransfer.getData("text/plain"), 10);
                    setDraggedIndex(null);
                    setDragOverIndex(null);
                    if (Number.isFinite(fromIdx) && fromIdx !== idx) {
                      void handleReorder(fromIdx, idx);
                    }
                  }}
                  onDragEnd={() => {
                    setDraggedIndex(null);
                    setDragOverIndex(null);
                  }}
                  data-testid={`global-pickup-card-${zone.id}`}
                  className={`rounded-xl border p-4 transition-all ${
                    zone.isActive !== false
                      ? "border-[#E5EAED] bg-[#F8FAFB]"
                      : "border-[#E5EAED] bg-white opacity-65"
                  } ${
                    isDragging
                      ? "opacity-50 ring-2 ring-[#176779]/40"
                      : isDragTarget
                        ? "ring-2 ring-[#176779] border-[#176779] bg-[#E8F6F8]/50"
                        : ""
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        data-testid={`global-pickup-drag-${zone.id}`}
                        aria-label={`Drag to reorder ${zone.zoneName}. Use Up or Down arrow keys to move.`}
                        onTouchStart={() => handleTouchStart(idx)}
                        onTouchMove={handleTouchMove}
                        onTouchEnd={handleTouchEnd}
                        onKeyDown={(e) => {
                          if (e.key === "ArrowUp" && idx > 0) {
                            e.preventDefault();
                            void handleReorder(idx, idx - 1);
                          } else if (e.key === "ArrowDown" && idx < zones.length - 1) {
                            e.preventDefault();
                            void handleReorder(idx, idx + 1);
                          }
                        }}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#74818A] hover:bg-white hover:text-[#176779] cursor-grab active:cursor-grabbing touch-none"
                      >
                        <GripVertical className="h-4 w-4" />
                      </button>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[#18282A]">
                            {zone.zoneName}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              zone.isActive !== false
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {zone.isActive !== false ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <p className="text-xs text-[#74818A] mt-0.5">
                          AM {zone.morningPickupTime || "—"} · PM {zone.afternoonPickupTime || "—"} ·{" "}
                          {Number(zone.surchargeAmount ?? 0) > 0
                            ? `${Number(zone.surchargeAmount).toLocaleString()} THB`
                            : Number(zone.privateTransferCharge ?? 0) > 0
                              ? `Private: ${Number(zone.privateTransferCharge).toLocaleString()} THB`
                              : "Free"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleActive(zone)}
                        disabled={isUpdating}
                        className="h-7 text-xs cursor-pointer"
                      >
                        {zone.isActive !== false ? "Deactivate" : "Activate"}
                      </Button>
                      {!isEditing && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleStartEdit(zone)}
                          data-testid={`edit-global-pickup-${zone.id}`}
                          className="h-7 text-xs text-[#176779] border-[#C9D6D8] cursor-pointer"
                        >
                          Edit
                        </Button>
                      )}
                    </div>
                  </div>

                  {isEditing && (
                    <div className="mt-3 pt-3 border-t border-[#E5EAED] space-y-3">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-[#526069]">
                            Location Name *
                          </label>
                          <Input
                            value={editForm.zoneName}
                            onChange={(e) => setEditForm({ ...editForm, zoneName: e.target.value })}
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-[#526069]">
                            Morning Pickup Time
                          </label>
                          <Input
                            value={editForm.morningPickupTime}
                            onChange={(e) =>
                              setEditForm({ ...editForm, morningPickupTime: e.target.value })
                            }
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-[#526069]">
                            Afternoon Pickup Time
                          </label>
                          <Input
                            value={editForm.afternoonPickupTime}
                            onChange={(e) =>
                              setEditForm({ ...editForm, afternoonPickupTime: e.target.value })
                            }
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-[#526069]">
                            Transfer Type
                          </label>
                          <select
                            value={editForm.transferType}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                transferType: e.target.value as PickupTransferType,
                              })
                            }
                            className="h-9 w-full rounded-md border border-[#E5EAED] bg-white px-2.5 text-xs font-medium text-[#18282A]"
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
                            disabled={editForm.transferType !== "PAID"}
                            value={editForm.transferType === "PAID" ? editForm.surchargeAmount : 0}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                surchargeAmount: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-[#526069]">
                            Private Transfer Price (THB)
                          </label>
                          <Input
                            type="number"
                            min={0}
                            disabled={editForm.transferType === "FREE"}
                            value={
                              editForm.transferType === "FREE"
                                ? ""
                                : (editForm.privateTransferCharge ?? "")
                            }
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                privateTransferCharge:
                                  e.target.value === ""
                                    ? null
                                    : Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingId(null)}
                        >
                          <X className="h-3.5 w-3.5 mr-1" />
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={isUpdating}
                          onClick={() => handleSaveEdit(zone.id)}
                          className="bg-[#176779] text-white hover:bg-[#125261]"
                        >
                          <Check className="h-3.5 w-3.5 mr-1" />
                          Save Changes
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
