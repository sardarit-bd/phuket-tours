"use client";

import * as React from "react";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TimePickerFieldProps {
  id?: string;
  name?: string;
  value?: string; // HH:mm
  defaultValue?: string;
  onChange?: (time: string) => void;
  placeholder?: string;
  presets?: string[];
  disabled?: boolean;
  error?: boolean;
  className?: string;
  "aria-label"?: string;
  "data-testid"?: string;
}

const DEFAULT_PRESETS = ["07:00", "07:30", "08:30", "09:00", "12:00", "12:30", "13:30", "17:00"];

export function TimePickerField({
  id,
  name,
  value: controlledValue,
  defaultValue = "",
  onChange,
  placeholder = "HH:mm",
  presets = DEFAULT_PRESETS,
  disabled = false,
  error = false,
  className,
  "aria-label": ariaLabel,
  "data-testid": dataTestId,
}: TimePickerFieldProps) {
  const isControlled = controlledValue !== undefined;
  const [internalValue, setInternalValue] = React.useState(defaultValue);
  const currentTime = isControlled ? controlledValue : internalValue;

  const [isOpen, setIsOpen] = React.useState(false);
  const [rawInput, setRawInput] = React.useState(currentTime || "");
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setRawInput(currentTime || "");
  }, [currentTime]);

  // Close when clicking outside
  React.useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [isOpen]);

  const validateAndCommit = (val: string) => {
    const trimmed = val.trim();
    // Validate HH:mm regex
    const isValid = /^([01]\d|2[0-3]):([0-5]\d)$/.test(trimmed);
    if (isValid) {
      if (!isControlled) setInternalValue(trimmed);
      onChange?.(trimmed);
    } else if (trimmed === "") {
      if (!isControlled) setInternalValue("");
      onChange?.("");
    } else {
      // Revert if invalid
      setRawInput(currentTime || "");
    }
  };

  const handleSelectPreset = (preset: string) => {
    setRawInput(preset);
    if (!isControlled) setInternalValue(preset);
    onChange?.(preset);
    setIsOpen(false);
  };

  return (
    <div
      ref={containerRef}
      className={cn("relative inline-block w-full text-left", className)}
      data-testid={dataTestId}
    >
      {name && <input type="hidden" name={name} value={currentTime} />}

      <div
        className={cn(
          "flex h-9 w-full items-center rounded-xl border border-border bg-background px-3 text-xs shadow-2xs transition-colors focus-within:ring-1 focus-within:ring-primary focus-within:border-primary",
          error && "border-destructive focus-within:ring-destructive/30",
          disabled && "opacity-40 cursor-not-allowed"
        )}
      >
        <Clock className="h-3.5 w-3.5 text-[#176779] mr-2 shrink-0" />
        <input
          id={id}
          type="text"
          value={rawInput}
          disabled={disabled}
          placeholder={placeholder}
          aria-label={ariaLabel}
          onFocus={() => !disabled && setIsOpen(true)}
          onChange={(e) => setRawInput(e.target.value)}
          onBlur={(e) => validateAndCommit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              validateAndCommit(rawInput);
              setIsOpen(false);
            }
          }}
          className="w-full bg-transparent p-0 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:outline-none disabled:cursor-not-allowed"
        />
      </div>

      {isOpen && presets && presets.length > 0 && (
        <div className="absolute z-40 mt-1 w-full rounded-xl border border-border bg-white p-1.5 shadow-lg shadow-slate-900/10 focus:outline-none overscroll-contain">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-2 py-1">
            Common Times
          </div>
          <div className="grid grid-cols-4 gap-1">
            {presets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className={cn(
                  "py-1 text-center font-mono text-xs rounded-md transition-colors",
                  currentTime === preset
                    ? "bg-primary text-white font-bold"
                    : "text-foreground hover:bg-muted"
                )}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
