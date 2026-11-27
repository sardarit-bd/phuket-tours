"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface WizardStepDef {
  number: number;
  id: string;
  title: string;
  shortTitle: string;
  description: string;
}

export const WIZARD_STEPS: WizardStepDef[] = [
  {
    number: 1,
    id: "info",
    title: "Tour Information",
    shortTitle: "Information",
    description: "Title, operator, duration & location",
  },
  {
    number: 2,
    id: "boats",
    title: "Speedboat Options",
    shortTitle: "Boats",
    description: "Hull sizes, pax & pricing",
  },
  {
    number: 3,
    id: "pricing",
    title: "Pricing & Inclusions",
    shortTitle: "Inclusions",
    description: "Highlights, inclusions & taxes",
  },
  {
    number: 4,
    id: "departure",
    title: "Departure & Pickup",
    shortTitle: "Pickup",
    description: "Sessions, zones & transfer fees",
  },
  {
    number: 5,
    id: "itinerary",
    title: "Tour Itinerary",
    shortTitle: "Itinerary",
    description: "Timed schedule & activities",
  },
  {
    number: 6,
    id: "availability",
    title: "Availability & Dates",
    shortTitle: "Availability",
    description: "Operating days & capacity",
  },
  {
    number: 7,
    id: "photos",
    title: "Tour Photos",
    shortTitle: "Photos",
    description: "Cover image & gallery",
  },
  {
    number: 8,
    id: "review",
    title: "Review & Publish",
    shortTitle: "Review",
    description: "Verify all specs & publish",
  },
];

export interface WizardStepperProps {
  steps?: WizardStepDef[];
  currentStep: number;
  highestStepReached: number;
  completedSteps: number[];
  onSelectStep: (step: number) => void;
  canNavigateToStep: (step: number) => boolean;
}

export function WizardStepper({
  steps,
  currentStep,
  highestStepReached,
  completedSteps,
  onSelectStep,
  canNavigateToStep,
}: WizardStepperProps) {
  const activeSteps = steps && steps.length > 0 ? steps : WIZARD_STEPS;
  const currentStepDef = activeSteps.find((s) => s.number === currentStep) || activeSteps[0];
  const progressPercent =
    activeSteps.length > 1
      ? Math.round(((currentStep - 1) / (activeSteps.length - 1)) * 100)
      : 100;

  return (
    <div className="rounded-2xl border border-[#E5EAED] bg-white p-4 sm:p-5 shadow-2xs space-y-4">
      {/* Mobile / Tablet Progress Bar Header */}
      <div className="flex items-center justify-between lg:hidden">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#176779]">
            Step {currentStep} of {activeSteps.length}
          </span>
          <h2 className="text-base font-bold text-[#18282A]">{currentStepDef.title}</h2>
        </div>
        <div className="text-right">
          <span className="text-xs font-semibold text-[#74818A]">{progressPercent}% Completed</span>
        </div>
      </div>

      {/* Progress Bar (Visible on mobile/tablet) */}
      <div className="h-1.5 w-full bg-[#F0F3F5] rounded-full overflow-hidden lg:hidden">
        <div
          className="h-full bg-[#176779] transition-all duration-300"
          style={{ width: `${Math.max(10, progressPercent)}%` }}
        />
      </div>

      {/* Desktop Stepper */}
      <div
        className="hidden lg:grid gap-2 relative"
        style={{ gridTemplateColumns: `repeat(${activeSteps.length}, minmax(0, 1fr))` }}
      >
        {activeSteps.map((step, idx) => {
          const isCurrent = step.number === currentStep;
          const isCompleted = completedSteps.includes(step.number);
          const isNavigable = canNavigateToStep(step.number);

          return (
            <button
              key={step.id}
              type="button"
              disabled={!isNavigable}
              onClick={() => {
                if (isNavigable) onSelectStep(step.number);
              }}
              data-testid={`stepper-step-${step.number}`}
              className={cn(
                "group flex flex-col items-start p-2 rounded-xl text-left transition-all",
                isCurrent && "bg-[#E8F8F5]/60 border border-[#176779]/20",
                !isCurrent && isNavigable && "hover:bg-[#F8FAFB] cursor-pointer",
                !isNavigable && "opacity-50 cursor-not-allowed"
              )}
            >
              {/* Step indicator circle and connector */}
              <div className="flex items-center gap-2 mb-1.5 w-full">
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-all",
                    isCurrent && "bg-[#176779] text-white shadow-xs",
                    !isCurrent && isCompleted && "bg-[#176779] text-white",
                    !isCurrent && !isCompleted && "bg-[#EEF2F4] text-[#74818A]"
                  )}
                >
                  {isCompleted && !isCurrent ? (
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  ) : (
                    step.number
                  )}
                </span>
                <div
                  className={cn(
                    "h-0.5 flex-1 rounded-full",
                    idx === WIZARD_STEPS.length - 1 ? "hidden" : "block",
                    isCompleted ? "bg-[#176779]" : "bg-[#EEF2F4]"
                  )}
                />
              </div>

              {/* Step Title */}
              <p
                className={cn(
                  "text-xs font-bold truncate w-full",
                  isCurrent ? "text-[#176779]" : isCompleted ? "text-[#18282A]" : "text-[#74818A]"
                )}
              >
                {step.shortTitle}
              </p>
              <p className="text-[10px] text-[#74818A] truncate w-full hidden xl:block">
                {step.description}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
