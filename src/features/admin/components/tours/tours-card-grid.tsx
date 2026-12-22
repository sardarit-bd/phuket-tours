"use client";

import * as React from "react";
import type { AdminServiceRecord, AdminServiceStatus } from "../../types/admin-services";
import { AdminTourCard } from "./admin-tour-card";

interface ToursCardGridProps {
  tours: AdminServiceRecord[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onViewDetails: (tour: AdminServiceRecord) => void;
  onEditTour?: (tour: AdminServiceRecord) => void;
  onDeleteTour?: (tour: AdminServiceRecord) => void;
  onStatusChange?: (id: string, status: AdminServiceStatus) => void;
  isUpdatingStatusId?: string | null;
  canEdit?: boolean;
  canDelete?: boolean;
}

export function ToursCardGrid({
  tours,
  selectedIds,
  onToggleSelect,
  onViewDetails,
  onEditTour,
  onDeleteTour,
  canEdit = true,
  canDelete = false,
}: ToursCardGridProps) {
  return (
    <div
      className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
      data-testid="tours-card-grid"
    >
      {tours.map((tour) => (
        <AdminTourCard
          key={tour.id}
          tour={tour}
          isSelected={selectedIds.includes(tour.id)}
          onToggleSelect={onToggleSelect}
          onViewDetails={onViewDetails}
          onEditTour={onEditTour}
          onDeleteTour={onDeleteTour}
          canEdit={canEdit}
          canDelete={canDelete}
        />
      ))}
    </div>
  );
}
