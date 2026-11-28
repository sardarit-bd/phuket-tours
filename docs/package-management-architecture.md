# PhuketTours — Package Management & Public Store Architecture

## 1. Package Type Routing Matrix
All six package types are launched from the existing **"What would you like to create?"** modal (`TourTypeSelectorModal`) on `/dashboard/admin/tours` and `/dashboard/staff/tours`:

| Package Type | `metadata.editorType` | Create Entry | Edit Entry |
| :--- | :--- | :--- | :--- |
| **Jetski Package** | `JETSKI` | In-page `SimpleProductBuilder` (`?mode=builder&type=jetski`) | In-page `SimpleProductBuilder` (`?mode=builder&type=jetski&serviceId=<id>`) |
| **Tour Package** | (default / `STANDARD`) | `${toursBasePath}/create-standard` | `${toursBasePath}/edit-standard/[id]` |
| **AquaThrill** | `AQUATHRILL` | `${toursBasePath}/create-aquathrill` | `${toursBasePath}/edit-aquathrill/[id]` |
| **ATV Package** | `ATV` | `${toursBasePath}/create-atv` | `${toursBasePath}/edit-atv/[id]` |
| **Buggy Package** | `BUGGY` | `${toursBasePath}/create-buggy` | `${toursBasePath}/edit-buggy/[id]` |
| **Sirey Elephants** | `SIREY_ELEPHANTS` | `${toursBasePath}/create-sirey-elephants` | `${toursBasePath}/edit-sirey-elephants/[id]` |

## 2. End-to-End Data Contract (Builder → API → Prisma → Public Store)
- **Step 1 (Basic Information)**: `Service.name` (≥ 3 chars), `Service.description` (rich-text HTML; stripped to plain text in `ToursTable`, rendered as formatted HTML in `OverviewSection` while preserving plain-text legacy packages).
- **Step 2 (Itinerary)**: `Service.metadata.itineraryContent` (rich-text HTML). Rendered in `TourDetailsTabsContent` when present; falls back to legacy `Service.metadata.itinerary[]` timeline without ever rendering both.
- **Step 3 (Jet Ski Models)**: `ServicePackage[]` (`id`, `name`, `boatSize`, `description`, `durationMinutes`, `minPax`, `maxCapacity`, `sellingPrice`, `netPrice` admin-only, `currency`, `isActive`, `sortOrder`). IDs preserved on update/publish.
- **Step 4 (Pricing)**: `ServicePricing` (`currency`, `basePrice`, `discountedPrice`, `taxRate`).
- **Step 5 (Pickup)**: 14-area Global `PickupZone` library (`serviceId: null`) + `ServicePickupZoneAssignment[]` (nullable AM/PM/surcharge/private overrides) + optional custom pickup times (`ServiceTimeSlot[]`).
- **Step 6 (Photos & Gallery)**: `Service.metadata.featuredImage`, `images[]` (Cloudinary URLs only), `imageAlts`. Compact 2/3/4-column thumbnail grid (8 shown by default, expandable to 20+).
- **Step 7 (Availability)**: `ServiceTimeSlot[]` (IDs preserved), `Service.metadata.scheduleDetails`, `ServiceAvailability[]` (date/capacity overrides).
- **Step 8 (Preview & Publish)**: Required-field validation (`getPublishValidation`), explicit confirmation modal, `POST /revisions/:id/publish`.

## 3. Revision Lifecycle, Concurrency & Payload Safety
- **Draft Isolation**: Autosave (1.2s debounced) and Manual Save write only to `ServiceDraftRevision` (`PATCH /api/v1/admin/services/:serviceId/revisions/:revisionId`). Live `Service` is never mutated before publish.
- **Concurrency**: `draftMutationSeqRef` + `inFlightSavePromiseRef` prevent stale saves from overwriting newer edits or silently aborting Publish. HTTP `409` pauses autosave and offers **Reload Latest Version**. Post-publish clears the `APPLIED` revision ID and loads a fresh `ACTIVE` revision.
- **Payload Size**: Scoped `express.json({ limit: "1mb" })` on `/api/v1/admin/services` (global limit stays `10kb`), with explicit HTTP `413` handling in `errorHandler.ts`.
- **Soft Delete**: Archive/Restore toggles `Service.archivedAt` while preserving `Service.status` and all `Booking` foreign keys. Public queries enforce `{ status: "PUBLISHED", archivedAt: null }`.
