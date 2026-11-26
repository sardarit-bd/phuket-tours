import * as React from "react";
import { cn } from "@/lib/utils";

export type InputSize = "sm" | "md" | "lg";

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  error?: boolean;
  inputSize?: InputSize;
  startAdornment?: React.ReactNode;
  endAdornment?: React.ReactNode;
}

const sizeClasses: Record<InputSize, string> = {
  sm: "h-8 px-3 text-xs",
  md: "h-11 px-4 text-sm",
  lg: "h-12 px-5 text-base",
};

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type,
      error,
      inputSize = "md",
      startAdornment,
      endAdornment,
      ...props
    },
    ref
  ) => {
    const hasAdornments = Boolean(startAdornment || endAdornment);

    if (hasAdornments) {
      return (
        <div
          className={cn(
            "flex w-full items-center rounded-full border border-border bg-background shadow-xs transition-colors focus-within:ring-2 focus-within:ring-primary focus-within:border-transparent",
            sizeClasses[inputSize] || sizeClasses.md,
            error &&
              "border-destructive focus-within:ring-destructive/30 focus-within:border-destructive",
            className
          )}
        >
          {startAdornment && (
            <span className="shrink-0 mr-2 text-muted-foreground">{startAdornment}</span>
          )}
          <input
            type={type}
            ref={ref}
            className="w-full bg-transparent p-0 text-foreground placeholder:text-muted-foreground focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            {...props}
          />
          {endAdornment && (
            <span className="shrink-0 ml-2 text-muted-foreground">{endAdornment}</span>
          )}
        </div>
      );
    }

    return (
      <input
        type={type}
        className={cn(
          "flex w-full rounded-full border border-border bg-background py-2 text-foreground shadow-xs transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-transparent disabled:cursor-not-allowed disabled:opacity-50",
          sizeClasses[inputSize] || sizeClasses.md,
          error && "border-destructive text-foreground focus-visible:ring-destructive/30 focus-visible:border-destructive",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
