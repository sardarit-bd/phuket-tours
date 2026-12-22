"use client";

import * as React from "react";
import { ReactReduxContext } from "react-redux";
import { Building2, Check, ChevronDown, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  useGetAdminOperatorsQuery,
  useCreateAdminOperatorMutation,
} from "../../api/operators-api";

export interface OperatorSelectFieldProps {
  id?: string;
  providerName: string;
  providerId?: string;
  onChange: (next: { providerName: string; providerId: string }) => void;
  placeholder?: string;
  testId?: string;
  className?: string;
}

function ConnectedOperatorSelectField({
  id = "operator-select-input",
  providerName,
  providerId = "",
  onChange,
  placeholder = "Search or select operator...",
  testId = "input-tour-provider",
  className = "",
}: OperatorSelectFieldProps) {
  const { data } = useGetAdminOperatorsQuery({ includeInactive: false });
  const [createOperator, { isLoading: isCreating }] = useCreateAdminOperatorMutation();
  const [isOpen, setIsOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const containerRef = React.useRef<HTMLDivElement>(null);

  const operators = data?.data ?? [];

  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const query = search.trim().toLowerCase();
  const filtered = query
    ? operators.filter((op) => op.name.toLowerCase().includes(query))
    : operators;

  const exactMatch = operators.some((op) => op.name.toLowerCase() === query);

  const handleQuickCreate = async () => {
    const trimmed = search.trim();
    if (!trimmed) return;
    try {
      const res = await createOperator({ name: trimmed }).unwrap();
      onChange({ providerName: res.data.name, providerId: res.data.id });
      setSearch("");
      setIsOpen(false);
    } catch {
      // Fallback: still allow assigning the typed name without blocking the user
      onChange({ providerName: trimmed, providerId: "" });
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative flex items-center">
        <Input
          id={id}
          value={isOpen ? search : providerName}
          onFocus={() => {
            setSearch(providerName);
            setIsOpen(true);
          }}
          onChange={(e) => {
            const val = e.target.value;
            setSearch(val);
            setIsOpen(true);
            onChange({ providerName: val, providerId: "" });
          }}
          placeholder={placeholder}
          data-testid={testId}
          autoComplete="off"
          className="h-11 rounded-xl border-[#E5EAED] pr-9 focus:border-[#176779] focus:ring-[#176779]/15"
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label="Toggle operator list"
          onClick={() => {
            if (!isOpen) setSearch("");
            setIsOpen((prev) => !prev);
          }}
          className="absolute right-2.5 text-[#74818A] hover:text-[#18282A]"
        >
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>

      {isOpen && (
        <div
          data-testid="operator-dropdown-list"
          className="absolute z-40 mt-1.5 max-h-60 w-full overflow-y-auto rounded-xl border border-[#E5EAED] bg-white p-1.5 shadow-lg"
        >
          {filtered.length === 0 && !query && (
            <div className="px-3 py-2 text-xs text-[#74818A]">
              No operators yet. Type a name to add one.
            </div>
          )}

          {filtered.map((op) => {
            const selected =
              (providerId && providerId === op.id) ||
              providerName.trim().toLowerCase() === op.name.toLowerCase();
            return (
              <button
                key={op.id}
                type="button"
                onClick={() => {
                  onChange({ providerName: op.name, providerId: op.id });
                  setSearch("");
                  setIsOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                  selected
                    ? "bg-[#EDF8FA] font-semibold text-[#176779]"
                    : "text-[#18282A] hover:bg-[#F5F8F9]"
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-[#3297A3]" />
                  <span className="truncate">{op.name}</span>
                </span>
                {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#176779]" />}
              </button>
            );
          })}

          {query && !exactMatch && (
            <button
              type="button"
              disabled={isCreating}
              onClick={handleQuickCreate}
              data-testid="operator-quick-create-btn"
              className="mt-1 flex w-full items-center gap-2 rounded-lg border border-dashed border-[#3297A3]/40 bg-[#F5FBFD] px-3 py-2 text-left text-xs font-semibold text-[#176779] hover:bg-[#EDF8FA]"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span>
                {isCreating ? "Creating..." : `Add "${search.trim()}" as new operator`}
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function OperatorSelectField(props: OperatorSelectFieldProps) {
  const reduxContext = React.useContext(ReactReduxContext);
  if (!reduxContext) {
    return (
      <Input
        id={props.id ?? "operator-select-input"}
        value={props.providerName}
        onChange={(e) =>
          props.onChange({ providerName: e.target.value, providerId: "" })
        }
        placeholder={props.placeholder ?? "Search or select operator..."}
        data-testid={props.testId ?? "input-tour-provider"}
        className={`h-11 rounded-xl border-[#E5EAED] focus:border-[#176779] focus:ring-[#176779]/15 ${props.className ?? ""}`}
      />
    );
  }
  return <ConnectedOperatorSelectField {...props} />;
}
