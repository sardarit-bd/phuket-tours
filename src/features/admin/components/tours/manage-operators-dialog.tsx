"use client";

import * as React from "react";
import { Building2, Edit2, Plus, Trash2, Check, X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useGetAdminOperatorsQuery,
  useCreateAdminOperatorMutation,
  useUpdateAdminOperatorMutation,
  useDeleteAdminOperatorMutation,
  type AdminOperator,
} from "../../api/operators-api";

interface ManageOperatorsDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ManageOperatorsDialog({
  isOpen,
  onClose,
}: ManageOperatorsDialogProps) {
  const { data, isLoading } = useGetAdminOperatorsQuery(undefined, {
    skip: !isOpen,
  });
  const [createOperator, { isLoading: isCreating }] = useCreateAdminOperatorMutation();
  const [updateOperator, { isLoading: isUpdating }] = useUpdateAdminOperatorMutation();
  const [deleteOperator] = useDeleteAdminOperatorMutation();

  const [name, setName] = React.useState("");
  const [contactEmail, setContactEmail] = React.useState("");
  const [contactPhone, setContactPhone] = React.useState("");
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editName, setEditName] = React.useState("");
  const [editEmail, setEditEmail] = React.useState("");
  const [editPhone, setEditPhone] = React.useState("");
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const operators = data?.data ?? [];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setErrorMsg(null);
    try {
      await createOperator({
        name: name.trim(),
        contactEmail: contactEmail.trim() || null,
        contactPhone: contactPhone.trim() || null,
      }).unwrap();
      setName("");
      setContactEmail("");
      setContactPhone("");
    } catch (err: any) {
      setErrorMsg(err?.data?.message || "Failed to create operator");
    }
  };

  const startEdit = (op: AdminOperator) => {
    setEditingId(op.id);
    setEditName(op.name);
    setEditEmail(op.contactEmail || "");
    setEditPhone(op.contactPhone || "");
    setErrorMsg(null);
  };

  const handleSaveEdit = async (id: string) => {
    if (!editName.trim()) return;
    setErrorMsg(null);
    try {
      await updateOperator({
        id,
        name: editName.trim(),
        contactEmail: editEmail.trim() || null,
        contactPhone: editPhone.trim() || null,
      }).unwrap();
      setEditingId(null);
    } catch (err: any) {
      setErrorMsg(err?.data?.message || "Failed to update operator");
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Manage Operators"
      description="Add, edit, or remove tour operators and suppliers."
      size="lg"
    >
      <div className="space-y-5">
        {errorMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleCreate} className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-4 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-[#176779]">
            Add New Operator
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              placeholder="Operator name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              data-testid="new-operator-name"
            />
            <Input
              placeholder="Contact email (optional)"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
            />
            <Input
              placeholder="Contact phone (optional)"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
            />
          </div>
          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={isCreating || !name.trim()}
              data-testid="create-operator-submit"
              className="rounded-xl bg-[#176779] text-white hover:bg-[#125361]"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              {isCreating ? "Adding..." : "Add Operator"}
            </Button>
          </div>
        </form>

        <div className="max-h-72 overflow-y-auto divide-y divide-[#E5EAED] rounded-xl border border-[#E5EAED] bg-white">
          {isLoading ? (
            <div className="p-6 text-center text-xs text-[#74818A]">Loading operators...</div>
          ) : operators.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#74818A]">
              No operators added yet. Create your first operator above.
            </div>
          ) : (
            operators.map((op) => (
              <div
                key={op.id}
                data-testid={`operator-row-${op.id}`}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
              >
                {editingId === op.id ? (
                  <div className="flex flex-1 flex-wrap items-center gap-2">
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="h-8 max-w-[180px] text-xs"
                    />
                    <Input
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      placeholder="Email"
                      className="h-8 max-w-[160px] text-xs"
                    />
                    <Input
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="Phone"
                      className="h-8 max-w-[140px] text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={isUpdating}
                      onClick={() => handleSaveEdit(op.id)}
                      className="h-8 bg-[#176779] px-2.5 text-white"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingId(null)}
                      className="h-8 px-2.5"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Building2 className="h-4 w-4 shrink-0 text-[#3297A3]" />
                      <div className="min-w-0">
                        <div className="font-semibold text-[#18282A] truncate">{op.name}</div>
                        {(op.contactEmail || op.contactPhone) && (
                          <div className="text-[11px] text-[#74818A] truncate">
                            {[op.contactEmail, op.contactPhone].filter(Boolean).join(" • ")}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => startEdit(op)}
                        className="h-7 px-2 text-xs"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => deleteOperator(op.id)}
                        className="h-7 px-2 text-xs text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </Dialog>
  );
}
