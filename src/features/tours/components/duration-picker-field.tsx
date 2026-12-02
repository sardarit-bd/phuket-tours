"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { CustomSelect, type SelectOption } from "@/components/ui/custom-select";
import {
  type DurationUnit,
  parseDuration,
  formatFriendlyDuration,
  durationToMinutes,
} from "../utils/duration-converter";

export interface DurationPickerFieldProps {
  id?: string;
  label?: string;
  description?: string;
  value?: string | number | null;
  allowedUnits?: DurationUnit[];
  defaultUnit?: DurationUnit;
  showPreviewBadge?: boolean;
  onChange: (result: {
    formatted: string;
    value: number;
    unit: DurationUnit;
    minutes: number;
  }) => void;
  className?: string;
}

export function DurationPickerField({
  id = "duration-picker",
  label = "Tour Duration",
  description,
  value,
  allowedUnits = ["Hours", "Days"],
  defaultUnit = "Hours",
  showPreviewBadge = true,
  onChange,
  className = "",
}: DurationPickerFieldProps) {
  const resolveInitial = React.useCallback(() => {
    const parsed = parseDuration(value, defaultUnit);
    if (allowedUnits.includes(parsed.unit)) {
      return { value: parsed.value || 1, unit: parsed.unit };
    }
    const fallbackUnit = allowedUnits[0] ?? "Hours";
    if (parsed.unit === "Minutes" && fallbackUnit === "Hours") {
      const hrs = Math.round((parsed.value / 60) * 100) / 100;
      return { value: hrs > 0 ? hrs : 1, unit: "Hours" as DurationUnit };
    }
    return { value: parsed.value || 1, unit: fallbackUnit };
  }, [value, defaultUnit, allowedUnits]);

  const initial = React.useMemo(() => resolveInitial(), [resolveInitial]);

  const [currentValue, setCurrentValue] = React.useState<number>(initial.value);
  const [currentUnit, setCurrentUnit] = React.useState<DurationUnit>(initial.unit);

  React.useEffect(() => {
    const next = resolveInitial();
    setCurrentValue(next.value);
    setCurrentUnit(next.unit);
  }, [resolveInitial]);

  const handleValueChange = (valStr: string) => {
    const parsedNum = parseFloat(valStr);
    const num = Number.isFinite(parsedNum) && parsedNum > 0
      ? currentUnit === "Hours"
        ? Math.round(parsedNum * 100) / 100
        : Math.max(1, Math.round(parsedNum))
      : 1;
    setCurrentValue(num);
    const formatted = formatFriendlyDuration(num, currentUnit);
    const minutes = Math.round(durationToMinutes(num, currentUnit));
    onChange({ formatted, value: num, unit: currentUnit, minutes });
  };

  const handleUnitChange = (unit: DurationUnit) => {
    setCurrentUnit(unit);
    const formatted = formatFriendlyDuration(currentValue, unit);
    const minutes = durationToMinutes(currentValue, unit);
    onChange({ formatted, value: currentValue, unit, minutes });
  };

  const unitOptions: SelectOption<DurationUnit>[] = React.useMemo(() => {
    return allowedUnits.map((u) => ({
      value: u,
      label: u,
    }));
  }, [allowedUnits]);

  return (
    <div className={`space-y-1.5 min-w-0 max-w-full ${className}`} data-testid="duration-picker-field">
      {label && (
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <label htmlFor={id} className="block text-xs font-semibold text-[#18282A]">
            {label} <span className="text-red-500">*</span>
          </label>
          {/* Badge displayed in header on desktop/tablet if space permits, or inline */}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0 max-w-full">
        {/* Integrated Duration Control: Value + Unit */}
        <div className="flex items-center gap-1.5 w-full sm:w-auto min-w-0 shrink-0">
          <div className="w-20 sm:w-22 shrink-0">
            <Input
              id={id}
              type="number"
              min={currentUnit === "Hours" ? 0.25 : 1}
              step={currentUnit === "Hours" ? "any" : 1}
              max={currentUnit === "Days" ? 30 : currentUnit === "Hours" ? 72 : 480}
              value={currentValue}
              onChange={(e) => handleValueChange(e.target.value)}
              className="h-9.5 text-center font-medium w-full"
              data-testid="duration-value-input"
            />
          </div>

          <div className="w-28 sm:w-32 min-w-0 shrink-0">
            <CustomSelect<DurationUnit>
              id={`${id}-unit`}
              options={unitOptions}
              value={currentUnit}
              onChange={(val) => handleUnitChange(val)}
              usePortal={true}
              size="md"
              triggerClassName="h-9.5 w-full"
              data-testid="duration-unit-select"
              aria-label="Duration Unit"
            />
          </div>
        </div>

        {/* Dynamic Duration Preview Badge */}
        {showPreviewBadge && (
          <div className="flex items-center min-w-0 max-w-full">
            <span
              data-testid="duration-badge-preview"
              className="inline-flex items-center text-xs font-bold text-[#176779] bg-[#E8F8F5] px-2.5 py-1.5 rounded-lg border border-[#CDEAE5] whitespace-nowrap overflow-hidden text-ellipsis max-w-full box-border"
            >
              {formatFriendlyDuration(currentValue, currentUnit)}
            </span>
          </div>
        )}
      </div>

      {description && <p className="text-[11px] text-[#74818A]">{description}</p>}
    </div>
  );
}
