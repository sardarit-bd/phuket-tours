import * as React from "react";
import { TourEditorModal, type TourEditorType } from "./tour-editor/tour-editor-modal";
import type { AdminServiceRecord } from "../../types/admin";

export interface AddTourDialogProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: "create" | "edit";
  tourName?: string;
  tour?: AdminServiceRecord | null;
  editorType?: TourEditorType;
  onSuccess?: (savedTour: AdminServiceRecord) => void;
}

export function AddTourDialog({
  isOpen,
  onClose,
  mode = "create",
  tour,
  editorType = "TOUR_PACKAGE",
  onSuccess,
}: AddTourDialogProps) {
  return (
    <TourEditorModal
      isOpen={isOpen}
      onClose={onClose}
      mode={mode}
      tour={tour}
      editorType={editorType}
      onSuccess={onSuccess}
    />
  );
}

export { TourEditorModal };
