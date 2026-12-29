"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  useCreateTravelServiceMutation,
  useDeleteTravelServiceMutation,
  useGetAdminTravelServicesQuery,
  useUpdateTravelServiceMutation,
} from "@/features/travel-services/api/travel-services-api";
import {
  TRAVEL_SERVICE_ICON_OPTIONS,
  type TravelServiceRecord,
} from "@/features/travel-services/types/travel-service";
import { getTravelServiceIcon } from "@/features/travel-services/lib/travel-service-icons";
import { CustomSelect, type SelectOption } from "@/components/ui/custom-select";

interface FormState {
  title: string;
  provider: string;
  description: string;
  href: string;
  icon: string;
  displayOrder: number;
  isActive: boolean;
}

const emptyForm = (nextOrder: number): FormState => ({
  title: "",
  provider: "",
  description: "",
  href: "",
  icon: "hotel",
  displayOrder: nextOrder,
  isActive: true,
});

export function TravelServicesManagementView() {
  const {
    data: response,
    isLoading,
    isError,
    refetch,
  } = useGetAdminTravelServicesQuery();

  const [createService, { isLoading: isCreating }] = useCreateTravelServiceMutation();
  const [updateService, { isLoading: isUpdating }] = useUpdateTravelServiceMutation();
  const [deleteService, { isLoading: isDeleting }] = useDeleteTravelServiceMutation();

  const items = React.useMemo(
    () =>
      [...(response?.data ?? [])].sort((a, b) => a.displayOrder - b.displayOrder),
    [response],
  );

  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState<FormState>(() => emptyForm(1));
  const [formError, setFormError] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);

  const openCreateForm = () => {
    const maxOrder = items.reduce((max, item) => Math.max(max, item.displayOrder), 0);
    setEditingId(null);
    setForm(emptyForm(maxOrder + 1));
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditForm = (item: TravelServiceRecord) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      provider: item.provider,
      description: item.description || "",
      href: item.href,
      icon: item.icon || "globe",
      displayOrder: item.displayOrder,
      isActive: item.isActive,
    });
    setFormError(null);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.title.trim()) {
      setFormError("Service name is required.");
      return;
    }
    if (!form.provider.trim()) {
      setFormError("Provider name is required.");
      return;
    }
    const trimmedHref = form.href.trim();
    if (!/^https?:\/\//i.test(trimmedHref)) {
      setFormError("External URL must start with http:// or https://");
      return;
    }

    try {
      if (editingId) {
        await updateService({
          id: editingId,
          title: form.title.trim(),
          provider: form.provider.trim(),
          description: form.description.trim(),
          href: trimmedHref,
          icon: form.icon,
          displayOrder: Number(form.displayOrder) || 1,
          isActive: form.isActive,
        }).unwrap();
      } else {
        await createService({
          title: form.title.trim(),
          provider: form.provider.trim(),
          description: form.description.trim(),
          href: trimmedHref,
          icon: form.icon,
          displayOrder: Number(form.displayOrder) || 1,
          isActive: form.isActive,
        }).unwrap();
      }
      closeForm();
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string } };
      setFormError(apiErr?.data?.message || "Failed to save travel service.");
    }
  };

  const handleToggleActive = async (item: TravelServiceRecord) => {
    setActionError(null);
    try {
      await updateService({ id: item.id, isActive: !item.isActive }).unwrap();
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string } };
      setActionError(apiErr?.data?.message || "Failed to update service status.");
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    const current = items[index]!;
    const neighbor = items[targetIndex]!;
    setActionError(null);
    try {
      await Promise.all([
        updateService({ id: current.id, displayOrder: neighbor.displayOrder }).unwrap(),
        updateService({ id: neighbor.id, displayOrder: current.displayOrder }).unwrap(),
      ]);
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string } };
      setActionError(apiErr?.data?.message || "Failed to reorder travel services.");
    }
  };

  const handleDelete = async (id: string) => {
    setActionError(null);
    try {
      await deleteService(id).unwrap();
      setConfirmDeleteId(null);
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string } };
      setActionError(apiErr?.data?.message || "Failed to delete travel service.");
    }
  };

  const isSaving = isCreating || isUpdating;

  const iconSelectOptions = React.useMemo<SelectOption<string>[]>(
    () =>
      TRAVEL_SERVICE_ICON_OPTIONS.map((opt) => {
        const OptIcon = getTravelServiceIcon(opt.value);
        return {
          value: opt.value,
          label: opt.label,
          icon: <OptIcon className="h-4 w-4 shrink-0 text-[#176779]" />,
        };
      }),
    []
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-outfit text-2xl font-bold tracking-tight text-[#18282A]">
            Travel Services Management
          </h1>
          <p className="mt-1 text-sm text-[#74818A]">
            Manage partner links shown in the public Travel Services header dropdown.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAED] bg-white px-3 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F8FAFB]"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#74818A]" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#176779] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#125362]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Travel Service</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {actionError}
        </div>
      )}

      {/* Create / Edit Form */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-[#E5EAED] bg-white p-5 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
            <h2 className="text-base font-bold text-[#18282A]">
              {editingId ? "Edit Travel Service" : "Add Travel Service"}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              className="text-xs font-medium text-[#74818A] hover:text-[#18282A]"
            >
              Cancel
            </button>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ts-title"
                className="mb-1 block text-xs font-semibold text-[#18282A]"
              >
                Service Name *
              </label>
              <input
                id="ts-title"
                type="text"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g., Hotels & Flights"
                required
                className="w-full rounded-lg border border-[#E5EAED] px-3 py-2 text-sm text-[#18282A] focus:border-[#176779] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="ts-provider"
                className="mb-1 block text-xs font-semibold text-[#18282A]"
              >
                Provider Name *
              </label>
              <input
                id="ts-provider"
                type="text"
                value={form.provider}
                onChange={(e) => setForm((f) => ({ ...f, provider: e.target.value }))}
                placeholder="e.g., Trip.com"
                required
                className="w-full rounded-lg border border-[#E5EAED] px-3 py-2 text-sm text-[#18282A] focus:border-[#176779] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="ts-description"
                className="mb-1 block text-xs font-semibold text-[#18282A]"
              >
                Short Description
              </label>
              <input
                id="ts-description"
                type="text"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Brief one-line description"
                className="w-full rounded-lg border border-[#E5EAED] px-3 py-2 text-sm text-[#18282A] focus:border-[#176779] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="ts-href"
                className="mb-1 block text-xs font-semibold text-[#18282A]"
              >
                External URL (HTTP/HTTPS) *
              </label>
              <input
                id="ts-href"
                type="url"
                value={form.href}
                onChange={(e) => setForm((f) => ({ ...f, href: e.target.value }))}
                placeholder="https://example.com"
                required
                className="w-full rounded-lg border border-[#E5EAED] px-3 py-2 text-sm text-[#18282A] focus:border-[#176779] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="ts-icon"
                className="mb-1 block text-xs font-semibold text-[#18282A]"
              >
                Icon
              </label>
              <CustomSelect
                id="ts-icon"
                name="icon"
                options={iconSelectOptions}
                value={form.icon}
                onChange={(val) => setForm((f) => ({ ...f, icon: String(val) }))}
                placeholder="Select icon"
                aria-label="Icon"
                className="w-full"
                triggerClassName="w-full rounded-lg border-[#E5EAED] font-normal"
              />
            </div>

            <div>
              <label
                htmlFor="ts-order"
                className="mb-1 block text-xs font-semibold text-[#18282A]"
              >
                Display Order
              </label>
              <input
                id="ts-order"
                type="number"
                min={1}
                value={form.displayOrder}
                onChange={(e) =>
                  setForm((f) => ({ ...f, displayOrder: Number(e.target.value) || 1 }))
                }
                className="w-full rounded-lg border border-[#E5EAED] px-3 py-2 text-sm text-[#18282A] focus:border-[#176779] focus:outline-none"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-[#18282A]">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              className="h-4 w-4 rounded border-[#CBD5E1] text-[#176779]"
            />
            <span>Active (visible in public header dropdown)</span>
          </label>

          <div className="flex justify-end gap-2 border-t border-[#EEF2F3] pt-3">
            <button
              type="button"
              onClick={closeForm}
              className="rounded-lg border border-[#E5EAED] bg-white px-4 py-2 text-xs font-medium text-[#526067] hover:bg-[#F8FAFB]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-[#176779] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125362] disabled:opacity-50"
            >
              {isSaving ? "Saving..." : editingId ? "Save Changes" : "Create Service"}
            </button>
          </div>
        </form>
      )}

      {/* Services Table / List */}
      <div className="overflow-hidden rounded-xl border border-[#E5EAED] bg-white shadow-xs">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-[#74818A]">
            Loading travel services...
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center gap-3 p-8 text-center">
            <AlertCircle className="h-7 w-7 text-rose-500" />
            <p className="text-sm text-[#526067]">Failed to load travel services.</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="rounded-lg bg-[#176779] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#125362]"
            >
              Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-[#18282A]">No travel services configured</p>
            <p className="mt-1 text-xs text-[#74818A]">
              Add a partner service to display it in the public Travel Services dropdown.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EEF2F3]">
            {items.map((item, idx) => {
              const IconComp = getTravelServiceIcon(item.icon);
              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EBF4F6] text-[#176779]">
                      <IconComp className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#18282A]">
                          {item.title}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-[#526067]">
                          {item.provider}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            item.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {item.isActive ? "Active" : "Inactive"}
                        </span>
                        <span className="text-[11px] text-[#74818A]">
                          Order: {item.displayOrder}
                        </span>
                      </div>
                      {item.description && (
                        <p className="mt-0.5 text-xs text-[#74818A]">{item.description}</p>
                      )}
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs text-[#176779] hover:underline"
                      >
                        <span className="truncate max-w-md">{item.href}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0 || isUpdating}
                      onClick={() => handleMove(idx, -1)}
                      aria-label={`Move ${item.title} up`}
                      className="rounded-lg border border-[#E5EAED] p-1.5 text-[#526067] hover:bg-[#F8FAFB] disabled:opacity-40"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1 || isUpdating}
                      onClick={() => handleMove(idx, 1)}
                      aria-label={`Move ${item.title} down`}
                      className="rounded-lg border border-[#E5EAED] p-1.5 text-[#526067] hover:bg-[#F8FAFB] disabled:opacity-40"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleToggleActive(item)}
                      className="rounded-lg border border-[#E5EAED] px-2.5 py-1.5 text-xs font-medium text-[#18282A] hover:bg-[#F8FAFB]"
                    >
                      {item.isActive ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(item)}
                      aria-label={`Edit ${item.title}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAED] px-2.5 py-1.5 text-xs font-medium text-[#18282A] hover:bg-[#F8FAFB]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    {confirmDeleteId === item.id ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleDelete(item.id)}
                          className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-[#E5EAED] px-2 py-1.5 text-xs text-[#526067]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Delete ${item.title}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
