"use client";

import * as React from "react";
import { AlertTriangle, AlertCircle, Info, Loader2 } from "lucide-react";
import { Dialog } from "./dialog";
import { Button } from "./button";

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: React.ReactNode;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "primary" | "warning";
  isLoading?: boolean;
  children?: React.ReactNode;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "primary",
  isLoading = false,
  children,
}: ConfirmDialogProps) {
  const getIcon = () => {
    switch (variant) {
      case "danger":
        return <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />;
      case "warning":
        return <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />;
      case "primary":
      default:
        return <Info className="h-5 w-5 text-primary shrink-0" />;
    }
  };

  const getConfirmVariant = () => {
    switch (variant) {
      case "danger":
        return "destructive" as const;
      case "warning":
        return "secondary" as const;
      case "primary":
      default:
        return "default" as const;
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={isLoading ? () => {} : onClose}
      size="sm"
      showCloseButton={!isLoading}
    >
      <div className="flex items-start gap-3 pt-1">
        <div className="p-2 rounded-full bg-slate-100 shrink-0">{getIcon()}</div>
        <div className="space-y-1.5 flex-1">
          <h3 className="font-outfit text-base font-bold text-foreground">{title}</h3>
          {description && (
            <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
          )}
        </div>
      </div>

      {children && <div className="mt-3 pt-3 border-t border-border">{children}</div>}

      <div className="flex items-center justify-end gap-2 mt-5 pt-3 border-t border-border">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onClose}
          disabled={isLoading}
          className="text-xs"
        >
          {cancelLabel}
        </Button>
        <Button
          type="button"
          variant={getConfirmVariant()}
          size="sm"
          onClick={onConfirm}
          disabled={isLoading}
          className="text-xs font-semibold gap-1.5"
        >
          {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>{confirmLabel}</span>
        </Button>
      </div>
    </Dialog>
  );
}
