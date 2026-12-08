"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export interface UnsavedChangesDialogProps {
  isOpen: boolean;
  onStay: () => void;
  onDiscard: () => void;
}

export function UnsavedChangesDialog({
  isOpen,
  onStay,
  onDiscard,
}: UnsavedChangesDialogProps) {
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onStay}
      title="Unsaved Changes"
      description="You have unsaved changes on this booking."
      size="sm"
    >
      <div className="space-y-4 pt-1" data-testid="unsaved-changes-dialog">
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <p className="text-xs leading-relaxed text-[#465D61]">
            If you leave this page now, your unsaved booking edits will be lost.
            Do you want to stay on this page or discard your changes?
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#E5EAED] pt-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onStay}
            className="text-xs font-medium cursor-pointer"
            data-testid="unsaved-changes-stay-btn"
          >
            Stay on Page
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={onDiscard}
            className="bg-rose-600 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
            data-testid="unsaved-changes-discard-btn"
          >
            Discard Changes
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
