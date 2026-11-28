"use client";

import * as React from "react";
import { RichTextEditor } from "./rich-text-editor";

export interface ItinerarySectionProps {
  value: string;
  onChange: (html: string) => void;
}

/**
 * Step 2: Itinerary
 * Flexible Rich Text Editor (saved to Service.metadata.itineraryContent).
 * Legacy Service.metadata.itinerary arrays remain preserved for backward compatibility.
 */
export function ItinerarySection({ value, onChange }: ItinerarySectionProps) {
  return (
    <div className="space-y-6" data-testid="section-itinerary">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-[#18282A]">Itinerary</h2>
        <p className="text-sm text-[#74818A]">
          Write the tour stops, islands visited, notes, and any special details in any format that fits this package. Pickup times by area are managed in Step 5 (Pickup).
        </p>
      </div>

      <div className="space-y-2 rounded-2xl border border-[#E5EAED] bg-white p-6">
        <label
          htmlFor="builder-itinerary-content"
          className="block text-sm font-semibold text-[#18282A]"
        >
          Itinerary &amp; Tour Notes
        </label>
        <RichTextEditor
          id="builder-itinerary-content"
          value={value}
          onChange={onChange}
          placeholder="Example: Add headings like 'Islands Visited' and 'Note', bullet lists of stops, weight limits, or departure notes..."
          data-testid="input-itinerary-content"
        />
        <p className="text-xs text-[#74818A]">
          Use headings, bullet lists, numbered lists, and bold text to structure your itinerary freely.
        </p>
      </div>
    </div>
  );
}
