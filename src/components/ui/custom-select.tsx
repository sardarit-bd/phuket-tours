"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check, Search, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectOption<T extends string | number = string | number> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export type SelectSize = "sm" | "md" | "lg";

export interface CustomSelectProps<T extends string | number = string | number> {
  id?: string;
  name?: string;
  options: SelectOption<T>[];
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  placeholder?: string;
  size?: SelectSize;
  className?: string;
  triggerClassName?: string;
  menuClassName?: string;
  align?: "left" | "right";
  disabled?: boolean;
  usePortal?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  clearable?: boolean;
  onClear?: () => void;
  isLoading?: boolean;
  emptyMessage?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "data-testid"?: string;
}

const sizeStyles: Record<
  SelectSize,
  {
    trigger: string;
    text: string;
    icon: string;
    option: string;
  }
> = {
  sm: {
    trigger: "h-8 py-1 pl-2.5 pr-7 text-xs rounded-lg gap-1.5",
    text: "text-xs font-medium",
    icon: "h-3.5 w-3.5 right-2",
    option: "px-2.5 py-1.5 text-xs rounded-md",
  },
  md: {
    trigger: "h-9.5 py-1.5 pl-3.5 pr-8 text-xs sm:text-sm rounded-xl gap-2.5",
    text: "text-xs sm:text-sm font-semibold",
    icon: "h-4 w-4 right-2.5",
    option: "px-3 py-2 text-xs sm:text-sm rounded-lg",
  },
  lg: {
    trigger: "h-11 py-2 pl-4 pr-9 text-sm sm:text-base rounded-xl gap-3",
    text: "text-sm sm:text-base font-semibold",
    icon: "h-4.5 w-4.5 right-3",
    option: "px-3.5 py-2.5 text-sm rounded-lg",
  },
};

const emptySubscribe = () => () => {};

