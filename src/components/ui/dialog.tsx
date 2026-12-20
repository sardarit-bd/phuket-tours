"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  size?: "sm" | "md" | "lg" | "xl" | "2xl";
  showCloseButton?: boolean;
  noBodyWrapper?: boolean;
}

const SIZE_CLASSES = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
  "2xl": "max-w-5xl",
};

// Reference-counted body/html scroll lock so multiple mounted or nested dialogs
// never conflict or accidentally unlock scroll while another dialog is open.
let activeScrollLockCount = 0;
let savedScrollStyles: {
  bodyOverflow: string;
  bodyPaddingRight: string;
  htmlOverflow: string;
  htmlOverscrollBehavior: string;
} | null = null;

function acquireScrollLock() {
  if (typeof document === "undefined" || typeof window === "undefined") return;

  if (activeScrollLockCount === 0) {
    const html = document.documentElement;
    const body = document.body;

    savedScrollStyles = {
      bodyOverflow: body.style.overflow,
      bodyPaddingRight: body.style.paddingRight,
      htmlOverflow: html.style.overflow,
      htmlOverscrollBehavior: html.style.overscrollBehavior,
    };

    const scrollbarWidth = window.innerWidth - html.clientWidth;
    if (scrollbarWidth > 0) {
      const currentPaddingRight =
        parseFloat(window.getComputedStyle(body).paddingRight) || 0;
      body.style.paddingRight = `${currentPaddingRight + scrollbarWidth}px`;
    }

    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overflow = "hidden";
  }

  activeScrollLockCount += 1;
}

function releaseScrollLock() {
  if (typeof document === "undefined") return;
  if (activeScrollLockCount === 0) return;

  activeScrollLockCount -= 1;

  if (activeScrollLockCount === 0 && savedScrollStyles) {
    const html = document.documentElement;
    const body = document.body;

    body.style.overflow = savedScrollStyles.bodyOverflow;
    body.style.paddingRight = savedScrollStyles.bodyPaddingRight;
    html.style.overflow = savedScrollStyles.htmlOverflow;
    html.style.overscrollBehavior = savedScrollStyles.htmlOverscrollBehavior;
    savedScrollStyles = null;
  }
}

export function Dialog({
  isOpen,
  onClose,
  title,
  description,
  children,
  className,
  bodyClassName,
  size = "md",
  showCloseButton = true,
  noBodyWrapper = false,
}: DialogProps) {
  const titleId = React.useId();
  const descId = React.useId();
  const onCloseRef = React.useRef(onClose);

  React.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  React.useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onCloseRef.current();
      }
    }

    acquireScrollLock();
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      releaseScrollLock();
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 overscroll-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={description ? descId : undefined}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity duration-200 touch-none"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Dialog Surface */}
      <div
        className={cn(
          "relative z-10 w-full rounded-2xl bg-white shadow-2xl transition-all duration-200 border border-[#E5EAED] flex flex-col max-h-[calc(100dvh-32px)]",
          SIZE_CLASSES[size],
          className
        )}
      >
        {/* Header */}
        {(title || showCloseButton) && (
          <div className="flex items-start justify-between border-b border-[#E5EAED] px-6 py-4.5 shrink-0">
            <div>
              {title && (
                <h3
                  id={titleId}
                  className="font-outfit text-lg font-bold tracking-tight text-[#18282A]"
                >
                  {title}
                </h3>
              )}
              {description && (
                <p id={descId} className="mt-1 text-xs text-[#74818A]">
                  {description}
                </p>
              )}
            </div>
            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                className="ml-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#74818A] hover:bg-[#F5F8F9] hover:text-[#18282A] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176779]"
                aria-label="Close dialog"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        {/* Content body */}
        {noBodyWrapper ? (
          children
        ) : (
          <div
            className={cn(
              "overflow-y-auto overscroll-contain px-6 py-5 flex-1",
              bodyClassName
            )}
          >
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
