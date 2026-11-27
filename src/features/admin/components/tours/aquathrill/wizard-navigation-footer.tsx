"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, Check, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface WizardNavigationFooterProps {
  currentStep: number;
  totalSteps: number;
  onPrevious: () => void;
  onNext: () => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  onSaveChanges?: () => void;
  isEditMode?: boolean;
  isNextDisabled: boolean;
  nextDisabledReason?: string;
  isSubmitting: boolean;
  onCancel: () => void;
}

export function WizardNavigationFooter({
  currentStep,
  totalSteps,
  onPrevious,
  onNext,
  onSaveDraft,
  onPublish,
  onSaveChanges,
  isEditMode = false,
  isNextDisabled,
  nextDisabledReason,
  isSubmitting,
  onCancel,
}: WizardNavigationFooterProps) {
  const isFirstStep = currentStep === 1;
  const isFinalStep = currentStep === totalSteps;

  return (
    <div
      className="rounded-2xl border border-[#E5EAED] bg-white p-4 sm:p-5 shadow-xs sticky bottom-4 z-20 space-y-3"
      data-testid="wizard-navigation-footer"
    >
      {/* Validation tooltip / helper banner when Next is disabled */}
      {isNextDisabled && nextDisabledReason && !isFinalStep && (
        <div
          data-testid="next-disabled-reason"
          className="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200/80 px-3.5 py-2 text-xs text-amber-800 font-medium"
        >
          <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
          <span>{nextDisabledReason}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        {/* Left Side: Back/Previous */}
        <div className="flex items-center gap-2">
          {isFirstStep ? (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isSubmitting}
              className="text-xs font-semibold text-[#74818A] hover:bg-[#F8FAFB]"
              data-testid="wizard-cancel-btn"
            >
              Cancel / Exit
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={onPrevious}
              disabled={isSubmitting}
              className="text-xs font-semibold text-[#18282A] border-[#E5EAED] hover:bg-[#F8FAFB] flex items-center gap-1.5"
              data-testid="wizard-prev-btn"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Previous
            </Button>
          )}

          <span className="text-xs text-[#74818A] hidden md:inline-block ml-2">
            Step {currentStep} of {totalSteps}
          </span>
        </div>

        {/* Right Side: Next or Publish Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          {!isFinalStep ? (
            <>
              {/* Optional Quick Save button at any point */}
              <Button
                type="button"
                variant="ghost"
                onClick={isEditMode && onSaveChanges ? onSaveChanges : onSaveDraft}
                disabled={isSubmitting}
                className="text-xs font-semibold text-[#74818A] hover:text-[#18282A] hidden sm:inline-flex"
                data-testid="wizard-quick-draft-btn"
              >
                {isEditMode ? "Save Changes" : "Save Draft"}
              </Button>

              <Button
                type="button"
                onClick={onNext}
                disabled={isNextDisabled || isSubmitting}
                className="bg-[#176779] text-xs font-semibold text-white hover:bg-[#125261] transition-colors flex items-center gap-1.5"
                data-testid="wizard-next-btn"
              >
                Next Step
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={isEditMode && onSaveChanges ? onSaveChanges : onSaveDraft}
                disabled={isSubmitting}
                className="text-xs font-semibold text-[#18282A] border-[#E5EAED] hover:bg-[#F8FAFB]"
                data-testid="aquathrill-save-draft-btn"
              >
                {isSubmitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                ) : null}
                {isEditMode ? "Save Changes" : "Save as Draft"}
              </Button>

              <Button
                type="button"
                onClick={onPublish}
                disabled={isNextDisabled || isSubmitting}
                className="bg-[#176779] text-xs font-semibold text-white hover:bg-[#125261] transition-colors"
                data-testid="aquathrill-publish-btn"
              >
                {isSubmitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                ) : (
                  <Check className="h-3.5 w-3.5 mr-1.5" />
                )}
                {isEditMode ? "Update & Publish" : "Create & Publish"}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