export function CustomSelect<T extends string | number = string | number>({
  id = "custom-select",
  name,
  options,
  value: controlledValue,
  defaultValue,
  onChange,
  placeholder = "Select option",
  size = "md",
  className = "",
  triggerClassName = "",
  menuClassName = "",
  align = "left",
  disabled = false,
  usePortal = false,
  searchable = false,
  searchPlaceholder = "Search...",
  clearable = false,
  onClear,
  isLoading = false,
  emptyMessage = "No options found",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "data-testid": dataTestId,
}: CustomSelectProps<T>) {
  const isControlled = controlledValue !== undefined;
  const [internalValue, setInternalValue] = React.useState<T | undefined>(
    defaultValue ?? options[0]?.value
  );

  const currentValue = isControlled ? controlledValue : internalValue;

  const [isOpen, setIsOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const isClient = React.useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [highlightedIndex, setHighlightedIndex] = React.useState(-1);
  const [openUpwards, setOpenUpwards] = React.useState(false);
  const [menuMaxHeight, setMenuMaxHeight] = React.useState<number>(240);
  const [portalCoords, setPortalCoords] = React.useState<{
    top: number;
    left: number;
    minWidth: number;
  }>({ top: 0, left: 0, minWidth: 0 });

  const containerRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLUListElement>(null);
  const portalMenuRef = React.useRef<HTMLDivElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const filteredOptions = React.useMemo(() => {
    if (!searchable || !searchQuery.trim()) return options;
    const query = searchQuery.toLowerCase().trim();
    return options.filter((opt) => opt.label.toLowerCase().includes(query));
  }, [options, searchable, searchQuery]);

  const selectedOption = options.find((opt) => opt.value === currentValue);

  // Auto-detect opening direction and compute safe viewport-bounded coordinates
  const updateDirection = React.useCallback(() => {
    if (triggerRef.current && typeof window !== "undefined") {
      const SAFE_TOP_OFFSET = 88; // Sticky navbar height (80px) + 8px breathing room
      const VIEWPORT_PADDING = 8;
      const searchBarHeight = searchable ? 52 : 0;
      const rect = triggerRef.current.getBoundingClientRect();
      const spaceBelow = Math.max(0, window.innerHeight - rect.bottom - VIEWPORT_PADDING);
      const spaceAbove = Math.max(0, rect.top - SAFE_TOP_OFFSET);
      const estimatedMenuHeight = Math.min(options.length * 36 + 16, 240) + searchBarHeight;

      const upwards =
        spaceBelow < estimatedMenuHeight &&
        spaceAbove >= Math.min(estimatedMenuHeight, 140) &&
        spaceAbove > spaceBelow;
      setOpenUpwards(upwards);

      const availableSpace = upwards ? spaceAbove : spaceBelow;
      const computedListMaxHeight = Math.max(
        112,
        Math.min(240, availableSpace - searchBarHeight - 12)
      );
      setMenuMaxHeight(computedListMaxHeight);

      if (usePortal) {
        const effectiveMenuHeight = Math.min(estimatedMenuHeight, computedListMaxHeight + searchBarHeight + 12);
        const top = upwards
          ? Math.max(SAFE_TOP_OFFSET, rect.top - effectiveMenuHeight - 6)
          : Math.min(window.innerHeight - effectiveMenuHeight - VIEWPORT_PADDING, rect.bottom + 6);

        const menuWidth = Math.max(rect.width, 80);
        const left =
          align === "right"
            ? Math.max(VIEWPORT_PADDING, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - VIEWPORT_PADDING))
            : Math.max(VIEWPORT_PADDING, Math.min(rect.left, window.innerWidth - menuWidth - VIEWPORT_PADDING));

        setPortalCoords({
          top,
          left,
          minWidth: rect.width,
        });
      }
    }
  }, [options.length, usePortal, align, searchable]);

  const toggleOpen = () => {
    if (disabled) return;
    if (!isOpen) {
      updateDirection();
      setSearchQuery("");
      const currentIndex = filteredOptions.findIndex((opt) => opt.value === currentValue);
      setHighlightedIndex(currentIndex >= 0 ? currentIndex : 0);
      setIsOpen(true);
      if (searchable) {
        setTimeout(() => searchInputRef.current?.focus(), 50);
      }
    } else {
      setIsOpen(false);
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!isControlled) {
      setInternalValue(undefined);
    }
    onChange?.(undefined as unknown as T);
    onClear?.();
  };

  // Close when clicking outside
  React.useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!portalMenuRef.current || !portalMenuRef.current.contains(target)) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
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

  // Handle window resize and external scroll (ignore scrolling inside the options list itself)
  React.useEffect(() => {
    if (!isOpen) return;

    const handleScroll = (e: Event) => {
      const target = e.target;
      if (
        target instanceof Node &&
        ((menuRef.current && menuRef.current.contains(target)) ||
          (portalMenuRef.current && portalMenuRef.current.contains(target)))
      ) {
        return;
      }
      if (usePortal) {
        if (triggerRef.current) {
          const rect = triggerRef.current.getBoundingClientRect();
          if (rect.bottom < 80 || rect.top > window.innerHeight) {
            setIsOpen(false);
            return;
          }
        }
        updateDirection();
      } else {
        updateDirection();
      }
    };

    const handleResize = () => {
      updateDirection();
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleScroll, true);

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [isOpen, updateDirection, usePortal]);

  // Scroll highlighted item into view during keyboard navigation
  React.useEffect(() => {
    if (isOpen && highlightedIndex >= 0 && menuRef.current) {
      const itemEl = menuRef.current.children[highlightedIndex] as HTMLElement;
      if (typeof itemEl?.scrollIntoView === "function") {
        itemEl.scrollIntoView({ block: "nearest" });
      }
    }
  }, [isOpen, highlightedIndex]);

  // Keyboard accessibility
  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;

    if (!isOpen) {
      if (
        e.key === "ArrowDown" ||
        e.key === "ArrowUp" ||
        e.key === "Enter" ||
        e.key === " "
      ) {
        e.preventDefault();
        updateDirection();
        const currentIndex = options.findIndex((opt) => opt.value === currentValue);
        setHighlightedIndex(currentIndex >= 0 ? currentIndex : 0);
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case "Escape":
        e.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
        break;

      case "Tab":
        setIsOpen(false);
        break;

      case "ArrowDown":
        e.preventDefault();
        setHighlightedIndex((prev) => {
          let next = (prev + 1) % options.length;
          // Skip disabled options
          while (options[next]?.disabled && next !== prev) {
            next = (next + 1) % options.length;
          }
          return next;
        });
        break;

      case "ArrowUp":
        e.preventDefault();
        setHighlightedIndex((prev) => {
          let next = (prev - 1 + options.length) % options.length;
          // Skip disabled options
          while (options[next]?.disabled && next !== prev) {
            next = (next - 1 + options.length) % options.length;
          }
          return next;
        });
        break;

      case "Home":
        e.preventDefault();
        setHighlightedIndex(0);
        break;

      case "End":
        e.preventDefault();
        setHighlightedIndex(options.length - 1);
        break;

      case "Enter":
      case " ":
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < options.length) {
          const opt = options[highlightedIndex];
          if (!opt.disabled) {
            handleSelectOption(opt.value);
          }
        }
        break;
    }
  };

  const handleSelectOption = (optValue: T) => {
    let resolvedValue: T = optValue;
    if (
      options.length > 0 &&
      typeof options[0].value === "number" &&
      typeof optValue === "string"
    ) {
      resolvedValue = Number(optValue) as unknown as T;
    }
    if (!isControlled) {
      setInternalValue(resolvedValue);
    }
    onChange?.(resolvedValue);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const currentSize = sizeStyles[size] || sizeStyles.md;

  return (
    <div
      ref={containerRef}
      className={cn("relative block w-full min-w-0 max-w-full text-left", className)}
      data-testid={dataTestId}
      onChange={(e: React.FormEvent<HTMLDivElement>) => {
        const val = (e.target as unknown as { value?: unknown })?.value;
        if (val !== undefined) {
          handleSelectOption(val as T);
        }
      }}
    >
      {/* Hidden input for HTML form compatibility if name is provided */}
      {name && (
        <input
          type="hidden"
          name={name}
          value={currentValue !== undefined ? String(currentValue) : ""}
        />
      )}

      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        id={id}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${id}-menu`}
        aria-activedescendant={
          isOpen && highlightedIndex >= 0
            ? `${id}-option-${highlightedIndex}`
            : undefined
        }
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        disabled={disabled}
        onClick={toggleOpen}
        onKeyDown={handleKeyDown}
        className={cn(
          "inline-flex w-full min-w-0 max-w-full items-center justify-between border border-[#E5EAED] bg-white text-[#18282A] shadow-2xs hover:border-[#176779]/60 focus:border-[#176779] focus:outline-none focus:ring-1 focus:ring-[#176779] cursor-pointer transition-colors relative select-none disabled:opacity-40 disabled:cursor-not-allowed",
          currentSize.trigger,
          isOpen && "border-[#176779] ring-1 ring-[#176779]/30",
          triggerClassName
        )}
      >
        <span className={cn("truncate min-w-0 flex-1 text-left", currentSize.text)}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <div className="flex items-center gap-1 shrink-0 ml-1.5">
          {clearable && selectedOption && !disabled && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear selection"
              onClick={handleClear}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  handleClear(e as unknown as React.MouseEvent);
                }
              }}
              className="p-0.5 rounded-full hover:bg-slate-100 text-[#74818A] hover:text-[#18282A] transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 text-[#176779] animate-spin" />
          ) : (
            <ChevronDown
              className={cn(
                "pointer-events-none text-[#74818A] transition-transform duration-200",
                currentSize.icon,
                isOpen && "rotate-180 text-[#176779]"
              )}
              aria-hidden="true"
            />
          )}
        </div>
      </button>

      {/* Dropdown Menu Listbox */}
      {isOpen &&
        (usePortal && isClient && typeof document !== "undefined" ? (
          createPortal(
            <div
              ref={portalMenuRef}
              style={{
                position: "fixed",
                top: portalCoords.top,
                left: portalCoords.left,
                minWidth: portalCoords.minWidth,
                zIndex: 60,
              }}
              className={cn(
                "z-[60] min-w-full w-max max-w-[320px] rounded-xl border border-[#E5EAED] bg-white shadow-xl shadow-slate-900/10 focus:outline-none overflow-hidden",
                menuClassName
              )}
            >
              {searchable && (
                <div className="p-2 border-b border-[#E5EAED] bg-slate-50/70">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#74818A]" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setHighlightedIndex(0);
                      }}
                      placeholder={searchPlaceholder}
                      className="w-full h-8 pl-8 pr-3 text-xs border border-[#E5EAED] rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#176779]"
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter") {
                          handleKeyDown(e as unknown as React.KeyboardEvent<HTMLButtonElement>);
                        }
                      }}
                    />
                  </div>
                </div>
              )}
              <ul
                ref={menuRef}
                id={`${id}-menu`}
                role="listbox"
                tabIndex={-1}
                aria-labelledby={ariaLabelledBy || id}
                style={{ maxHeight: menuMaxHeight }}
                className="overflow-y-auto overscroll-contain p-1 focus:outline-none"
              >
                {filteredOptions.length === 0 ? (
                  <li className="px-3 py-3 text-center text-xs text-[#74818A] italic">
                    {emptyMessage}
                  </li>
                ) : (
                  filteredOptions.map((opt, index) => {
                    const isSelected = opt.value === currentValue;
                    const isHighlighted = index === highlightedIndex;

                    return (
                      <li
                        key={String(opt.value)}
                        id={`${id}-option-${index}`}
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={opt.disabled}
                        onClick={() => {
                          if (!opt.disabled) {
                            handleSelectOption(opt.value);
                          }
                        }}
                        onMouseEnter={() => {
                          if (!opt.disabled) {
                            setHighlightedIndex(index);
                          }
                        }}
                        className={cn(
                          "group flex items-center justify-between gap-2.5 font-medium transition-colors cursor-pointer select-none outline-none",
                          currentSize.option,
                          opt.disabled && "opacity-40 cursor-not-allowed",
                          isSelected
                            ? "bg-[#E8F8F5] text-[#176779] font-semibold"
                            : isHighlighted
                            ? "bg-[#F8FAFB] text-[#18282A]"
                            : "text-[#5C6C6E] hover:bg-[#F8FAFB] hover:text-[#18282A]"
                        )}
                      >
                        <div className="flex items-center gap-2 truncate">
                          {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                          <span className="truncate">{opt.label}</span>
                        </div>
                        {isSelected && (
                          <Check
                            className="h-3.5 w-3.5 text-[#176779] shrink-0 ml-1.5"
                            aria-hidden="true"
                          />
                        )}
                      </li>
                    );
                  })
                )}
              </ul>
            </div>,
            document.body
          )
        ) : (
          <div
            className={cn(
              "absolute z-40 w-full max-w-[calc(100vw-2rem)] rounded-xl border border-[#E5EAED] bg-white shadow-lg shadow-slate-900/10 focus:outline-none overflow-hidden",
              openUpwards ? "bottom-full mb-1.5" : "top-full mt-1.5",
              align === "right" ? "right-0" : "left-0",
              menuClassName
            )}
          >
            {searchable && (
              <div className="p-2 border-b border-[#E5EAED] bg-slate-50/70">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#74818A]" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setHighlightedIndex(0);
                    }}
                    placeholder={searchPlaceholder}
                    className="w-full h-8 pl-8 pr-3 text-xs border border-[#E5EAED] rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#176779]"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter") {
                        handleKeyDown(e as unknown as React.KeyboardEvent<HTMLButtonElement>);
                      }
                    }}
                  />
                </div>
              </div>
            )}
            <ul
              ref={menuRef}
              id={`${id}-menu`}
              role="listbox"
              tabIndex={-1}
              aria-labelledby={ariaLabelledBy || id}
              style={{ maxHeight: menuMaxHeight }}
              className="overflow-y-auto overscroll-contain p-1 focus:outline-none"
            >
              {filteredOptions.length === 0 ? (
                <li className="px-3 py-3 text-center text-xs text-[#74818A] italic">
                  {emptyMessage}
                </li>
              ) : (
                filteredOptions.map((opt, index) => {
                  const isSelected = opt.value === currentValue;
                  const isHighlighted = index === highlightedIndex;

                  return (
                    <li
                      key={String(opt.value)}
                      id={`${id}-option-${index}`}
                      role="option"
                      aria-selected={isSelected}
                      aria-disabled={opt.disabled}
                      onClick={() => {
                        if (!opt.disabled) {
                          handleSelectOption(opt.value);
                        }
                      }}
                      onMouseEnter={() => {
                        if (!opt.disabled) {
                          setHighlightedIndex(index);
                        }
                      }}
                      className={cn(
                        "group flex items-center justify-between gap-2.5 font-medium transition-colors cursor-pointer select-none outline-none",
                        currentSize.option,
                        opt.disabled && "opacity-40 cursor-not-allowed",
                        isSelected
                          ? "bg-[#E8F8F5] text-[#176779] font-semibold"
                          : isHighlighted
                          ? "bg-[#F8FAFB] text-[#18282A]"
                          : "text-[#5C6C6E] hover:bg-[#F8FAFB] hover:text-[#18282A]"
                      )}
                    >
                      <div className="flex items-center gap-2 truncate">
                        {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                        <span className="truncate">{opt.label}</span>
                      </div>
                      {isSelected && (
                        <Check
                          className="h-3.5 w-3.5 text-[#176779] shrink-0 ml-1.5"
                          aria-hidden="true"
                        />
                      )}
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        ))}
    </div>
  );
}
